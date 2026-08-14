import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { products as seedProducts, ladiesBrands, gentsBrands } from '../src/data.js'

const databaseFile = path.resolve('backend/dev-data.json')
const uploadsDir = path.resolve('public/uploads')
const sessions = new Map()

const WEBSITE_PAYMENT_METHODS = ['Cash on Delivery', 'Card']
const SHOP_PAYMENT_METHODS = ['Cash', 'Card', 'Credit']
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled', 'Returned']
const APP_TIME_ZONE = 'Asia/Karachi'

function zonedParts(date = new Date()) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date).filter(part => part.type !== 'literal').map(part => [part.type, part.value]))
}

const now = () => {
  const parts = zonedParts()
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`
}

const today = () => {
  const parts = zonedParts()
  return `${parts.year}-${parts.month}-${parts.day}`
}

function shiftDate(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number)
  const value = new Date(Date.UTC(year, month - 1, day))
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function shiftLegacyUtcDateTime(value) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(String(value || ''))) return value
  const date = new Date(`${String(value).replace(' ', 'T')}Z`)
  if (Number.isNaN(date.getTime())) return value
  const parts = zonedParts(date)
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`
}

function shiftLegacyUtcDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return value
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return value
  const parts = zonedParts(date)
  return `${parts.year}-${parts.month}-${parts.day}`
}

const nextId = rows => Math.max(0, ...rows.map(row => Number(row.id) || 0)) + 1
const sanitize = (value, max = 500) => String(value || '').trim().slice(0, max)
const normalizePhone = value => String(value || '').replace(/\D+/g, '')

function initialState() {
  const brands = [...ladiesBrands.map(name => [name, 'Ladies']), ...gentsBrands.map(name => [name, 'Gents'])]
    .map(([name, gender], index) => ({
      id: index + 1,
      name,
      gender,
      description: `Original ${gender} unstitched collection from ${name}`,
      image_url: gender === 'Ladies' ? 'images/ladies-editorial.png' : 'images/gents-editorial.png',
      active: 1,
      created_at: now(),
    }))

  const categoryPairs = [
    ['Lawn', 'Ladies'], ['Linen', 'Ladies'], ['Khaddar', 'Ladies'], ['Cotton', 'Ladies'],
    ['Wash & Wear', 'Gents'], ['Cotton', 'Gents'], ['Khaddar', 'Gents'], ['Karandi', 'Gents'],
  ]
  const categories = categoryPairs.map(([name, gender], index) => ({
    id: index + 1,
    name,
    gender,
    description: `${name} unstitched fabrics`,
    active: 1,
    created_at: now(),
  }))

  const products = seedProducts.map(product => {
    const lowerName = product.name.toLowerCase()
    const categoryName = product.gender === 'Ladies'
      ? lowerName.includes('khaddar') ? 'Khaddar' : lowerName.includes('linen') ? 'Linen' : 'Lawn'
      : lowerName.includes('wash') ? 'Wash & Wear' : lowerName.includes('khaddar') ? 'Khaddar' : lowerName.includes('karandi') ? 'Karandi' : 'Cotton'
    return {
      id: product.id,
      brand_id: brands.find(row => row.name === product.brand && row.gender === product.gender)?.id || 1,
      category_id: categories.find(row => row.name === categoryName && row.gender === product.gender)?.id || 1,
      name: product.name,
      sku: `SBC-${product.gender === 'Ladies' ? 'L' : 'G'}-${String(product.id).padStart(3, '0')}`,
      gender: product.gender,
      season: product.season,
      description: 'Premium original branded unstitched fabric.',
      sale_price: product.price,
      original_price: product.original,
      purchase_price: Math.round(product.price * 0.74),
      stock: 10,
      is_sale: product.tag === 'Sale' ? 1 : 0,
      is_new: product.tag === 'New' ? 1 : 0,
      image_url: product.image,
      colors: product.colors.map(({ name, hex }) => ({ name, hex })),
      active: 1,
      created_at: now(),
      updated_at: now(),
    }
  })

  return {
    brands,
    categories,
    products,
    customers: [],
    orders: [],
    order_items: [],
    expenses: [],
    shop_sales: [],
    shop_sale_items: [],
    credit_accounts: [],
    credit_transactions: [],
  }
}

