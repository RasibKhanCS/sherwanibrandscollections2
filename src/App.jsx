import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, CreditCard, MapPin, Menu, MessageCircle, Minus, Phone, Plus, Search, ShieldCheck, ShoppingBag, Tag, Truck, UserRound, X } from 'lucide-react'
import { categories, products as seedProducts } from './data.js'

const money = value => `PKR ${Number(value || 0).toLocaleString('en-PK')}`
const OWNER_NAME = 'Abid Ali Khan'
const CONTACT_NUMBER = '0333 6824583'
const OWNER_PRIMARY_NUMBER = '033347936884'
const OWNER_SECONDARY_NUMBER = '033336824583'
const SHOP_ADDRESS = 'Gali Reshma Wali, Rana Market, near Rehman Cloth, front shop left side, Muslim Bazar, Mianwali'
const EXCHANGE_POLICY = 'After payment, products can be exchanged but cannot be returned or refunded.'
const WHATSAPP_URL = `https://wa.me/923336824583?text=${encodeURIComponent('Hello, I would like information about your collection.')}`
const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SHOP_ADDRESS)}`
const leadStorageKey = 'sbc_customer_lead'

const api = async (action, options = {}) => {
  const response = await fetch(`api.php?action=${action}`, { headers: { 'Content-Type': 'application/json', ...options.headers }, ...options })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Request failed')
  return data
}

const readLead = () => {
  try {
    const raw = window.localStorage.getItem(leadStorageKey)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const saveLead = lead => {
  if (!lead) {
    window.localStorage.removeItem(leadStorageKey)
    return
  }
  window.localStorage.setItem(leadStorageKey, JSON.stringify(lead))
}

function Logo({ light = false }) {
  return <a className={`logo ${light ? 'logo--light' : ''}`} href="#top" aria-label="Sherwani Brands Collection home"><strong>SHERWANI</strong><span>BRANDS COLLECTION</span></a>
}

function Header({ onFilter, cartCount, onCart }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const navigate = filter => {
    onFilter(filter)
    setMenuOpen(false)
    document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' })
  }

  return <>
    <div className="announcement"><a href={WHATSAPP_URL} target="_blank" rel="noreferrer">For contact us: <strong>{CONTACT_NUMBER}</strong></a></div>
    <header className="header" id="top">
      <Logo />
      <nav className={menuOpen ? 'nav nav--open' : 'nav'} aria-label="Main navigation">
        <a href="#top">Home</a>
        <button onClick={() => navigate('Ladies')}>Women</button>
        <button onClick={() => navigate('Gents')}>Men</button>
        <a href="#visit">Shop location</a>
      </nav>
      <div className="header-actions">
        <button className="icon-button search-button" aria-label="Search products" onClick={() => setSearchOpen(value => !value)}><Search size={20} /></button>
        <button className="icon-button cart-button" aria-label="Open cart" onClick={onCart}><ShoppingBag size={20} />{cartCount ? <span>{cartCount}</span> : null}</button>
        <button className="icon-button menu-button" aria-label="Toggle menu" onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <X /> : <Menu />}</button>
      </div>
      {searchOpen ? <div className="search-panel"><Search size={18} /><input autoFocus aria-label="Search" placeholder="Search by brand or suit name..." onKeyDown={event => {
        if (event.key === 'Enter') {
          onFilter(event.currentTarget.value)
          document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' })
          setSearchOpen(false)
        }
      }} /><button onClick={() => setSearchOpen(false)}><X size={18} /></button></div> : null}
    </header>
  </>
}

function Hero({ onFilter }) {
  const shop = filter => {
    onFilter(filter)
    document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' })
  }

  return <main>
    <section className="hero section-shell">
      <div className="hero-copy">
        <h1>100% Original<br />Branded Suits.<br />Low Prices.</h1>
        <p>We offer 100% original branded women&apos;s and men&apos;s unstitched suits at low prices, with honest service and clear product information.</p>
        <div className="hero-actions"><button className="button button--primary" onClick={() => shop('Ladies')}>Shop Women</button><button className="button button--outline" onClick={() => shop('Gents')}>Shop Men</button></div>
        <div className="hero-proof"><ShieldCheck /><span><strong>Your trusted local fabric shop</strong>Original brands, fair prices, and personal guidance in Muslim Bazar, Mianwali.</span></div>
      </div>
      <div className="hero-media"><img className="original-shop-photo" src="images/shop-front-original.jpeg" alt="Original Sherwani Brands Collection shop front in Muslim Bazar, Mianwali" /></div>
    </section>
  </main>
}

function StoreTrustBar() {
  return <section className="store-trust" aria-label="Shop contact and policy"><div className="section-shell store-trust-inner"><article><ShieldCheck /><span><strong>Exchange available</strong><small>No return or refund after payment.</small></span></article><article><Check /><span><strong>100% Original Brands</strong><small>Original women&apos;s and men&apos;s unstitched suits at low prices.</small></span></article><article><MapPin /><span><strong>Shop location</strong><small>Muslim Bazar, Mianwali</small></span></article><article><Phone /><span><small>For contact</small><strong>{CONTACT_NUMBER}</strong></span></article></div></section>
}

function FloatingContact() {
  return <a className="floating-whatsapp" href={WHATSAPP_URL} target="_blank" rel="noreferrer" aria-label={`Chat on WhatsApp at ${OWNER_SECONDARY_NUMBER}`}><div><MessageCircle /><span><small>WhatsApp us</small><strong>{OWNER_SECONDARY_NUMBER}</strong></span></div></a>
}

function Collections({ onFilter }) {
  const choose = filter => {
    onFilter(filter)
    document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' })
  }

  return <section className="section-shell section-block" id="collections">
    <div className="section-heading"><div><p className="section-index">01 / Categories</p><h2>Shop women or men</h2></div><button className="text-link" onClick={() => choose('All')}>View all suits <ArrowRight size={17} /></button></div>
    <div className="category-grid">{categories.map(category => <button className="category" key={category.title} onClick={() => choose(category.filter)}><div className="category-image"><img src={category.image} alt={`${category.title} unstitched collection`} /></div><div className="category-meta"><span><strong>{category.title}</strong><small>{category.subtitle}</small></span><ArrowRight /></div></button>)}</div>
  </section>
}

function ProductCard({ product, onOpen }) {
  return <article className="product-card">
    <button className="product-image" onClick={() => onOpen(product)} aria-label={`View ${product.brand} ${product.name}`}><img src={product.image} alt={`${product.brand} ${product.name}`} /><span className="product-tag">{product.tag}</span><span className="quick-view">Quick view</span></button>
    <div className="product-copy"><div className="product-meta"><p className="product-brand">{product.brand_name || product.brand}</p><p className="product-code">{product.sku || `SBC-${String(product.id).padStart(3, '0')}`}</p></div><h3>{product.name}</h3><div className="price"><span><small>Actual price</small><del>{money(product.original_price ?? product.original)}</del></span><span><small>Discounted price</small><strong>{money(product.sale_price ?? product.price)}</strong></span></div><div className="mini-colors" aria-label={`${product.colors.length} colours`}>{product.colors.map(color => <i key={color.name} style={{ background: color.hex }} />)}<small>{product.colors.length} colours</small></div></div>
  </article>
}

function Products({ externalFilter, onOpen, products }) {
  const [filter, setFilter] = useState('All')
  useEffect(() => { if (externalFilter) setFilter(externalFilter) }, [externalFilter])

  const shown = useMemo(() => {
    if (!filter || filter === 'All') return products
    if (filter === 'Sale') return products.filter(product => product.tag === 'Sale')
    if (filter === 'New Arrivals') return products.filter(product => product.tag === 'New')
    const normalized = filter.toLowerCase()
    const matched = products.filter(product => [product.gender, product.season, product.brand, product.name].some(value => value.toLowerCase().includes(normalized)))
    return matched.length ? matched : products
  }, [filter, products])

  return <section className="section-shell section-block products-section" id="products">
    <div className="section-heading products-heading"><div><p className="section-index">02 / All suits</p><h2>Original collections</h2></div><p>Every suit added from admin appears in its Women or Men section.</p></div>
    <div className="filter-row" role="group" aria-label="Filter products">{[['All', 'All suits'], ['Ladies', 'Women'], ['Gents', 'Men']].map(([value, label]) => <button className={filter === value ? 'active' : ''} onClick={() => setFilter(value)} key={value}>{label}</button>)}</div>
    <div className="product-grid">{shown.map(product => <ProductCard product={product} onOpen={onOpen} key={product.id} />)}</div>
  </section>
}

function LeadCaptureModal({ open, lead, onClose, onSaved }) {
  const [form, setForm] = useState({ full_name: '', phone: '', city: 'Mianwali' })
  const [status, setStatus] = useState({ loading: false, error: '' })

  useEffect(() => {
    if (!open) return
    setForm({
      full_name: lead?.full_name || '',
      phone: lead?.phone || '',
      city: lead?.city || 'Mianwali',
    })
    setStatus({ loading: false, error: '' })
  }, [open, lead])

  if (!open) return null

  const update = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }))
  const submit = async event => {
    event.preventDefault()
    setStatus({ loading: true, error: '' })
    try {
      const result = await api('save-customer-lead', { method: 'POST', body: JSON.stringify(form) })
      onSaved(result.customer)
    } catch (error) {
      setStatus({ loading: false, error: error.message })
    }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="lead-modal" role="dialog" aria-modal="true" aria-labelledby="lead-modal-title">
      <button className="modal-close" aria-label="Close customer form" onClick={onClose}><X /></button>
      <div className="lead-modal-copy">
        <p className="section-index">Before add to cart</p>
        <h2 id="lead-modal-title">Your information</h2>
        <p>Please share your name, phone number, and city first. We save these details so your customer entry appears in the dashboard before checkout.</p>
      </div>
      <form className="lead-form" onSubmit={submit}>
        <label>Full name *<input name="full_name" required value={form.full_name} onChange={update} /></label>
        <label>Phone number *<input name="phone" required value={form.phone} onChange={update} /></label>
        <label>City *<input name="city" required value={form.city} onChange={update} /></label>
        {status.error ? <p className="form-error">{status.error}</p> : null}
        <button className="button button--primary" disabled={status.loading}>{status.loading ? 'Saving...' : 'Continue to shop'}</button>
      </form>
    </section>
  </div>
}

function ProductModal({ product, onClose, onAddToCart }) {
  const [color, setColor] = useState(product?.colors[0])
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    if (product) {
      setColor(product.colors[0])
      setQuantity(1)
    }
  }, [product])

  useEffect(() => {
    document.body.classList.toggle('modal-open', Boolean(product))
    return () => document.body.classList.remove('modal-open')
  }, [product])

  if (!product) return null
  const activeColor = color || product.colors[0]

  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-title">
      <button className="modal-close" aria-label="Close product details" onClick={onClose}><X /></button>
      <div className="modal-gallery"><div className="thumbs"><button className="selected"><img src={product.image} alt="Product view" /></button>{product.colors.slice(0, 3).map(colorItem => <button key={colorItem.name} onClick={() => setColor(colorItem)}><img src={colorItem.image} alt={`${colorItem.name} colour`} /></button>)}</div><div className="main-product-image"><img src={activeColor.image} alt={`${product.brand} ${product.name} in ${activeColor.name}`} /></div></div>
      <div className="modal-info"><p className="product-brand">{product.brand_name || product.brand}</p><h2 id="product-title">{product.name}</h2><div className="modal-price"><del>{money(product.original_price ?? product.original)}</del><strong>{money(product.sale_price ?? product.price)}</strong><span>{Math.round((1 - Number(product.sale_price ?? product.price) / Number(product.original_price ?? product.original)) * 100)}% OFF</span></div><p className="description">Premium-quality original unstitched fabric with beautiful colour, fine texture, and a refined finish for an elegant everyday look.</p><div className="option-block"><p>Colour: <strong>{activeColor.name}</strong></p><div className="swatches">{product.colors.map(colorItem => <button key={colorItem.name} className={colorItem.name === activeColor.name ? 'selected' : ''} onClick={() => setColor(colorItem)} aria-label={colorItem.name}><i style={{ background: colorItem.hex }} /><span>{colorItem.name}</span></button>)}</div></div><div className="stock"><i /> In stock and ready to order</div><div className="quantity-row"><span>Quantity</span><div><button aria-label="Reduce quantity" onClick={() => setQuantity(value => Math.max(1, value - 1))}><Minus /></button><strong>{quantity}</strong><button aria-label="Increase quantity" onClick={() => setQuantity(value => value + 1)}><Plus /></button></div></div><button className="button button--primary order-button" onClick={() => { onAddToCart(product, activeColor.name, quantity); onClose() }}><ShoppingBag /> Add to cart</button><div className="modal-assurances"><p><ShieldCheck />100% original brand guarantee</p><p><Check />Exchange available; no return or refund after payment</p></div></div>
    </section>
  </div>
}

function CartDrawer({ cart, setCart, onClose, onCheckout }) {
  const subtotal = cart.reduce((sum, item) => sum + Number(item.product.sale_price ?? item.product.price) * item.quantity, 0)

  return <div className="cart-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><aside className="cart-drawer"><div className="cart-title"><div><p className="section-index">Your shopping bag</p><h2>Cart</h2></div><button onClick={onClose}><X /></button></div>{cart.length ? <><div className="cart-items">{cart.map(item => <article key={`${item.product.id}-${item.color}`}><img src={item.product.image_url || item.product.image} alt={item.product.name} /><div><p>{item.product.brand_name || item.product.brand}</p><h3>{item.product.name}</h3><small>Colour: {item.color}</small><div className="cart-qty"><button onClick={() => setCart(items => items.map(row => row === item ? { ...row, quantity: Math.max(1, row.quantity - 1) } : row))}><Minus /></button><span>{item.quantity}</span><button onClick={() => setCart(items => items.map(row => row === item ? { ...row, quantity: row.quantity + 1 } : row))}><Plus /></button><button className="remove" onClick={() => setCart(items => items.filter(row => row !== item))}>Remove</button></div></div><strong>{money(Number(item.product.sale_price ?? item.product.price) * item.quantity)}</strong></article>)}</div><div className="cart-summary"><p><span>Subtotal</span><strong>{money(subtotal)}</strong></p><small>Delivery charges are calculated at checkout.</small><button className="button button--primary" onClick={onCheckout}>Proceed to checkout</button></div></> : <div className="empty-cart"><ShoppingBag /><h3>Your cart is empty</h3><button className="text-link" onClick={onClose}>Continue shopping <ArrowRight /></button></div>}</aside></div>
}

function Checkout({ cart, customerLead, onBack, onSuccess }) {
  const [form, setForm] = useState({
    customer_id: customerLead?.id || '',
    full_name: customerLead?.full_name || '',
    phone: customerLead?.phone || '',
    whatsapp: customerLead?.whatsapp || customerLead?.phone || '',
    email: '',
    address: '',
    city: customerLead?.city || 'Mianwali',
    province: customerLead?.province || 'Punjab',
    postal_code: '',
    notes: '',
    payment_method: 'Cash on Delivery',
    terms_accepted: false,
  })
  const [status, setStatus] = useState({ loading: false, error: '' })
  const subtotal = cart.reduce((sum, item) => sum + Number(item.product.sale_price ?? item.product.price) * item.quantity, 0)
  const delivery = subtotal >= 5000 ? 0 : 250

  useEffect(() => {
    setForm(current => ({
      ...current,
      customer_id: customerLead?.id || '',
      full_name: customerLead?.full_name || current.full_name,
      phone: customerLead?.phone || current.phone,
      whatsapp: current.whatsapp || customerLead?.phone || '',
      city: customerLead?.city || current.city || 'Mianwali',
      province: customerLead?.province || current.province || 'Punjab',
    }))
  }, [customerLead])

  const update = event => setForm(current => ({ ...current, [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }))
  const submit = async event => {
    event.preventDefault()
    setStatus({ loading: true, error: '' })
    try {
      const result = await api('order', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          items: cart.map(item => ({ product_id: item.product.id, quantity: item.quantity, color: item.color })),
        }),
      })
      onSuccess(result)
    } catch (error) {
      setStatus({ loading: false, error: error.message })
    }
  }

  const paymentOptions = [
    { value: 'Cash on Delivery', icon: <Truck />, title: 'Cash on Delivery', detail: 'Pay in cash when your order arrives.' },
    { value: 'Card', icon: <CreditCard />, title: 'Card', detail: 'Choose card if you want your order saved for card-payment confirmation.' },
  ]

  return <main className="checkout-page section-shell section-block"><button className="back-link" onClick={onBack}><ArrowRight /> Back to cart</button><div className="checkout-heading"><p className="section-index">Secure order checkout</p><h1>Delivery details</h1><p>We collect only the information required to deliver and confirm your order.</p></div><form className="checkout-layout" onSubmit={submit}><section className="checkout-form"><h2>Customer information</h2><div className="captured-customer"><UserRound /><span><strong>{form.full_name || 'Customer details saved'}</strong><small>{form.phone || 'Phone number will appear here'}{form.city ? ` · ${form.city}` : ''}</small></span></div><div className="form-grid"><label>Full legal name *<input name="full_name" required value={form.full_name} onChange={update} /></label><label>Phone number *<input name="phone" required value={form.phone} onChange={update} /></label><label>WhatsApp number<input name="whatsapp" value={form.whatsapp} onChange={update} /></label><label>Email address<input name="email" type="email" value={form.email} onChange={update} /></label><label className="full">Complete delivery address *<textarea name="address" required value={form.address} onChange={update} /></label><label>City *<input name="city" required value={form.city} onChange={update} /></label><label>Province *<select name="province" value={form.province} onChange={update}><option>Punjab</option><option>Sindh</option><option>Khyber Pakhtunkhwa</option><option>Balochistan</option><option>Islamabad</option></select></label><label>Postal code<input name="postal_code" value={form.postal_code} onChange={update} /></label><label className="full">Delivery note<textarea name="notes" value={form.notes} onChange={update} /></label></div><div className="payment-choice"><p className="payment-choice-title">Payment method</p><div className="payment-grid">{paymentOptions.map(option => <button type="button" key={option.value} className={form.payment_method === option.value ? 'payment-option payment-option--active' : 'payment-option'} onClick={() => setForm(current => ({ ...current, payment_method: option.value }))}><div>{option.icon}</div><span><strong>{option.title}</strong><small>{option.detail}</small></span></button>)}</div></div><label className="legal-check"><input type="checkbox" name="terms_accepted" checked={form.terms_accepted} onChange={update} required /><span>I confirm my details and understand that after payment the product can be exchanged, but it cannot be returned and no refund will be issued.</span></label>{status.error ? <p className="form-error">{status.error}</p> : null}</section><aside className="checkout-summary"><h2>Order summary</h2>{cart.map(item => <div className="checkout-item" key={`${item.product.id}-${item.color}`}><img src={item.product.image_url || item.product.image} alt="" /><span><strong>{item.product.name}</strong><small>{item.color} · Qty {item.quantity}</small></span><b>{money(Number(item.product.sale_price ?? item.product.price) * item.quantity)}</b></div>)}<p><span>Subtotal</span><b>{money(subtotal)}</b></p><p><span>Delivery</span><b>{delivery ? money(delivery) : 'Free'}</b></p><p className="checkout-total"><span>Total</span><b>{money(subtotal + delivery)}</b></p><div className="cod-box"><strong>{form.payment_method}</strong><small>{form.payment_method === 'Card' ? 'Your card-payment order request will be recorded for confirmation.' : 'Pay in cash when your order arrives.'}</small><small>{EXCHANGE_POLICY}</small></div><button className="button button--primary" disabled={status.loading}>{status.loading ? 'Placing order...' : 'Place order'}</button></aside></form></main>
}

function Guarantee() {
  const items = [{ icon: <ShieldCheck />, title: '100% Original', text: 'Every brand and price is represented clearly and honestly.' }, { icon: <Tag />, title: 'Low Prices', text: 'Premium quality at affordable local-shop prices.' }, { icon: <ShoppingBag />, title: 'Exchange Available', text: 'After payment, exchange is available but return and refund are not.' }]
  return <section className="guarantee" id="guarantee"><div className="section-shell"><div className="guarantee-intro"><h2>Originality,<br /><em>guaranteed.</em></h2><p>Sherwani Brands Collection is known in Mianwali for 100% original branded suits, low prices, and personal service.</p></div><div className="assurance-grid">{items.map(item => <article key={item.title}><div>{item.icon}</div><span><h3>{item.title}</h3><p>{item.text}</p></span></article>)}</div></div></section>
}

function About() {
  return <section className="about section-shell section-block" id="about"><div className="about-portrait"><img src="images/gents-editorial.png" alt="Sherwani Brands Collection menswear collection" /><span>Since 2012 · Mianwali</span></div><div className="about-copy"><p className="section-index">03 / About us</p><h2>Built on trust.<br />Led by <em>local service.</em></h2><p>At Sherwani Brands Collection, we believe premium-quality branded clothing should be within everyone&apos;s reach. That is why we bring original ladies and gents unstitched suits at competitive prices, with clear information and complete honesty.</p><p>We offer excellent quality at low prices: original brands, beautiful fabrics, and honest customer service.</p><a className="text-link" href="#visit">Plan a live visit <ArrowRight /></a></div></section>
}

function Visit() {
  return <section className="visit" id="visit"><div className="section-shell visit-inner"><div className="visit-copy"><p className="section-index">04 / Shop location</p><h2>Visit the shop<br />in Mianwali.</h2><div className="visit-details"><div><MapPin /><span><small>Actual shop address</small>{SHOP_ADDRESS}</span></div><div><Phone /><span><small>For contact</small><a href="tel:+923336824583">{CONTACT_NUMBER}</a></span></div></div><div className="owner-contact-card"><small>Owner contact</small><strong>{OWNER_NAME}</strong><a href={`tel:${OWNER_PRIMARY_NUMBER}`}>{OWNER_PRIMARY_NUMBER}</a><a href={`tel:${OWNER_SECONDARY_NUMBER}`}>{OWNER_SECONDARY_NUMBER}</a><a className="owner-whatsapp-link" href={WHATSAPP_URL} target="_blank" rel="noreferrer">Open WhatsApp chat</a></div><div className="visit-actions"><a className="button button--primary" href={mapsUrl} target="_blank" rel="noreferrer"><MapPin />Open in Google Maps</a></div><div className="visit-policy"><ShieldCheck /><p>{EXCHANGE_POLICY}</p></div></div><div className="visit-photo"><img className="original-shop-photo" src="images/shop-front-original.jpeg" alt="Original Sherwani Brands Collection shop front in Muslim Bazar, Mianwali" /></div></div></section>
}

function Footer() {
  return <footer><div className="section-shell footer-inner"><Logo light /><div><h3>Shop</h3><a href="#collections">Women</a><a href="#collections">Men</a><a href="#products">All suits</a><a href="#visit">Shop location</a></div><div><h3>Customer care</h3><p>Owner: {OWNER_NAME}</p><a className="footer-phone" href={`tel:${OWNER_PRIMARY_NUMBER}`}>{OWNER_PRIMARY_NUMBER}</a><a className="footer-phone footer-phone--secondary" href={`tel:${OWNER_SECONDARY_NUMBER}`}>{OWNER_SECONDARY_NUMBER}</a><a className="footer-whatsapp-link" href={WHATSAPP_URL} target="_blank" rel="noreferrer">WhatsApp: {OWNER_SECONDARY_NUMBER}</a></div><div><h3>Exchange policy</h3><p>{EXCHANGE_POLICY}</p></div></div><div className="section-shell copyright"><span>© 2026 Sherwani Brands Collection. All rights reserved.</span><span>100% original branded suits at low prices.</span></div></footer>
}

export default function App() {
  const [filter, setFilter] = useState('All')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [catalog, setCatalog] = useState({ brands: [], categories: [], products: [] })
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [checkout, setCheckout] = useState(false)
  const [orderSuccess, setOrderSuccess] = useState(null)
  const [leadOpen, setLeadOpen] = useState(false)
  const [customerLead, setCustomerLead] = useState(() => readLead())
  const pendingAction = useRef(null)
  const loadCatalog = async () => {
    try {
      const data = await api('catalog')
      setCatalog({
        ...data,
        products: data.products.map(product => ({
          ...product,
          image: product.image_url,
          price: Number(product.sale_price),
          original: Number(product.original_price),
          brand: product.brand_name,
          tag: Number(product.is_sale) ? 'Sale' : Number(product.is_new) ? 'New' : 'Original',
          colors: (product.colors?.length ? product.colors : [{ name: 'Default', hex: '#173f35' }]).map(color => ({ ...color, image: product.image_url })),
        })),
      })
    } catch {
      setCatalog({ brands: [], categories: [], products: seedProducts })
    }
  }

  useEffect(() => {
    loadCatalog()
  }, [])

  useEffect(() => {
    const syncCatalog = () => {
      if (!document.hidden) loadCatalog()
    }
    window.addEventListener('focus', syncCatalog)
    document.addEventListener('visibilitychange', syncCatalog)
    return () => {
      window.removeEventListener('focus', syncCatalog)
      document.removeEventListener('visibilitychange', syncCatalog)
    }
  }, [])

  const commitLead = lead => {
    setCustomerLead(lead)
    saveLead(lead)
  }

  const requireLead = action => {
    if (customerLead?.id && customerLead.full_name && customerLead.phone && customerLead.city) {
      action()
      return
    }
    pendingAction.current = action
    setLeadOpen(true)
  }

  const addToCart = (product, color, quantity) => {
    setCart(items => {
      const existing = items.find(item => item.product.id === product.id && item.color === color)
      return existing
        ? items.map(item => item === existing ? { ...item, quantity: item.quantity + quantity } : item)
        : [...items, { product, color, quantity }]
    })
    setCartOpen(true)
  }

  const handleLeadSaved = lead => {
    commitLead(lead)
    setLeadOpen(false)
    const action = pendingAction.current
    pendingAction.current = null
    action?.()
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  if (orderSuccess) {
    return <><Header onFilter={() => setOrderSuccess(null)} cartCount={0} onCart={() => {}} /><main className="order-success"><Check /><p>Order placed successfully</p><h1>Thank you.</h1><span>Your order number is <strong>{orderSuccess.order_number}</strong>. We will contact you to confirm your {orderSuccess.payment_method} order.</span><button className="button button--primary" onClick={() => { setOrderSuccess(null); setCheckout(false); setCart([]) }}>Continue shopping</button></main><Footer /></>
  }

  if (checkout) {
    return <><Header onFilter={() => setCheckout(false)} cartCount={cartCount} onCart={() => setCartOpen(true)} /><Checkout cart={cart} customerLead={customerLead} onBack={() => { setCheckout(false); setCartOpen(true) }} onSuccess={setOrderSuccess} /><Footer /></>
  }

  return <>
    <Header onFilter={setFilter} cartCount={cartCount} onCart={() => setCartOpen(true)} />
    <Hero onFilter={setFilter} />
    <StoreTrustBar />
    <Collections onFilter={setFilter} />
    <Products products={catalog.products} externalFilter={filter} onOpen={setSelectedProduct} />
    <Guarantee />
    <About />
    <Visit />
    <Footer />
    <FloatingContact />
    <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToCart={(product, color, quantity) => requireLead(() => addToCart(product, color, quantity))} />
    <LeadCaptureModal open={leadOpen} lead={customerLead} onClose={() => { pendingAction.current = null; setLeadOpen(false) }} onSaved={handleLeadSaved} />
    {cartOpen ? <CartDrawer cart={cart} setCart={setCart} onClose={() => setCartOpen(false)} onCheckout={() => requireLead(() => { setCartOpen(false); setCheckout(true) })} /> : null}
  </>
}
