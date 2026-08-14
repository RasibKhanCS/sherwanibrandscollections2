import { useEffect, useState } from 'react'
import { Boxes, ChartNoAxesCombined, CreditCard, LogOut, PackageCheck, ReceiptText, Store, Tags, Users } from 'lucide-react'

const money = value => `PKR ${Number(value || 0).toLocaleString('en-PK')}`
const today = new Date().toISOString().slice(0, 10)

const request = async (action, options = {}) => {
  const response = await fetch(`api.php?action=${action}`, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Request failed')
  return data
}

const emptyProduct = {
  id: '',
  brand_id: '',
  category_id: '',
  name: '',
  sku: '',
  gender: 'Ladies',
  season: 'All Season',
  description: '',
  sale_price: '',
  original_price: '',
  purchase_price: '',
  stock: '',
  is_sale: 1,
  is_new: 0,
  image_url: 'images/fabric-sage.png',
  active: 1,
}

const blankShopSale = {
  product_id: '',
  customer_name: '',
  phone: '',
  product_code: '',
  product_name: '',
  quantity: 1,
  sale_price: '',
  purchase_price: '',
  payment_method: 'Cash',
  amount_paid: '',
  note: '',
}

function Login({ onLogin }) {
  const [form, setForm] = useState({ username: 'admin', password: '' })
  const [error, setError] = useState('')

  const submit = async event => {
    event.preventDefault()
    try {
      onLogin(await request('login', { method: 'POST', body: JSON.stringify(form) }))
    } catch (loginError) {
      setError(loginError.message)
    }
  }

  return <main className="admin-login"><form onSubmit={submit}><span>SHERWANI</span><small>BRANDS COLLECTION</small><h1>Admin login</h1><p>Manage website sales, shop sales, customers, and profit.</p><label>Username<input value={form.username} onChange={event => setForm(current => ({ ...current, username: event.target.value }))} /></label><label>Password<input type="password" autoFocus value={form.password} onChange={event => setForm(current => ({ ...current, password: event.target.value }))} /></label>{error ? <b>{error}</b> : null}<button>Login securely</button><a href="./">Back to shop</a></form></main>
}

function ProductManager({ data, product, setProduct, save, edit, remove, upload }) {
  const [section, setSection] = useState('Ladies')
  const activeProducts = data.products.filter(row => Number(row.active))
  const shownProducts = activeProducts.filter(row => row.gender === section)
  const brands = data.brands.filter(row => row.gender === product.gender && Number(row.active))

  const selectSection = gender => {
    const category = data.categories.find(row => row.gender === gender && Number(row.active))
    setProduct(current => ({
      ...current,
      gender,
      brand_id: '',
      category_id: category?.id || '',
      image_url: current.id ? current.image_url : gender === 'Ladies' ? 'images/fabric-sage.png' : 'images/fabric-gents.png',
    }))
  }

  const beginEdit = row => {
    setSection(row.gender)
    edit(row)
    document.querySelector('.product-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return <div className="admin-split product-workspace">
    <section className="admin-panel product-editor">
      <div className="admin-title"><div><small>{product.id ? 'Editing existing suit' : 'New catalogue item'}</small><h2>{product.id ? 'Edit suit' : 'Add suit'}</h2></div><button type="button" onClick={() => setProduct({ ...emptyProduct })}>Clear form</button></div>
      <form className="admin-form-grid" onSubmit={event => { event.preventDefault(); save() }}>
        <label className="full">Shop section<select value={product.gender} onChange={event => selectSection(event.target.value)}><option value="Ladies">Women</option><option value="Gents">Men</option></select></label>
        <label>Product code<input required placeholder="e.g. SBC-W-101" value={product.sku} onChange={event => setProduct(current => ({ ...current, sku: event.target.value }))} /></label>
        <label>Brand name<select required value={product.brand_id} onChange={event => setProduct(current => ({ ...current, brand_id: event.target.value }))}><option value="">Select brand</option>{brands.map(brand => <option value={brand.id} key={brand.id}>{brand.name}</option>)}</select></label>
        <label className="full">Suit name<input required placeholder="e.g. Embroidered Lawn 3 Piece" value={product.name} onChange={event => setProduct(current => ({ ...current, name: event.target.value }))} /></label>
        <label>Actual price<input required min="0" type="number" value={product.original_price} onChange={event => setProduct(current => ({ ...current, original_price: event.target.value }))} /></label>
        <label>Discounted price<input required min="0" type="number" value={product.sale_price} onChange={event => setProduct(current => ({ ...current, sale_price: event.target.value }))} /></label>
        <label>Purchase cost <small>Used only for profit</small><input required min="0" type="number" value={product.purchase_price} onChange={event => setProduct(current => ({ ...current, purchase_price: event.target.value }))} /></label>
        <label>Stock quantity<input required min="0" type="number" value={product.stock} onChange={event => setProduct(current => ({ ...current, stock: event.target.value }))} /></label>
        <label className="full">Description<textarea value={product.description} onChange={event => setProduct(current => ({ ...current, description: event.target.value }))} /></label>
        <label>Upload picture<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => event.target.files[0] && upload(event.target.files[0])} /></label>
        <label>Picture path<input required value={product.image_url} onChange={event => setProduct(current => ({ ...current, image_url: event.target.value }))} /></label>
        <div className="product-image-preview full"><img src={product.image_url} alt="Suit preview" /><span>Image preview</span></div>
        <button className="admin-primary full" type="submit">{product.id ? 'Update suit' : 'Add suit to shop'}</button>
      </form>
    </section>

    <section className="admin-panel product-list">
      <div className="admin-title product-list-title"><div><small>{activeProducts.length} active suits</small><h2>Manage suits</h2></div></div>
      <div className="admin-product-tabs" role="group" aria-label="Filter admin products"><button className={section === 'Ladies' ? 'active' : ''} onClick={() => setSection('Ladies')}>Women ({activeProducts.filter(row => row.gender === 'Ladies').length})</button><button className={section === 'Gents' ? 'active' : ''} onClick={() => setSection('Gents')}>Men ({activeProducts.filter(row => row.gender === 'Gents').length})</button></div>
      {shownProducts.length ? shownProducts.map(row => <article key={row.id}><img src={row.image_url} alt={row.name} /><span><strong>{row.brand_name}</strong><b>{row.name}</b><small>Code: {row.sku}</small><small><del>{money(row.original_price)}</del> to {money(row.sale_price)} · Stock {row.stock}</small></span><div><button className="edit-product" onClick={() => beginEdit(row)}>Edit</button><button className="delete-product" onClick={() => confirm(`Delete ${row.name} from the shop?`) && remove(row.id)}>Delete</button></div></article>) : <p className="admin-empty">No active suits in this section.</p>}
    </section>
  </div>
}

function OverviewTab({ data, period, setPeriod }) {
  const activeProducts = data.products.filter(row => Number(row.active))
  const chartMax = Math.max(...data.daily.map(day => Math.max(Number(day.website_sales || 0), Number(day.shop_sales || 0))), 1)

  return <>
    <div className="period-tabs">{['day', 'month', 'year'].map(item => <button className={period === item ? 'active' : ''} onClick={() => setPeriod(item)} key={item}>{item}</button>)}</div>
    <section className="metric-grid metric-grid--wide">
      <article><span>Total sales</span><strong>{money(data.summary.total_sales)}</strong><small>{data.summary.website_orders + data.summary.shop_orders} sales in selected period</small></article>
      <article><span>Website sales</span><strong>{money(data.summary.website_sales)}</strong><small>{data.summary.website_orders} delivered website orders</small></article>
      <article><span>Shop sales</span><strong>{money(data.summary.shop_sales)}</strong><small>{data.summary.shop_orders} physical shop sales</small></article>
      <article className="profit-card"><span>Net profit</span><strong>{money(data.summary.profit)}</strong><small>Sales minus product cost and expenses</small></article>
      <article><span>Credit due</span><strong>{money(data.summary.credit_due)}</strong><small>Customer balances still unpaid</small></article>
    </section>

    <section className="admin-panel">
      <div className="admin-title"><div><small>Last 30 days</small><h2>Website and shop sales trend</h2></div><div className="trend-legend"><span><i className="trend-swatch trend-swatch--website" />Website</span><span><i className="trend-swatch trend-swatch--shop" />Shop</span></div></div>
      <div className="sales-trend">{data.daily.length ? data.daily.map(day => <div key={day.day} className="sales-trend-day"><div className="sales-trend-bars"><i className="sales-trend-bar sales-trend-bar--website" style={{ height: `${Math.max(12, (Number(day.website_sales || 0) / chartMax) * 180)}px` }} /><i className="sales-trend-bar sales-trend-bar--shop" style={{ height: `${Math.max(12, (Number(day.shop_sales || 0) / chartMax) * 180)}px` }} /></div><span>{day.day.slice(5)}</span><small>{money(day.total_sales)}</small></div>) : <p>No delivered or completed sales yet.</p>}</div>
    </section>

    <div className="admin-three">
      <section className="admin-panel"><h2>Low stock</h2>{activeProducts.filter(row => Number(row.stock) < 10).slice(0, 8).map(row => <p className="admin-row" key={row.id}><span>{row.name}<small>{row.sku}</small></span><b>{row.stock} left</b></p>)}</section>
      <section className="admin-panel"><h2>Recent website orders</h2>{data.website_orders.slice(0, 6).map(order => <p className="admin-row" key={order.id}><span>{order.order_number}<small>{order.full_name}</small></span><b>{money(order.total)}</b></p>)}</section>
      <section className="admin-panel"><h2>Recent shop sales</h2>{data.shop_sales.slice(0, 6).map(sale => <p className="admin-row" key={sale.id}><span>{sale.sale_number}<small>{sale.customer_name}</small></span><b>{money(sale.total)}</b></p>)}</section>
    </div>

    <section className="admin-panel table-panel">
      <h2>Top sold items and gross profit</h2>
      <table><thead><tr><th>Product</th><th>Sold qty</th><th>Revenue</th><th>Purchase cost</th><th>Gross profit</th></tr></thead><tbody>{data.sold_items.length ? data.sold_items.map(item => <tr key={`${item.product_id}-${item.product_name}`}><td><b>{item.brand_name}</b><small>{item.product_name}</small></td><td>{item.quantity}</td><td>{money(item.revenue)}</td><td>{money(item.purchase_cost)}</td><td><b>{money(item.gross_profit)}</b></td></tr>) : <tr><td colSpan="5">No sold items in this period.</td></tr>}</tbody></table>
    </section>
  </>
}

function WebsiteSalesTab({ data, mutate }) {
  return <section className="admin-panel table-panel"><h2>Website orders</h2><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead><tbody>{data.website_orders.map(order => <tr key={order.id}><td><b>{order.order_number}</b></td><td>{order.full_name}<small>{order.phone}</small></td><td>{order.created_at}</td><td>{order.payment_method}</td><td>{money(order.total)}</td><td><select value={order.status} onChange={event => mutate('order-status', { id: order.id, status: event.target.value })}>{['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].map(status => <option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></section>
}

function ShopSalesTab({ data, save }) {
  const [form, setForm] = useState({ ...blankShopSale })
  const [lookup, setLookup] = useState(null)
  const quantity = Math.max(1, Number(form.quantity || 1))
  const salePrice = Number(form.sale_price || 0)
  const total = quantity * salePrice
  const amountPaid = Number(form.amount_paid || 0)
  const balance = Math.max(0, total - amountPaid)

  const matchProduct = code => data.products.find(row => Number(row.active) && row.sku.toLowerCase() === String(code).trim().toLowerCase())
  const applyProduct = (rawCode, current = form) => {
    const product = matchProduct(rawCode)
    setLookup(product || null)
    setForm({
      ...current,
      product_id: product?.id || '',
      product_code: rawCode,
      product_name: product?.name || current.product_name,
      sale_price: product ? String(product.sale_price) : current.sale_price,
      purchase_price: product ? String(product.purchase_price) : current.purchase_price,
      amount_paid: current.payment_method === 'Credit'
        ? current.amount_paid
        : product ? String(Number(product.sale_price) * Math.max(1, Number(current.quantity || 1))) : current.amount_paid,
    })
  }

  const update = (key, value) => {
    if (key === 'product_code') {
      applyProduct(value)
      return
    }
    const next = { ...form, [key]: value }
    if (key === 'payment_method' && value !== 'Credit') next.amount_paid = String(Math.max(1, Number(next.quantity || 1)) * Number(next.sale_price || 0))
    if ((key === 'quantity' || key === 'sale_price') && next.payment_method !== 'Credit') next.amount_paid = String(Math.max(1, Number(next.quantity || 1)) * Number(next.sale_price || 0))
    setForm(next)
  }

  const submit = async event => {
    event.preventDefault()
    const saved = await save(form)
    if (!saved) return
    setForm({ ...blankShopSale })
    setLookup(null)
  }

  return <div className="admin-split admin-split--sales">
    <section className="admin-panel">
      <div className="admin-title"><div><small>Physical shop sale</small><h2>New shop sale</h2></div><div className="sale-balance"><strong>{money(total)}</strong><small>{form.payment_method === 'Credit' ? `${money(balance)} remaining` : 'Fully paid'}</small></div></div>
      <form className="admin-form-grid" onSubmit={submit}>
        <label>Customer name<input required value={form.customer_name} onChange={event => update('customer_name', event.target.value)} /></label>
        <label>Phone number<input required value={form.phone} onChange={event => update('phone', event.target.value)} /></label>
        <label>Product code<input required value={form.product_code} onChange={event => update('product_code', event.target.value)} /></label>
        <label>Product name<input required value={form.product_name} onChange={event => update('product_name', event.target.value)} /></label>
        <label>Quantity<input min="1" type="number" value={form.quantity} onChange={event => update('quantity', event.target.value)} /></label>
        <label>Sale price<input min="0" type="number" value={form.sale_price} onChange={event => update('sale_price', event.target.value)} /></label>
        <label>Purchase cost<input value={form.purchase_price} readOnly /></label>
        <label>Payment method<select value={form.payment_method} onChange={event => update('payment_method', event.target.value)}><option>Cash</option><option>Card</option><option>Credit</option></select></label>
        <label>Amount paid<input min="0" type="number" value={form.amount_paid} onChange={event => update('amount_paid', event.target.value)} /></label>
        <label className="full">Note<textarea value={form.note} onChange={event => update('note', event.target.value)} /></label>
        <div className="shop-lookup full">{lookup ? <><strong>{lookup.brand_name}</strong><small>{lookup.name} · Stock {lookup.stock}</small></> : <small>Enter a valid product code to auto-fill product pricing and cost.</small>}</div>
        <button className="admin-primary full" type="submit">Save shop sale</button>
      </form>
    </section>

    <section className="admin-panel table-panel">
      <h2>Recent shop sales</h2>
      <table><thead><tr><th>Sale</th><th>Customer</th><th>Payment</th><th>Total</th><th>Paid</th><th>Balance</th></tr></thead><tbody>{data.shop_sales.length ? data.shop_sales.map(sale => <tr key={sale.id}><td><b>{sale.sale_number}</b><small>{sale.created_at}</small></td><td>{sale.customer_name}<small>{sale.phone}</small></td><td>{sale.payment_method}<small>{sale.status}</small></td><td>{money(sale.total)}</td><td>{money(sale.amount_paid)}</td><td><b>{money(sale.balance_due)}</b></td></tr>) : <tr><td colSpan="6">No shop sales yet.</td></tr>}</tbody></table>
    </section>
  </div>
}

function CreditLedgerTab({ data, save }) {
  const [selectedId, setSelectedId] = useState('')
  const [payment, setPayment] = useState({ amount: '', payment_method: 'Cash', payment_date: today, note: '' })

  useEffect(() => {
    if (!selectedId && data.credit_accounts[0]) setSelectedId(String(data.credit_accounts[0].id))
    if (selectedId && !data.credit_accounts.some(account => String(account.id) === String(selectedId))) setSelectedId(data.credit_accounts[0] ? String(data.credit_accounts[0].id) : '')
  }, [data.credit_accounts, selectedId])

  const selectedAccount = data.credit_accounts.find(account => String(account.id) === String(selectedId))
  const transactions = data.credit_transactions.filter(item => String(item.account_id) === String(selectedId))

  const submit = async event => {
    event.preventDefault()
    if (!selectedAccount) return
    const saved = await save({ account_id: selectedAccount.id, ...payment })
    if (!saved) return
    setPayment({ amount: '', payment_method: 'Cash', payment_date: today, note: '' })
  }

  return <div className="credit-layout">
    <section className="admin-panel credit-customers">
      <div className="admin-title"><div><small>Outstanding customers</small><h2>Credit accounts</h2></div><div className="credit-total"><span>Total due</span><strong>{money(data.summary.credit_due)}</strong></div></div>
      <div className="credit-account-list">{data.credit_accounts.length ? data.credit_accounts.map(account => <button key={account.id} className={String(account.id) === String(selectedId) ? 'credit-account credit-account--active' : 'credit-account'} onClick={() => setSelectedId(String(account.id))}><span><strong>{account.customer_name}</strong><small>{account.phone}</small></span><b>{money(account.remaining_balance)}</b></button>) : <p className="admin-empty">No credit accounts yet.</p>}</div>
    </section>

    <section className="admin-panel credit-summary">
      {selectedAccount ? <>
        <div className="credit-summary-header"><div><small>Selected customer</small><h2>{selectedAccount.customer_name}</h2><p>{selectedAccount.phone}</p></div><div className="credit-pill">{selectedAccount.status}</div></div>
        <div className="credit-metrics"><article><span>Total credit</span><strong>{money(selectedAccount.total_credit)}</strong></article><article><span>Total paid</span><strong>{money(selectedAccount.total_paid)}</strong></article><article><span>Remaining</span><strong>{money(selectedAccount.remaining_balance)}</strong></article></div>
        <div className="credit-transactions"><h3>Transaction history</h3>{transactions.length ? <table><thead><tr><th>Date</th><th>Type</th><th>Reference</th><th>Amount</th><th>Note</th></tr></thead><tbody>{transactions.map(item => <tr key={item.id}><td>{item.transaction_date}</td><td>{item.type}</td><td>{item.reference || '-'}</td><td>{money(item.amount)}</td><td>{item.note || '-'}</td></tr>)}</tbody></table> : <p>No transactions yet.</p>}</div>
      </> : <div className="admin-empty">Select a credit account to view its details.</div>}
    </section>

    <section className="admin-panel credit-payment">
      <h2>Add payment</h2>
      {selectedAccount ? <form className="stack-form" onSubmit={submit}><label>Amount<input required min="0" type="number" value={payment.amount} onChange={event => setPayment(current => ({ ...current, amount: event.target.value }))} /></label><label>Payment method<select value={payment.payment_method} onChange={event => setPayment(current => ({ ...current, payment_method: event.target.value }))}><option>Cash</option><option>Card</option><option>Bank Transfer</option></select></label><label>Payment date<input type="date" value={payment.payment_date} onChange={event => setPayment(current => ({ ...current, payment_date: event.target.value }))} /></label><label>Note<textarea value={payment.note} onChange={event => setPayment(current => ({ ...current, note: event.target.value }))} /></label><button className="admin-primary">Save payment</button></form> : <p className="admin-empty">Choose a customer first.</p>}
    </section>
  </div>
}

function CustomersTab({ data }) {
  return <section className="admin-panel table-panel"><h2>Customer database</h2><table><thead><tr><th>Name</th><th>Phone</th><th>City</th><th>Website</th><th>Shop</th><th>Credit due</th></tr></thead><tbody>{data.customers.map(customer => <tr key={customer.id}><td><b>{customer.full_name}</b><small>{customer.email || customer.address || 'Customer entry saved'}</small></td><td>{customer.phone}<small>{customer.whatsapp || '-'}</small></td><td>{customer.city || '-'}</td><td>{customer.website_orders} orders<small>{money(customer.website_spent)}</small></td><td>{customer.shop_sales} sales<small>{money(customer.shop_spent)}</small></td><td><b>{money(customer.credit_due)}</b></td></tr>)}</tbody></table></section>
}

function ExpenseTab({ data, save }) {
  const [form, setForm] = useState({ expense_date: today, category: 'Shop rent', amount: '', note: '' })

  return <div className="admin-two"><section className="admin-panel"><h2>Add shop expense</h2><div className="stack-form"><label>Date<input type="date" value={form.expense_date} onChange={event => setForm(current => ({ ...current, expense_date: event.target.value }))} /></label><label>Category<input value={form.category} onChange={event => setForm(current => ({ ...current, category: event.target.value }))} /></label><label>Amount<input type="number" value={form.amount} onChange={event => setForm(current => ({ ...current, amount: event.target.value }))} /></label><label>Note<textarea value={form.note} onChange={event => setForm(current => ({ ...current, note: event.target.value }))} /></label><button className="admin-primary" onClick={async () => { if (await save(form)) setForm({ expense_date: today, category: 'Shop rent', amount: '', note: '' }) }}>Add expense</button></div></section><section className="admin-panel"><h2>Expense history</h2>{data.expenses.map(expense => <p className="admin-row" key={expense.id}><span>{expense.category}<small>{expense.expense_date} · {expense.note || 'No note'}</small></span><b>{money(expense.amount)}</b></p>)}</section></div>
}

function BrandTab({ data, saveBrand, deleteBrand }) {
  const blankBrand = { id: '', name: '', gender: 'Ladies', description: '', image_url: 'images/ladies-editorial.png', active: 1 }
  const [brand, setBrand] = useState(blankBrand)
  const brands = data.brands.filter(row => Number(row.active))

  const submit = async event => {
    event.preventDefault()
    if (await saveBrand(brand)) setBrand(blankBrand)
  }

  return <div className="admin-two"><section className="admin-panel"><h2>{brand.id ? 'Edit brand' : 'Add brand'}</h2><form className="stack-form" onSubmit={submit}><label>Brand name<input required value={brand.name} onChange={event => setBrand(current => ({ ...current, name: event.target.value }))} /></label><label>Shop section<select value={brand.gender} onChange={event => setBrand(current => ({ ...current, gender: event.target.value, image_url: event.target.value === 'Ladies' ? 'images/ladies-editorial.png' : 'images/gents-editorial.png' }))}><option value="Ladies">Women</option><option value="Gents">Men</option></select></label><label>Description<textarea value={brand.description} onChange={event => setBrand(current => ({ ...current, description: event.target.value }))} /></label><button className="admin-primary">{brand.id ? 'Update brand' : 'Add brand'}</button></form></section><section className="admin-panel"><h2>Available brands</h2><div className="taxonomy-list">{brands.map(row => <span key={row.id}>{row.name}<small>{row.gender === 'Ladies' ? 'Women' : 'Men'}</small><i><button onClick={() => setBrand(row)}>Edit</button><button onClick={() => confirm(`Delete ${row.name}?`) && deleteBrand(row.id)}>Delete</button></i></span>)}</div></section></div>
}

export default function Admin() {
  const [session, setSession] = useState(null)
  const [tab, setTab] = useState('Overview')
  const [period, setPeriod] = useState('month')
  const [data, setData] = useState(null)
  const [product, setProduct] = useState({ ...emptyProduct })
  const [notice, setNotice] = useState('')

  useEffect(() => {
    request('session').then(setSession).catch(error => setNotice(error.message))
  }, [])

  const load = () => request(`admin-dashboard&period=${period}`).then(setData).catch(error => setNotice(error.message))

  useEffect(() => {
    if (session?.authenticated) load()
  }, [session, period])

  const mutate = async (action, payload) => {
    const successMessages = {
      'delete-product': 'Suit deleted from shop',
      'save-product': 'Suit saved successfully',
      'save-expense': 'Expense saved',
      'save-brand': 'Brand saved',
      'save-shop-sale': 'Shop sale saved',
      'save-credit-payment': 'Credit payment saved',
      'order-status': 'Order status updated',
    }
    try {
      await request(action, { method: 'POST', headers: { 'X-CSRF-Token': session.csrf }, body: JSON.stringify(payload) })
      setNotice(successMessages[action] || 'Saved successfully')
      await load()
      return true
    } catch (mutationError) {
      setNotice(mutationError.message)
      return false
    }
  }

  const edit = row => setProduct(Object.fromEntries(Object.keys(emptyProduct).map(key => [key, row[key] ?? emptyProduct[key]])))

  const saveProduct = async () => {
    const category = data.categories.find(row => row.gender === product.gender && Number(row.active))
    if (!category) return setNotice(`No database category is available for ${product.gender === 'Ladies' ? 'Women' : 'Men'}`)
    if (!product.brand_id || !product.name.trim() || !product.sku.trim() || !product.image_url.trim()) return setNotice('Please complete all required product fields')
    if (Number(product.sale_price) > Number(product.original_price)) return setNotice('Discounted price cannot be higher than actual price')
    const saved = await mutate('save-product', {
      ...product,
      category_id: product.category_id || category.id,
      season: 'All Season',
      is_sale: Number(product.sale_price) < Number(product.original_price) ? 1 : 0,
      active: 1,
    })
    if (saved) setProduct({ ...emptyProduct })
  }

  const upload = async file => {
    try {
      const body = new FormData()
      body.append('image', file)
      const response = await fetch('api.php?action=upload', { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-Token': session.csrf }, body })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setProduct(current => ({ ...current, image_url: result.url }))
      setNotice('Picture uploaded')
    } catch (uploadError) {
      setNotice(uploadError.message)
    }
  }

  if (!session) return notice ? <main className="admin-login"><form><h1>Admin unavailable</h1><p>{notice}</p></form></main> : null
  if (!session.authenticated) return <Login onLogin={setSession} />

  const nav = [
    ['Overview', ChartNoAxesCombined],
    ['Products', Boxes],
    ['Website Sales', PackageCheck],
    ['Shop Sales', Store],
    ['Credit Ledger', CreditCard],
    ['Customers', Users],
    ['Expenses', ReceiptText],
    ['Brands', Tags],
  ]

  return <div className="admin-app"><aside className="admin-sidebar"><div className="admin-logo"><strong>SHERWANI</strong><span>ADMIN PANEL</span></div><nav>{nav.map(([name, Icon]) => <button className={tab === name ? 'active' : ''} onClick={() => setTab(name)} key={name}><Icon />{name}</button>)}</nav><button className="admin-logout" onClick={async () => { await request('logout', { method: 'POST', headers: { 'X-CSRF-Token': session.csrf } }); location.href = './' }}><LogOut />Logout</button></aside><main className="admin-main"><header><div><small>Welcome, {session.name}</small><h1>{tab}</h1></div><a href="./" target="_blank">View storefront</a></header>{notice ? <button className="admin-notice" onClick={() => setNotice('')}>{notice} ×</button> : null}
    {tab === 'Overview' && data ? <OverviewTab data={data} period={period} setPeriod={setPeriod} /> : null}
    {tab === 'Products' && data ? <ProductManager data={data} product={product} setProduct={setProduct} save={saveProduct} edit={edit} remove={id => mutate('delete-product', { id })} upload={upload} /> : null}
    {tab === 'Website Sales' && data ? <WebsiteSalesTab data={data} mutate={mutate} /> : null}
    {tab === 'Shop Sales' && data ? <ShopSalesTab data={data} save={payload => mutate('save-shop-sale', payload)} /> : null}
    {tab === 'Credit Ledger' && data ? <CreditLedgerTab data={data} save={payload => mutate('save-credit-payment', payload)} /> : null}
    {tab === 'Customers' && data ? <CustomersTab data={data} /> : null}
    {tab === 'Expenses' && data ? <ExpenseTab data={data} save={payload => mutate('save-expense', payload)} /> : null}
    {tab === 'Brands' && data ? <BrandTab data={data} saveBrand={payload => mutate('save-brand', payload)} deleteBrand={id => mutate('delete-brand', { id })} /> : null}
  </main></div>
}
