import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, MapPin, Menu, Minus, Phone, Plus, Search, ShieldCheck, ShoppingBag, Tag, X } from 'lucide-react'
import { categories, dashboardGroups, gentsBrands, ladiesBrands, products as seedProducts } from './data.js'

const money = value => `PKR ${value.toLocaleString('en-PK')}`
const whatsappUrl = message => `https://wa.me/923336824583?text=${encodeURIComponent(message)}`
const api = async (action, options = {}) => {
  const response = await fetch(`api.php?action=${action}`, { headers: { 'Content-Type': 'application/json', ...options.headers }, ...options })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Request failed')
  return data
}

function Logo({ light = false }) {
  return <a className={`logo ${light ? 'logo--light' : ''}`} href="#top" aria-label="Sherwani Brands Collection home"><strong>SHERWANI</strong><span>BRANDS COLLECTION</span></a>
}

function Header({ onFilter, onDashboard, cartCount, onCart }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const navigate = filter => { onFilter(filter); setMenuOpen(false); document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' }) }
  return <>
    <div className="announcement">100% Original Brands <i /> Easy Return Guarantee</div>
    <header className="header" id="top">
      <Logo />
      <nav className={menuOpen ? 'nav nav--open' : 'nav'} aria-label="Main navigation">
        <a href="#top">Home</a>
        {['Ladies', 'Gents'].map(item => <button key={item} onClick={() => navigate(item)}>{item}</button>)}
        {dashboardGroups.map(group => <div className="nav-dropdown" key={group.type}><button>{group.type}</button><div><button onClick={() => onDashboard(group.type, 'Ladies')}>Ladies {group.type}</button><button onClick={() => onDashboard(group.type, 'Gents')}>Gents {group.type}</button></div></div>)}
      </nav>
      <div className="header-actions">
        <a className="whatsapp-link" href={whatsappUrl('Assalam-o-Alaikum, mujhe Sherwani Brands Collection ki collection ke bare mein maloomat chahiye.')} target="_blank" rel="noreferrer"><span className="wa-dot">W</span> WhatsApp</a>
        <button className="icon-button search-button" aria-label="Search products" onClick={() => setSearchOpen(v => !v)}><Search size={20} /></button>
        <button className="icon-button cart-button" aria-label="Open cart" onClick={onCart}><ShoppingBag size={20} />{cartCount ? <span>{cartCount}</span> : null}</button>
        <button className="icon-button menu-button" aria-label="Toggle menu" onClick={() => setMenuOpen(v => !v)}>{menuOpen ? <X /> : <Menu />}</button>
      </div>
      {searchOpen ? <div className="search-panel"><Search size={18} /><input autoFocus aria-label="Search" placeholder="Search by brand or suit name…" onKeyDown={e => { if (e.key === 'Enter') { onFilter(e.currentTarget.value); document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' }); setSearchOpen(false) } }} /><button onClick={() => setSearchOpen(false)}><X size={18} /></button></div> : null}
    </header>
  </>
}

function Hero({ onFilter }) {
  const shop = filter => { onFilter(filter); document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' }) }
  return <main>
    <section className="hero section-shell">
      <div className="hero-copy">
        <h1>Original brands.<br />Honest prices.</h1>
        <p>Premium unstitched collections for women and men — verified, fairly priced, and ready to order.</p>
        <div className="hero-actions"><button className="button button--primary" onClick={() => shop('Ladies')}>Shop Ladies</button><button className="button button--outline" onClick={() => shop('Gents')}>Shop Gents</button></div>
        <div className="hero-proof"><ShieldCheck /><span><strong>100% original promise</strong>Not original? Return it easily.</span></div>
      </div>
      <div className="hero-media"><img src="images/hero-campaign.png" alt="Woman and man wearing refined Pakistani traditional clothing" /></div>
    </section>
  </main>
}

function Collections({ onFilter }) {
  const choose = filter => { onFilter(filter); document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' }) }
  return <section className="section-shell section-block" id="collections">
    <div className="section-heading"><div><p className="section-index">01 / Collections</p><h2>Shop by collection</h2></div><button className="text-link" onClick={() => choose('All')}>View all collections <ArrowRight size={17} /></button></div>
    <div className="category-grid">{categories.map(cat => <button className="category" key={cat.title} onClick={() => choose(cat.filter)}><div className="category-image"><img src={cat.image} alt={`${cat.title} unstitched collection`} /></div><div className="category-meta"><span><strong>{cat.title}</strong><small>{cat.subtitle}</small></span><ArrowRight /></div></button>)}</div>
  </section>
}

function DashboardDirectory({ onOpen }) {
  return <section className="dashboard-directory" id="dashboards"><div className="section-shell section-block"><div className="section-heading dashboard-heading"><div><p className="section-index">02 / Separate dashboards</p><h2>Choose your collection</h2></div><p>Har season aur offer ke liye Ladies aur Gents ki collection alag rakhi gayi hai.</p></div><div className="dashboard-groups">{dashboardGroups.map((group, index) => <article className="dashboard-group" key={group.type}><div className="dashboard-group-title"><span>0{index + 1}</span><div><h3>{group.type}</h3><p>{group.description}</p></div><small>{group.accent}</small></div><div className="dashboard-gender-grid"><button onClick={() => onOpen(group.type, 'Ladies')}><div><span>Ladies</span><strong>{group.type}</strong><small>View separate dashboard</small></div><img src={group.type === 'Winter' ? 'images/fabric-plum.png' : 'images/ladies-editorial.png'} alt={`Ladies ${group.type} collection`} /><ArrowRight /></button><button onClick={() => onOpen(group.type, 'Gents')}><div><span>Gents</span><strong>{group.type}</strong><small>View separate dashboard</small></div><img src={group.type === 'Winter' ? 'images/fabric-gents.png' : 'images/gents-editorial.png'} alt={`Gents ${group.type} collection`} /><ArrowRight /></button></div></article>)}</div></div></section>
}

function BrandMarquee() {
  return <section className="brand-strip" aria-label="Available brands"><p>Original collections from</p><div>{['Nishat Linen', 'Khaadi', 'Sapphire', 'Gul Ahmed', 'J.', 'Edenrobe', 'Alkaram', 'Bonanza'].map(b => <span key={b}>{b}</span>)}</div></section>
}

function ProductCard({ product, onOpen }) {
  return <article className="product-card">
    <button className="product-image" onClick={() => onOpen(product)} aria-label={`View ${product.brand} ${product.name}`}><img src={product.image} alt={`${product.brand} ${product.name}`} /><span className="product-tag">{product.tag}</span><span className="quick-view">Quick view</span></button>
    <div className="product-copy"><p className="product-brand">{product.brand_name || product.brand}</p><h3>{product.name}</h3><div className="price"><del>{money(Number(product.original_price ?? product.original))}</del><strong>{money(Number(product.sale_price ?? product.price))}</strong></div><div className="mini-colors" aria-label={`${product.colors.length} colours`}>{product.colors.map(c => <i key={c.name} style={{ background: c.hex }} />)}<small>{product.colors.length} colours</small></div></div>
  </article>
}

function BrandDirectory({ brands, onOpen }) {
  const grouped = { Ladies: brands.filter(brand => brand.gender === 'Ladies'), Gents: brands.filter(brand => brand.gender === 'Gents') }
  return <section className="brand-directory section-shell section-block" id="brands"><div className="section-heading"><div><p className="section-index">03 / Brand boutiques</p><h2>Shop every brand separately</h2></div><p className="brand-directory-note">Kisi brand ko kholen aur sirf usi brand ke tamam suits dekhen.</p></div>{['Ladies','Gents'].map(gender => <div className="brand-gender-section" key={gender}><h3>{gender} brands</h3><div className="brand-button-grid">{grouped[gender].map(brand => <button key={brand.id} onClick={() => onOpen(brand)}><span>{brand.name}</span><small>{gender} originals</small><ArrowRight /></button>)}</div></div>)}</section>
}

function BrandCatalog({ brand, products, onBack, onOpen }) {
  const collection = products.filter(product => Number(product.brand_id) === Number(brand.id))
  return <main className="brand-catalog"><section className="brand-catalog-hero"><div className="section-shell"><button className="back-link" onClick={onBack}><ArrowRight /> Back to all brands</button><p>{brand.gender} / Brand collection</p><h1>{brand.name}</h1><span>{brand.description}</span></div></section><section className="section-shell section-block"><div className="dashboard-list-heading"><div><p className="section-index">Original unstitched suits</p><h2>{brand.name} designs</h2></div><p>{collection.length} products</p></div><div className="product-grid">{collection.map(product => <ProductCard product={product} onOpen={onOpen} key={product.id} />)}</div></section><Guarantee /><Visit /></main>
}

function CollectionDashboard({ view, onBack, onSwitch, onOpen, products }) {
  const [brand, setBrand] = useState('All brands')
  const [sort, setSort] = useState('Featured')
  useEffect(() => { setBrand('All brands'); setSort('Featured'); window.scrollTo({ top: 0, behavior: 'smooth' }) }, [view.type, view.gender])
  const dashboardProducts = useMemo(() => {
    let selected = products.filter(product => {
      const genderMatches = product.gender === view.gender
      const typeMatches = view.type === 'Sale' ? product.tag === 'Sale' : view.type === 'New Arrivals' ? product.tag === 'New' : product.season === view.type
      return genderMatches && typeMatches && (brand === 'All brands' || product.brand === brand)
    })
    if (sort === 'Price: Low to High') selected = [...selected].sort((a, b) => a.price - b.price)
    if (sort === 'Price: High to Low') selected = [...selected].sort((a, b) => b.price - a.price)
    return selected
  }, [view, brand, sort])
  const brands = [...new Set(products.filter(product => product.gender === view.gender).map(product => product.brand))]
  const heroImage = view.gender === 'Ladies' ? 'images/ladies-editorial.png' : 'images/gents-editorial.png'
  return <main className="collection-dashboard"><section className="dashboard-hero"><div className="section-shell dashboard-hero-inner"><div className="dashboard-hero-copy"><button className="back-link" onClick={onBack}><ArrowRight /> Back to home</button><p>{view.gender} / {view.type}</p><h1>{view.gender}<br /><em>{view.type}</em></h1><span>{view.type === 'Sale' ? 'Original brands with genuine discounted prices.' : view.type === 'New Arrivals' ? 'Fresh designs, colours and premium unstitched fabrics.' : view.type === 'Summer' ? 'Light, breathable fabric selected for warm days.' : 'Rich khaddar, linen and warm seasonal textures.'}</span><div className="dashboard-stats"><div><strong>{dashboardProducts.length}</strong><small>Available suits</small></div><div><strong>100%</strong><small>Original promise</small></div></div></div><div className="dashboard-hero-image"><img src={heroImage} alt={`${view.gender} ${view.type} collection`} /></div></div></section><section className="dashboard-products section-shell section-block"><div className="dashboard-toolbar"><div className="gender-switch" role="group" aria-label="Switch gender"><button className={view.gender === 'Ladies' ? 'active' : ''} onClick={() => onSwitch(view.type, 'Ladies')}>Ladies</button><button className={view.gender === 'Gents' ? 'active' : ''} onClick={() => onSwitch(view.type, 'Gents')}>Gents</button></div><div className="dashboard-selects"><label>Brand<select value={brand} onChange={event => setBrand(event.target.value)}><option>All brands</option>{brands.map(name => <option key={name}>{name}</option>)}</select></label><label>Sort<select value={sort} onChange={event => setSort(event.target.value)}><option>Featured</option><option>Price: Low to High</option><option>Price: High to Low</option></select></label></div></div><div className="dashboard-list-heading"><div><p className="section-index">{view.gender} collection</p><h2>{view.type} edit</h2></div><p>{dashboardProducts.length} original products</p></div>{dashboardProducts.length ? <div className="product-grid">{dashboardProducts.map(product => <ProductCard product={product} onOpen={onOpen} key={product.id} />)}</div> : <div className="empty-dashboard"><h3>No products in this filter</h3><button className="text-link" onClick={() => setBrand('All brands')}>Clear brand filter <ArrowRight /></button></div>}</section><Guarantee /><Visit /></main>
}

function Products({ externalFilter, onOpen, products }) {
  const [filter, setFilter] = useState('All')
  useEffect(() => { if (externalFilter) setFilter(externalFilter) }, [externalFilter])
  const shown = useMemo(() => {
    if (!filter || filter === 'All') return products
    if (filter === 'Sale') return products.filter(p => p.tag === 'Sale')
    if (filter === 'New Arrivals') return products.filter(p => p.tag === 'New')
    const normalized = filter.toLowerCase()
    const matched = products.filter(p => [p.gender, p.season, p.brand, p.name].some(v => v.toLowerCase().includes(normalized)))
    return matched.length ? matched : products
  }, [filter])
  return <section className="section-shell section-block products-section" id="products">
    <div className="section-heading products-heading"><div><p className="section-index">02 / The edit</p><h2>Featured originals</h2></div><p>Authentic unstitched fabrics, handpicked for quality.</p></div>
    <div className="filter-row" role="group" aria-label="Filter products">{['All', 'Ladies', 'Gents', 'Summer', 'Winter', 'Sale', 'New Arrivals'].map(item => <button className={filter === item ? 'active' : ''} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div>
    <div className="product-grid">{shown.map(product => <ProductCard product={product} onOpen={onOpen} key={product.id} />)}</div>
  </section>
}

function ProductModal({ product, onClose, onAddToCart }) {
  const [color, setColor] = useState(product?.colors[0])
  const [qty, setQty] = useState(1)
  useEffect(() => { if (product) { setColor(product.colors[0]); setQty(1) } }, [product])
  useEffect(() => { document.body.classList.toggle('modal-open', Boolean(product)); return () => document.body.classList.remove('modal-open') }, [product])
  if (!product) return null
  const activeColor = color || product.colors[0]
  const msg = `Assalam-o-Alaikum, main ${product.brand} ${product.name} order karna chahta/chahti hoon. Colour: ${activeColor.name}, Quantity: ${qty}, Price: ${money(product.price)}.`
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-title">
      <button className="modal-close" aria-label="Close product details" onClick={onClose}><X /></button>
      <div className="modal-gallery"><div className="thumbs"><button className="selected"><img src={product.image} alt="Product view" /></button>{product.colors.slice(0, 3).map(c => <button key={c.name} onClick={() => setColor(c)}><img src={c.image} alt={`${c.name} colour`} /></button>)}</div><div className="main-product-image"><img src={activeColor.image} alt={`${product.brand} ${product.name} in ${activeColor.name}`} /></div></div>
      <div className="modal-info"><p className="product-brand">{product.brand_name || product.brand}</p><h2 id="product-title">{product.name}</h2><div className="modal-price"><del>{money(Number(product.original_price ?? product.original))}</del><strong>{money(Number(product.sale_price ?? product.price))}</strong><span>{Math.round((1 - Number(product.sale_price ?? product.price) / Number(product.original_price ?? product.original)) * 100)}% OFF</span></div><p className="description">Premium-quality original unstitched fabric with beautiful colour, fine texture, and a refined finish for an elegant everyday look.</p><div className="option-block"><p>Colour: <strong>{activeColor.name}</strong></p><div className="swatches">{product.colors.map(c => <button key={c.name} className={c.name === activeColor.name ? 'selected' : ''} onClick={() => setColor(c)} aria-label={c.name}><i style={{ background: c.hex }} /><span>{c.name}</span></button>)}</div></div><div className="stock"><i /> In stock & ready to order</div><div className="quantity-row"><span>Quantity</span><div><button aria-label="Reduce quantity" onClick={() => setQty(q => Math.max(1, q - 1))}><Minus /></button><strong>{qty}</strong><button aria-label="Increase quantity" onClick={() => setQty(q => q + 1)}><Plus /></button></div></div><button className="button button--primary order-button" onClick={() => { onAddToCart(product,activeColor.name,qty); onClose() }}><ShoppingBag /> Add to cart</button><a className="whatsapp-order-link" href={whatsappUrl(msg)} target="_blank" rel="noreferrer"><span className="wa-dot">W</span> Ask on WhatsApp</a><div className="modal-assurances"><p><ShieldCheck />100% original brand guarantee</p><p><Check />Easy return if not original</p></div></div>
    </section>
  </div>
}

function CartDrawer({ cart, setCart, onClose, onCheckout }) {
  const subtotal = cart.reduce((sum, item) => sum + Number(item.product.sale_price ?? item.product.price) * item.quantity, 0)
  return <div className="cart-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><aside className="cart-drawer"><div className="cart-title"><div><p className="section-index">Your shopping bag</p><h2>Cart</h2></div><button onClick={onClose}><X /></button></div>{cart.length ? <><div className="cart-items">{cart.map(item => <article key={`${item.product.id}-${item.color}`}><img src={item.product.image_url || item.product.image} alt={item.product.name} /><div><p>{item.product.brand_name || item.product.brand}</p><h3>{item.product.name}</h3><small>Colour: {item.color}</small><div className="cart-qty"><button onClick={() => setCart(items => items.map(row => row === item ? {...row,quantity:Math.max(1,row.quantity-1)} : row))}><Minus /></button><span>{item.quantity}</span><button onClick={() => setCart(items => items.map(row => row === item ? {...row,quantity:row.quantity+1} : row))}><Plus /></button><button className="remove" onClick={() => setCart(items => items.filter(row => row !== item))}>Remove</button></div></div><strong>{money(Number(item.product.sale_price ?? item.product.price) * item.quantity)}</strong></article>)}</div><div className="cart-summary"><p><span>Subtotal</span><strong>{money(subtotal)}</strong></p><small>Delivery charges are calculated at checkout.</small><button className="button button--primary" onClick={onCheckout}>Cash on Delivery Checkout</button></div></> : <div className="empty-cart"><ShoppingBag /><h3>Your cart is empty</h3><button className="text-link" onClick={onClose}>Continue shopping <ArrowRight /></button></div>}</aside></div>
}

function Checkout({ cart, onBack, onSuccess }) {
  const [form,setForm]=useState({full_name:'',phone:'',whatsapp:'',email:'',address:'',city:'Mianwali',province:'Punjab',postal_code:'',notes:'',terms_accepted:false})
  const [status,setStatus]=useState({loading:false,error:''})
  const subtotal=cart.reduce((sum,item)=>sum+Number(item.product.sale_price ?? item.product.price)*item.quantity,0);const delivery=subtotal>=5000?0:250
  const update=event=>setForm(current=>({...current,[event.target.name]:event.target.type==='checkbox'?event.target.checked:event.target.value}))
  const submit=async event=>{event.preventDefault();setStatus({loading:true,error:''});try{const result=await api('order',{method:'POST',body:JSON.stringify({...form,items:cart.map(item=>({product_id:item.product.id,quantity:item.quantity,color:item.color}))})});onSuccess(result)}catch(error){setStatus({loading:false,error:error.message})}}
  return <main className="checkout-page section-shell section-block"><button className="back-link" onClick={onBack}><ArrowRight /> Back to cart</button><div className="checkout-heading"><p className="section-index">Secure COD order</p><h1>Delivery details</h1><p>We collect only the information required to deliver and confirm your order.</p></div><form className="checkout-layout" onSubmit={submit}><section className="checkout-form"><h2>Customer information</h2><div className="form-grid"><label>Full legal name *<input name="full_name" required value={form.full_name} onChange={update} /></label><label>Phone number *<input name="phone" required value={form.phone} onChange={update} /></label><label>WhatsApp number<input name="whatsapp" value={form.whatsapp} onChange={update} /></label><label>Email address<input name="email" type="email" value={form.email} onChange={update} /></label><label className="full">Complete delivery address *<textarea name="address" required value={form.address} onChange={update} /></label><label>City *<input name="city" required value={form.city} onChange={update} /></label><label>Province *<select name="province" value={form.province} onChange={update}><option>Punjab</option><option>Sindh</option><option>Khyber Pakhtunkhwa</option><option>Balochistan</option><option>Islamabad</option></select></label><label>Postal code<input name="postal_code" value={form.postal_code} onChange={update} /></label><label className="full">Delivery note<textarea name="notes" value={form.notes} onChange={update} /></label></div><label className="legal-check"><input type="checkbox" name="terms_accepted" checked={form.terms_accepted} onChange={update} required /><span>I confirm that my details are correct and agree to Cash on Delivery, delivery contact, and the original-brand return policy.</span></label>{status.error?<p className="form-error">{status.error}</p>:null}</section><aside className="checkout-summary"><h2>Order summary</h2>{cart.map(item=><div className="checkout-item" key={`${item.product.id}-${item.color}`}><img src={item.product.image_url || item.product.image} alt="" /><span><strong>{item.product.name}</strong><small>{item.color} · Qty {item.quantity}</small></span><b>{money(Number(item.product.sale_price ?? item.product.price)*item.quantity)}</b></div>)}<p><span>Subtotal</span><b>{money(subtotal)}</b></p><p><span>Delivery</span><b>{delivery?money(delivery):'Free'}</b></p><p className="checkout-total"><span>Total</span><b>{money(subtotal+delivery)}</b></p><div className="cod-box"><strong>Cash on Delivery</strong><small>Pay in cash when your order arrives.</small></div><button className="button button--primary" disabled={status.loading}>{status.loading?'Placing order…':'Place COD order'}</button></aside></form></main>
}

function BrandCollections() {
  return <section className="brand-collections section-shell section-block"><div className="brands-image"><img src="images/ladies-editorial.png" alt="Ladies premium unstitched collection" /></div><div className="brands-copy"><p className="section-index">03 / Brands</p><h2>Your favourite names,<br />under one roof.</h2><p>From airy summer lawn to rich winter textures, our collection brings trusted Pakistani labels together at honest prices.</p><div className="brand-columns"><div><h3>Ladies</h3>{ladiesBrands.map(b => <span key={b}>{b}</span>)}</div><div><h3>Gents</h3>{gentsBrands.map(b => <span key={b}>{b}</span>)}</div></div></div></section>
}

function Guarantee() {
  const items = [{ icon: <ShieldCheck />, title: '100% Original', text: 'Every label is represented honestly.' }, { icon: <Tag />, title: 'Fair Prices', text: 'Premium quality at honest low prices.' }, { icon: <ShoppingBag />, title: 'Easy Returns', text: 'Not original? Return it easily.' }]
  return <section className="guarantee" id="guarantee"><div className="section-shell"><div className="guarantee-intro"><h2>Originality,<br /><em>guaranteed.</em></h2><p>We deal in genuine branded suits. If an item is not an original brand, you can return it — simple, fair, and without deception.</p></div><div className="assurance-grid">{items.map(item => <article key={item.title}><div>{item.icon}</div><span><h3>{item.title}</h3><p>{item.text}</p></span></article>)}</div></div></section>
}

function About() {
  return <section className="about section-shell section-block" id="about"><div className="about-portrait"><img src="images/gents-editorial.png" alt="Abid Cloth House menswear collection" /><span>Since 2012 · Mianwali</span></div><div className="about-copy"><p className="section-index">04 / About us</p><h2>Built on trust.<br />Led by <em>Abid Ali Khan.</em></h2><p>At Sherwani Brands Collection, we believe premium-quality branded clothing should be within everyone's reach. That is why we bring original ladies and gents unstitched suits at competitive prices — with clear information and complete honesty.</p><p>Hamare paas kam rate mein behtareen quality milti hai. Koi dhoka, koi fareb nahi — sirf original brands, khoobsurat fabrics aur bharosa.</p><a className="text-link" href="#visit">Plan a live visit <ArrowRight /></a></div></section>
}

function Visit() {
  return <section className="visit" id="visit"><div className="section-shell visit-inner"><div><p className="section-index section-index--light">05 / Visit us</p><h2>See the quality<br />for yourself.</h2></div><div className="visit-details"><div><MapPin /><span><small>Store address</small>Gali Reshman Wali, near Rehman Cloth,<br />Muslim Bazar, Mianwali</span></div><div><Phone /><span><small>Call or WhatsApp</small><a href="tel:+923336824583">0333 6824583</a><a href="tel:+923347936884">0334 7936884</a></span></div><a className="button button--light" href={whatsappUrl('Assalam-o-Alaikum, main live visit ke liye location confirm karna chahta/chahti hoon.')} target="_blank" rel="noreferrer">Get location on WhatsApp <ArrowRight /></a></div></div></section>
}

function Footer() {
  return <footer><div className="section-shell footer-inner"><Logo light /><div><h3>Shop</h3><a href="#collections">Ladies</a><a href="#collections">Gents</a><a href="#products">New Arrivals</a><a href="#products">Sale</a></div><div><h3>Information</h3><a href="#about">About Us</a><a href="#guarantee">Originality Promise</a><a href="#visit">Contact Us</a></div><div><h3>Order directly</h3><p>Questions about colours, stock or delivery?</p><a className="footer-wa" href={whatsappUrl('Assalam-o-Alaikum, mujhe collection ke bare mein maloomat chahiye.')} target="_blank" rel="noreferrer">WhatsApp us <ArrowRight /></a></div></div><div className="section-shell copyright"><span>© 2026 Sherwani Brands Collection. All rights reserved.</span><span>Original brands. Honest prices. Complete trust.</span></div></footer>
}

export default function App() {
  const [filter, setFilter] = useState('All')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [brandView, setBrandView] = useState(null)
  const [catalog,setCatalog]=useState({brands:[],categories:[],products:[]})
  const [cart,setCart]=useState([])
  const [cartOpen,setCartOpen]=useState(false)
  const [checkout,setCheckout]=useState(false)
  const [orderSuccess,setOrderSuccess]=useState(null)
  useEffect(()=>{api('catalog').then(data=>setCatalog({...data,products:data.products.map(product=>({...product,image:product.image_url,price:Number(product.sale_price),original:Number(product.original_price),brand:product.brand_name,tag:Number(product.is_sale)?'Sale':Number(product.is_new)?'New':'Original',colors:(product.colors?.length?product.colors:[{name:'Default',hex:'#173f35'}]).map(color=>({...color,image:product.image_url}))}))})).catch(()=>setCatalog({brands:[],categories:[],products:seedProducts}))},[])
  const openDashboard = (type, gender) => setDashboard({ type, gender })
  const addToCart=(product,color,quantity)=>{setCart(items=>{const existing=items.find(item=>item.product.id===product.id&&item.color===color);return existing?items.map(item=>item===existing?{...item,quantity:item.quantity+quantity}:item):[...items,{product,color,quantity}]});setCartOpen(true)}
  const cartCount=cart.reduce((sum,item)=>sum+item.quantity,0)
  if(orderSuccess)return <><Header onFilter={()=>setOrderSuccess(null)} onDashboard={()=>setOrderSuccess(null)} cartCount={0} onCart={()=>{}}/><main className="order-success"><Check/><p>Order placed successfully</p><h1>Thank you.</h1><span>Your order number is <strong>{orderSuccess.order_number}</strong>. We will contact you to confirm Cash on Delivery.</span><button className="button button--primary" onClick={()=>{setOrderSuccess(null);setCheckout(false);setCart([])}}>Continue shopping</button></main><Footer/></>
  if(checkout)return <><Header onFilter={()=>setCheckout(false)} onDashboard={()=>setCheckout(false)} cartCount={cartCount} onCart={()=>setCartOpen(true)}/><Checkout cart={cart} onBack={()=>{setCheckout(false);setCartOpen(true)}} onSuccess={setOrderSuccess}/><Footer/></>
  const page=brandView?<BrandCatalog brand={brandView} products={catalog.products} onBack={()=>setBrandView(null)} onOpen={setSelectedProduct}/>:dashboard?<CollectionDashboard view={dashboard} products={catalog.products} onBack={()=>setDashboard(null)} onSwitch={openDashboard} onOpen={setSelectedProduct}/>:<><Hero onFilter={setFilter}/><Collections onFilter={setFilter}/><DashboardDirectory onOpen={openDashboard}/><BrandDirectory brands={catalog.brands} onOpen={setBrandView}/><Products products={catalog.products} externalFilter={filter} onOpen={setSelectedProduct}/><Guarantee/><About/><Visit/></>
  return <><Header onFilter={value=>{setDashboard(null);setBrandView(null);setFilter(value)}} onDashboard={(type,gender)=>{setBrandView(null);openDashboard(type,gender)}} cartCount={cartCount} onCart={()=>setCartOpen(true)}/>{page}<Footer/><a className="floating-wa" href={whatsappUrl('Assalam-o-Alaikum, mujhe Sherwani Brands Collection ke bare mein maloomat chahiye.')} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">W<span>Chat with us</span></a><ProductModal product={selectedProduct} onClose={()=>setSelectedProduct(null)} onAddToCart={addToCart}/>{cartOpen?<CartDrawer cart={cart} setCart={setCart} onClose={()=>setCartOpen(false)} onCheckout={()=>{setCartOpen(false);setCheckout(true)}}/>:null}</>
}