function ensureStateShape(state) {
  const base = {
    brands: [],
    categories: [],
    products: [],
    customers: [],
    orders: [],
    order_items: [],
    expenses: [],
    shop_sales: [],
    shop_sale_items: [],
    credit_accounts: [],
    credit_transactions: [],
    _meta: {},
  }
  const output = { ...base, ...(state || {}) }
  output.products = output.products.map(product => ({
    colors: [],
    ...product,
    colors: Array.isArray(product.colors) ? product.colors : [],
  }))
  output.customers = output.customers.map(customer => ({
    whatsapp: '',
    email: '',
    address: '',
    city: '',
    province: 'Punjab',
    postal_code: '',
    ...customer,
  }))
  output.orders = output.orders.map(order => ({
    payment_method: 'Cash on Delivery',
    status: 'Pending',
    notes: '',
    ...order,
  }))
  output.shop_sales = output.shop_sales.map(sale => ({
    amount_paid: Number(sale.amount_paid || 0),
    balance_due: Number(sale.balance_due || 0),
    status: 'Completed',
    notes: '',
    ...sale,
  }))
  output.credit_accounts = output.credit_accounts.map(account => ({
    total_credit: Number(account.total_credit || 0),
    total_paid: Number(account.total_paid || 0),
    remaining_balance: Number(account.remaining_balance || 0),
    status: Number(account.remaining_balance || 0) > 0 ? 'Open' : 'Cleared',
    notes: '',
    ...account,
  }))
  if (!output._meta.karachi_local_timestamps) {
    const shiftRow = (row, fields) => ({
      ...row,
      ...Object.fromEntries(fields.map(field => [field, shiftLegacyUtcDateTime(row[field])])),
    })
    output.brands = output.brands.map(row => shiftRow(row, ['created_at']))
    output.categories = output.categories.map(row => shiftRow(row, ['created_at']))
    output.products = output.products.map(row => shiftRow(row, ['created_at', 'updated_at']))
    output.customers = output.customers.map(row => shiftRow(row, ['created_at', 'updated_at']))
    output.orders = output.orders.map(row => shiftRow(row, ['created_at', 'updated_at']))
    output.expenses = output.expenses.map(row => ({ ...row, created_at: shiftLegacyUtcDateTime(row.created_at) }))
    output.shop_sales = output.shop_sales.map(row => shiftRow(row, ['created_at', 'updated_at']))
    output.credit_accounts = output.credit_accounts.map(row => shiftRow(row, ['created_at', 'updated_at']))
    output.credit_transactions = output.credit_transactions.map(row => ({
      ...row,
      created_at: shiftLegacyUtcDateTime(row.created_at),
      transaction_date: shiftLegacyUtcDate(row.transaction_date),
    }))
    output._meta = { ...output._meta, karachi_local_timestamps: true }
  }
  return output
}

let statePromise
async function loadState() {
  if (!statePromise) {
    statePromise = readFile(databaseFile, 'utf8')
      .then(JSON.parse)
      .then(ensureStateShape)
      .catch(() => initialState())
  }
  return statePromise
}

async function saveState(state) {
  statePromise = Promise.resolve(state)
  await writeFile(databaseFile, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
}

function send(res, status, data, extraHeaders = {}) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value)
  res.end(JSON.stringify(data))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', chunk => {
      size += chunk.length
      if (size > 6_000_000) {
        reject(new Error('Request is too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function readJson(req) {
  return readBody(req).then(buffer => JSON.parse(buffer.toString('utf8') || '{}'))
}

function cookie(req, name) {
  const match = String(req.headers.cookie || '').split(';').map(value => value.trim()).find(value => value.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.slice(name.length + 1)) : ''
}

function publicProduct(product, state, includeCost = false) {
  const output = {
    ...product,
    brand_name: state.brands.find(row => Number(row.id) === Number(product.brand_id))?.name || '',
    category_name: state.categories.find(row => Number(row.id) === Number(product.category_id))?.name || '',
  }
  if (!includeCost) delete output.purchase_price
  return output
}

function isInPeriod(dateValue, period) {
  const day = String(dateValue).slice(0, 10)
  const currentDay = today()
  if (period === 'day') return day === currentDay
  if (period === 'year') return day.slice(0, 4) === currentDay.slice(0, 4)
  return day.slice(0, 7) === currentDay.slice(0, 7)
}

function generateNumber(prefix) {
  return `${prefix}-${today().replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`
}

function validatePhone(phone) {
  return /^[0-9+() -]{7,30}$/.test(String(phone || ''))
}

function upsertCustomer(state, payload) {
  const requestedId = Number(payload.customer_id || 0)
  const phone = sanitize(payload.phone, 30)
  const fullName = sanitize(payload.full_name || payload.customer_name, 160)
  const whatsapp = sanitize(payload.whatsapp, 30)
  const email = sanitize(payload.email, 190)
  const address = sanitize(payload.address, 500)
  const city = sanitize(payload.city, 100)
  const province = sanitize(payload.province, 100) || 'Punjab'
  const postalCode = sanitize(payload.postal_code, 20)

  let customer = requestedId ? state.customers.find(row => Number(row.id) === requestedId) : null
  if (!customer && phone) customer = state.customers.find(row => normalizePhone(row.phone) === normalizePhone(phone))

  if (!customer) {
    customer = {
      id: nextId(state.customers),
      full_name: fullName,
      phone,
      whatsapp,
      email,
      address,
      city,
      province,
      postal_code: postalCode,
      created_at: now(),
      updated_at: now(),
    }
    state.customers.push(customer)
    return customer
  }

  customer.full_name = fullName || customer.full_name
  customer.phone = phone || customer.phone
  customer.whatsapp = whatsapp || customer.whatsapp
  customer.email = email || customer.email
  customer.address = address || customer.address
  customer.city = city || customer.city
  customer.province = province || customer.province
  customer.postal_code = postalCode || customer.postal_code
  customer.updated_at = now()
  return customer
}

function getCreditAccount(state, customer) {
  let account = state.credit_accounts.find(row => Number(row.customer_id) === Number(customer.id))
  if (!account) {
    account = {
      id: nextId(state.credit_accounts),
      customer_id: customer.id,
      customer_name: customer.full_name,
      phone: customer.phone,
      total_credit: 0,
      total_paid: 0,
      remaining_balance: 0,
      status: 'Cleared',
      notes: '',
      created_at: now(),
      updated_at: now(),
    }
    state.credit_accounts.push(account)
  }
  account.customer_name = customer.full_name
  account.phone = customer.phone
  return account
}

function pushCreditTransaction(state, account, entry) {
  const amount = Number(entry.amount || 0)
  if (amount <= 0) return
  state.credit_transactions.push({
    id: nextId(state.credit_transactions),
    account_id: account.id,
    type: entry.type,
    amount,
    payment_method: sanitize(entry.payment_method, 40),
    reference: sanitize(entry.reference, 40),
    note: sanitize(entry.note, 500),
    transaction_date: entry.transaction_date || today(),
    created_at: now(),
  })
  if (entry.type === 'Sale') {
    account.total_credit += amount
    account.remaining_balance += amount
  }
  if (entry.type === 'Payment') {
    account.total_paid += amount
    account.remaining_balance = Math.max(0, account.remaining_balance - amount)
  }
  account.status = account.remaining_balance > 0 ? 'Open' : 'Cleared'
  account.updated_at = now()
}

function websiteOrderView(order, state) {
  const customer = state.customers.find(row => Number(row.id) === Number(order.customer_id)) || {}
  return { ...order, ...customer }
}

function customerSummary(customer, state) {
  const websiteOrders = state.orders.filter(order => Number(order.customer_id) === Number(customer.id))
  const deliveredOrders = websiteOrders.filter(order => order.status === 'Delivered')
  const shopSales = state.shop_sales.filter(sale => Number(sale.customer_id) === Number(customer.id) && sale.status !== 'Cancelled')
  const creditAccount = state.credit_accounts.find(account => Number(account.customer_id) === Number(customer.id))
  return {
    ...customer,
    website_orders: websiteOrders.length,
    website_spent: deliveredOrders.reduce((sum, row) => sum + Number(row.total), 0),
    shop_sales: shopSales.length,
    shop_spent: shopSales.reduce((sum, row) => sum + Number(row.total), 0),
    credit_due: Number(creditAccount?.remaining_balance || 0),
  }
}

function collectDashboard(state, period) {
  const websiteSales = state.orders.filter(order => order.status === 'Delivered' && isInPeriod(order.created_at, period))
  const websiteIds = new Set(websiteSales.map(order => Number(order.id)))
  const websiteItems = state.order_items.filter(item => websiteIds.has(Number(item.order_id)))

  const shopSales = state.shop_sales.filter(sale => sale.status !== 'Cancelled' && isInPeriod(sale.created_at, period))
  const shopIds = new Set(shopSales.map(sale => Number(sale.id)))
  const shopItems = state.shop_sale_items.filter(item => shopIds.has(Number(item.sale_id)))

  const websiteRevenue = websiteSales.reduce((sum, row) => sum + Number(row.total), 0)
  const websiteCost = websiteItems.reduce((sum, row) => sum + Number(row.purchase_price) * Number(row.quantity), 0)
  const shopRevenue = shopSales.reduce((sum, row) => sum + Number(row.total), 0)
  const shopCost = shopItems.reduce((sum, row) => sum + Number(row.purchase_price) * Number(row.quantity), 0)
  const expenses = state.expenses.filter(expense => isInPeriod(expense.expense_date, period)).reduce((sum, row) => sum + Number(row.amount), 0)
  const creditDue = state.credit_accounts.reduce((sum, row) => sum + Number(row.remaining_balance || 0), 0)

  const dailyMap = new Map()
  const startDay = shiftDate(today(), -29)
  const ensureDay = day => {
    if (!dailyMap.has(day)) dailyMap.set(day, { day, website_sales: 0, shop_sales: 0, total_sales: 0 })
    return dailyMap.get(day)
  }
  for (const order of state.orders.filter(row => row.status === 'Delivered')) {
    const day = String(order.created_at).slice(0, 10)
    if (day < startDay) continue
    const bucket = ensureDay(day)
    bucket.website_sales += Number(order.total)
    bucket.total_sales += Number(order.total)
  }
  for (const sale of state.shop_sales.filter(row => row.status !== 'Cancelled')) {
    const day = String(sale.created_at).slice(0, 10)
    if (day < startDay) continue
    const bucket = ensureDay(day)
    bucket.shop_sales += Number(sale.total)
    bucket.total_sales += Number(sale.total)
  }

  const sold = new Map()
  const mergeSold = row => {
    const key = `${row.product_id}:${row.product_name}`
    const current = sold.get(key) || {
      product_id: row.product_id,
      product_name: row.product_name,
      brand_name: row.brand_name,
      quantity: 0,
      revenue: 0,
      purchase_cost: 0,
      gross_profit: 0,
    }
    current.quantity += Number(row.quantity)
    current.revenue += Number(row.line_total)
    current.purchase_cost += Number(row.purchase_price) * Number(row.quantity)
    current.gross_profit = current.revenue - current.purchase_cost
    sold.set(key, current)
  }
  websiteItems.forEach(mergeSold)
  shopItems.forEach(mergeSold)

  return {
    summary: {
      total_sales: websiteRevenue + shopRevenue,
      website_sales: websiteRevenue,
      shop_sales: shopRevenue,
      product_cost: websiteCost + shopCost,
      website_cost: websiteCost,
      shop_cost: shopCost,
      website_orders: websiteSales.length,
      shop_orders: shopSales.length,
      expenses,
      credit_due: creditDue,
      profit: websiteRevenue + shopRevenue - websiteCost - shopCost - expenses,
    },
    daily: [...dailyMap.values()].sort((a, b) => a.day.localeCompare(b.day)),
    sold_items: [...sold.values()].sort((a, b) => b.revenue - a.revenue),
  }
}

async function upload(req, res) {
  const type = String(req.headers['content-type'] || '')
  const boundary = type.match(/boundary=(?:"([^"]+)"|([^;]+))/)?.[1] || type.match(/boundary=(?:"([^"]+)"|([^;]+))/)?.[2]
  if (!boundary) return send(res, 400, { error: 'Image upload failed' })
  const body = await readBody(req)
  const headerEnd = body.indexOf(Buffer.from('\r\n\r\n'))
  if (headerEnd < 0) return send(res, 400, { error: 'Image upload failed' })
  const header = body.subarray(0, headerEnd).toString('utf8')
  const mime = header.match(/Content-Type:\s*([^\r\n]+)/i)?.[1]?.trim()
  const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
  if (!extensions[mime]) return send(res, 400, { error: 'Use JPG, PNG or WEBP under 5MB' })
  const tail = Buffer.from(`\r\n--${boundary}`)
  const fileEnd = body.indexOf(tail, headerEnd + 4)
  const file = body.subarray(headerEnd + 4, fileEnd < 0 ? body.length : fileEnd)
  if (!file.length || file.length > 5_000_000) return send(res, 400, { error: 'Use JPG, PNG or WEBP under 5MB' })
  const name = `${randomBytes(12).toString('hex')}.${extensions[mime]}`
  await mkdir(uploadsDir, { recursive: true })
  await writeFile(path.join(uploadsDir, name), file)
  return send(res, 200, { url: `uploads/${name}` })
}

async function handleApi(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1')
  const action = url.searchParams.get('action') || ''
  const method = req.method || 'GET'
  const state = ensureStateShape(await loadState())
  const sessionId = cookie(req, 'sbc_dev_session')
  const session = sessions.get(sessionId)

  if (action === 'catalog' && method === 'GET') {
    return send(res, 200, {
      brands: state.brands.filter(row => Number(row.active)),
      categories: state.categories.filter(row => Number(row.active)),
      products: state.products.filter(row => Number(row.active)).map(row => publicProduct(row, state)),
    })
  }

  if (action === 'save-customer-lead' && method === 'POST') {
    const input = await readJson(req)
    if (!sanitize(input.full_name, 160) || !sanitize(input.phone, 30) || !sanitize(input.city, 100)) return send(res, 400, { error: 'Name, phone number and city are required' })
    if (!validatePhone(input.phone)) return send(res, 400, { error: 'Invalid phone number' })
    const customer = upsertCustomer(state, { ...input, province: sanitize(input.province, 100) || 'Punjab' })
    await saveState(state)
    return send(res, 200, { success: true, customer })
  }

  if (action === 'session' && method === 'GET') {
    return send(res, 200, session
      ? { authenticated: true, name: session.name, csrf: session.csrf }
      : { authenticated: false, name: '', csrf: '' })
  }

  if (action === 'login' && method === 'POST') {
    const input = await readJson(req)
    if (input.username !== 'admin' || input.password !== 'ChangeMe123!') return send(res, 401, { error: 'Invalid username or password' })
    const id = randomBytes(24).toString('hex')
    const authenticated = { name: 'Abid Ali Khan', csrf: randomBytes(24).toString('hex') }
    sessions.set(id, authenticated)
    return send(res, 200, { authenticated: true, ...authenticated }, {
      'Set-Cookie': `sbc_dev_session=${id}; Path=/; HttpOnly; SameSite=Strict`,
    })
  }

  if (action === 'order' && method === 'POST') {
    const input = await readJson(req)
    const required = ['full_name', 'phone', 'address', 'city', 'province']
    if (!input.terms_accepted) return send(res, 400, { error: 'Terms must be accepted' })
    if (required.some(key => !sanitize(input[key], 500))) return send(res, 400, { error: 'Name, phone and complete delivery address are required' })
    if (!validatePhone(input.phone)) return send(res, 400, { error: 'Invalid phone number' })
    if (!Array.isArray(input.items) || !input.items.length) return send(res, 400, { error: 'Cart is empty' })

    const requested = []
    let subtotal = 0
    for (const item of input.items) {
      const product = state.products.find(row => Number(row.id) === Number(item.product_id) && Number(row.active))
      const quantity = Math.max(1, Math.min(20, Number(item.quantity) || 1))
      if (!product) return send(res, 400, { error: 'A product is unavailable' })
      if (Number(product.stock) < quantity) return send(res, 400, { error: `${product.name} has insufficient stock` })
      requested.push({ product, quantity, color: sanitize(item.color, 80) })
      subtotal += Number(product.sale_price) * quantity
    }

    const customer = upsertCustomer(state, input)
    const deliveryFee = subtotal >= 5000 ? 0 : 250
    const paymentMethod = WEBSITE_PAYMENT_METHODS.includes(String(input.payment_method)) ? String(input.payment_method) : 'Cash on Delivery'
    const order = {
      id: nextId(state.orders),
      order_number: generateNumber('SBC'),
      customer_id: customer.id,
      payment_method: paymentMethod,
      status: 'Pending',
      subtotal,
      delivery_fee: deliveryFee,
      total: subtotal + deliveryFee,
      terms_accepted: 1,
      notes: sanitize(input.notes, 500),
      created_at: now(),
      updated_at: now(),
    }
    state.orders.push(order)
    for (const { product, quantity, color } of requested) {
      product.stock = Number(product.stock) - quantity
      state.order_items.push({
        id: nextId(state.order_items),
        order_id: order.id,
        product_id: product.id,
        product_name: product.name,
        brand_name: state.brands.find(row => Number(row.id) === Number(product.brand_id))?.name || '',
        color,
        quantity,
        unit_price: Number(product.sale_price),
        purchase_price: Number(product.purchase_price),
        line_total: Number(product.sale_price) * quantity,
      })
      product.updated_at = now()
    }
    await saveState(state)
    return send(res, 201, { success: true, order_number: order.order_number, total: order.total, payment_method: order.payment_method })
  }

  if (!session) return send(res, 401, { error: 'Admin login required' })
  if (method === 'POST' && action !== 'login' && req.headers['x-csrf-token'] !== session.csrf) {
    return send(res, 403, { error: 'Invalid security token' })
  }

  if (action === 'logout' && method === 'POST') {
    sessions.delete(sessionId)
    return send(res, 200, { success: true }, { 'Set-Cookie': 'sbc_dev_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict' })
  }

  if (action === 'admin-dashboard' && method === 'GET') {
    const period = url.searchParams.get('period') || 'month'
    const dashboard = collectDashboard(state, period)
    return send(res, 200, {
      ...dashboard,
      customers: [...state.customers].map(customer => customerSummary(customer, state)).reverse(),
      orders: [...state.orders].reverse().map(order => websiteOrderView(order, state)),
      website_orders: [...state.orders].reverse().map(order => websiteOrderView(order, state)),
      shop_sales: [...state.shop_sales].reverse().map(sale => ({
        ...sale,
        customer_name: state.customers.find(customer => Number(customer.id) === Number(sale.customer_id))?.full_name || sale.customer_name || '',
        phone: state.customers.find(customer => Number(customer.id) === Number(sale.customer_id))?.phone || sale.phone || '',
      })),
      credit_accounts: [...state.credit_accounts].sort((a, b) => Number(b.remaining_balance) - Number(a.remaining_balance)),
      credit_transactions: [...state.credit_transactions].sort((a, b) => `${b.transaction_date}${b.id}`.localeCompare(`${a.transaction_date}${a.id}`)),
      expenses: [...state.expenses].reverse(),
      products: [...state.products].reverse().map(row => publicProduct(row, state, true)),
      brands: [...state.brands].sort((a, b) => `${a.gender}${a.name}`.localeCompare(`${b.gender}${b.name}`)),
      categories: [...state.categories].sort((a, b) => `${a.gender}${a.name}`.localeCompare(`${b.gender}${b.name}`)),
      shop_sale_items: [...state.shop_sale_items].reverse(),
    })
  }

  if (action === 'upload' && method === 'POST') return upload(req, res)

  const input = method === 'POST' ? await readJson(req) : {}
  if (action === 'save-product' && method === 'POST') {
    const numeric = ['brand_id', 'category_id', 'sale_price', 'original_price', 'purchase_price', 'stock', 'is_sale', 'is_new', 'active']
    const product = { ...input, updated_at: now() }
    for (const key of numeric) product[key] = Number(product[key] || 0)
    if (product.id) {
      const index = state.products.findIndex(row => Number(row.id) === Number(product.id))
      if (index >= 0) state.products[index] = { ...state.products[index], ...product }
    } else {
      product.id = nextId(state.products)
      product.created_at = now()
      product.colors = []
      state.products.push(product)
    }
  } else if (action === 'delete-product' && method === 'POST') {
    const row = state.products.find(item => Number(item.id) === Number(input.id))
    if (row) {
      row.active = 0
      row.updated_at = now()
    }
  } else if (action === 'save-brand' && method === 'POST') {
    const row = { ...input, active: Number(input.active ?? 1) }
    if (row.id) Object.assign(state.brands.find(item => Number(item.id) === Number(row.id)) || {}, row)
    else state.brands.push({ ...row, id: nextId(state.brands), created_at: now() })
  } else if (action === 'save-category' && method === 'POST') {
    const row = { ...input, active: Number(input.active ?? 1) }
    if (row.id) Object.assign(state.categories.find(item => Number(item.id) === Number(row.id)) || {}, row)
    else state.categories.push({ ...row, id: nextId(state.categories), created_at: now() })
  } else if (action === 'delete-brand' && method === 'POST') {
    const row = state.brands.find(item => Number(item.id) === Number(input.id))
    if (row) row.active = 0
  } else if (action === 'delete-category' && method === 'POST') {
    const row = state.categories.find(item => Number(item.id) === Number(input.id))
    if (row) row.active = 0
  } else if (action === 'save-expense' && method === 'POST') {
    state.expenses.push({ ...input, id: nextId(state.expenses), amount: Number(input.amount || 0), created_at: now() })
  } else if (action === 'order-status' && method === 'POST') {
    if (!ORDER_STATUSES.includes(String(input.status))) return send(res, 400, { error: 'Invalid status' })
    const row = state.orders.find(item => Number(item.id) === Number(input.id))
    if (row) row.status = String(input.status)
  } else if (action === 'save-shop-sale' && method === 'POST') {
    const product = state.products.find(row => Number(row.active) && (Number(row.id) === Number(input.product_id) || row.sku.toLowerCase() === String(input.product_code || '').trim().toLowerCase()))
    const quantity = Math.max(1, Math.min(20, Number(input.quantity) || 1))
    const paymentMethod = SHOP_PAYMENT_METHODS.includes(String(input.payment_method)) ? String(input.payment_method) : 'Cash'
    if (!product) return send(res, 400, { error: 'Valid product code is required' })
    if (!sanitize(input.customer_name, 160) || !sanitize(input.phone, 30)) return send(res, 400, { error: 'Customer name and phone number are required' })
    if (!validatePhone(input.phone)) return send(res, 400, { error: 'Invalid phone number' })
    if (Number(product.stock) < quantity) return send(res, 400, { error: `${product.name} has insufficient stock` })

    const salePrice = Math.max(0, Number(input.sale_price || product.sale_price))
    const total = salePrice * quantity
    const amountPaid = paymentMethod === 'Credit' ? Math.min(total, Math.max(0, Number(input.amount_paid || 0))) : total
    const balanceDue = Math.max(0, total - amountPaid)
    const customer = upsertCustomer(state, {
      full_name: input.customer_name,
      phone: input.phone,
      city: sanitize(input.city, 100) || 'Mianwali',
      province: 'Punjab',
    })

    const sale = {
      id: nextId(state.shop_sales),
      sale_number: generateNumber('SHOP'),
      customer_id: customer.id,
      payment_method: paymentMethod,
      status: balanceDue > 0 ? 'Credit' : 'Completed',
      subtotal: total,
      total,
      amount_paid: amountPaid,
      balance_due: balanceDue,
      notes: sanitize(input.note, 500),
      created_at: now(),
      updated_at: now(),
    }
    state.shop_sales.push(sale)
    state.shop_sale_items.push({
      id: nextId(state.shop_sale_items),
      sale_id: sale.id,
      product_id: product.id,
      product_code: product.sku,
      product_name: product.name,
      brand_name: state.brands.find(row => Number(row.id) === Number(product.brand_id))?.name || '',
      quantity,
      unit_price: salePrice,
      purchase_price: Number(product.purchase_price),
      line_total: total,
    })
    product.stock = Number(product.stock) - quantity
    product.updated_at = now()

    if (balanceDue > 0) {
      const account = getCreditAccount(state, customer)
      pushCreditTransaction(state, account, {
        type: 'Sale',
        amount: balanceDue,
        payment_method: paymentMethod,
        reference: sale.sale_number,
        note: `${product.name} (${product.sku})`,
        transaction_date: today(),
      })
    }
  } else if (action === 'save-credit-payment' && method === 'POST') {
    const account = state.credit_accounts.find(row => Number(row.id) === Number(input.account_id))
    const amount = Math.max(0, Number(input.amount || 0))
    if (!account) return send(res, 400, { error: 'Credit account not found' })
    if (!amount) return send(res, 400, { error: 'Payment amount is required' })
    if (amount > Number(account.remaining_balance || 0)) return send(res, 400, { error: 'Payment cannot exceed remaining balance' })
    pushCreditTransaction(state, account, {
      type: 'Payment',
      amount,
      payment_method: sanitize(input.payment_method, 40) || 'Cash',
      reference: sanitize(input.reference, 40),
      note: sanitize(input.note, 500),
      transaction_date: sanitize(input.payment_date, 10) || today(),
    })
  } else {
    return send(res, 404, { error: 'Unknown API action' })
  }

  await saveState(state)
  return send(res, 200, { success: true })
}

export function devApiPlugin() {
  const middleware = () => (req, res, next) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname
    if (pathname !== '/api.php') return next()
    handleApi(req, res).catch(error => send(res, 500, { error: error.message || 'Local API failed' }))
  }
  return {
    name: 'sherwani-local-api',
    configureServer(server) { server.middlewares.use(middleware()) },
    configurePreviewServer(server) { server.middlewares.use(middleware()) },
  }
}
