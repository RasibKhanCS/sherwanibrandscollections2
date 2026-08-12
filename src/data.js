export const categories = [
  { title: 'Ladies', subtitle: 'Lawn · Linen · Khaddar', image: 'images/ladies-editorial.png', filter: 'Ladies' },
  { title: 'Gents', subtitle: 'Wash & Wear · Cotton', image: 'images/gents-editorial.png', filter: 'Gents' },
  { title: 'Summer', subtitle: 'Light, breathable fabrics', image: 'images/fabric-sage.png', filter: 'Summer' },
  { title: 'Winter', subtitle: 'Warm seasonal textures', image: 'images/fabric-gents.png', filter: 'Winter' },
]

const ladiesColours = [
  { name: 'Sage', hex: '#9eaa8e', image: 'images/fabric-sage.png' },
  { name: 'Ivory', hex: '#e9e1d3', image: 'images/fabric-plum.png' },
  { name: 'Plum', hex: '#6b284f', image: 'images/fabric-plum.png' },
]
const gentsColours = [
  { name: 'Charcoal', hex: '#34363a', image: 'images/fabric-gents.png' },
  { name: 'Midnight', hex: '#17202a', image: 'images/fabric-gents.png' },
  { name: 'Bottle Green', hex: '#173f35', image: 'images/gents-editorial.png' },
]

export const products = [
  { id: 1, brand: 'Sapphire', name: 'Botanical Lawn — 3 Piece', gender: 'Ladies', season: 'Summer', price: 3290, original: 4690, tag: 'Sale', image: 'images/fabric-sage.png', colors: ladiesColours },
  { id: 2, brand: 'Khaadi', name: 'Ivory Bloom Lawn — 3 Piece', gender: 'Ladies', season: 'Summer', price: 2850, original: 4250, tag: 'Sale', image: 'images/fabric-plum.png', colors: ladiesColours },
  { id: 3, brand: 'Nishat Linen', name: 'Garden Mist Lawn — 3 Piece', gender: 'Ladies', season: 'Summer', price: 2990, original: 4490, tag: 'New', image: 'images/fabric-sage.png', colors: ladiesColours },
  { id: 4, brand: 'Gul Ahmed', name: 'Floral Air Lawn — 3 Piece', gender: 'Ladies', season: 'Summer', price: 2890, original: 4350, tag: 'Sale', image: 'images/fabric-plum.png', colors: ladiesColours },
  { id: 5, brand: 'J.', name: 'Executive Wash & Wear', gender: 'Gents', season: 'Summer', price: 2990, original: 4590, tag: 'Sale', image: 'images/fabric-gents.png', colors: gentsColours },
  { id: 6, brand: 'Edenrobe', name: 'Premium Cotton Unstitched', gender: 'Gents', season: 'Winter', price: 2690, original: 3990, tag: 'New', image: 'images/fabric-gents.png', colors: gentsColours },
  { id: 7, brand: 'Bonanza Satrangi', name: 'Classic Khaddar — 2 Piece', gender: 'Gents', season: 'Winter', price: 2890, original: 4290, tag: 'Sale', image: 'images/gents-editorial.png', colors: gentsColours },
  { id: 8, brand: 'Alkaram Studio', name: 'Embroidered Linen — 3 Piece', gender: 'Ladies', season: 'Winter', price: 2990, original: 4450, tag: 'New', image: 'images/ladies-editorial.png', colors: ladiesColours },
  { id: 9, brand: 'Cambridge', name: 'Air Cotton Unstitched', gender: 'Gents', season: 'Summer', price: 2790, original: 4190, tag: 'New', image: 'images/fabric-gents.png', colors: gentsColours },
  { id: 10, brand: 'Diners', name: 'Summer Wash & Wear', gender: 'Gents', season: 'Summer', price: 2590, original: 3890, tag: 'Sale', image: 'images/gents-editorial.png', colors: gentsColours },
  { id: 11, brand: 'Warda', name: 'Velvet Bloom Khaddar — 3 Piece', gender: 'Ladies', season: 'Winter', price: 3390, original: 4890, tag: 'Sale', image: 'images/fabric-plum.png', colors: ladiesColours },
  { id: 12, brand: 'Zara Shahjahan', name: 'Ivory Winter Linen — 3 Piece', gender: 'Ladies', season: 'Winter', price: 3790, original: 5190, tag: 'New', image: 'images/ladies-editorial.png', colors: ladiesColours },
  { id: 13, brand: 'Charcoal', name: 'Winter Karandi Unstitched', gender: 'Gents', season: 'Winter', price: 3190, original: 4590, tag: 'New', image: 'images/fabric-gents.png', colors: gentsColours },
  { id: 14, brand: 'Gul Ahmed', name: 'Classic Winter Khaddar — 3 Piece', gender: 'Ladies', season: 'Winter', price: 3090, original: 4690, tag: 'Sale', image: 'images/fabric-sage.png', colors: ladiesColours },
  { id: 15, brand: 'Alkaram Men', name: 'Executive Winter Wash & Wear', gender: 'Gents', season: 'Winter', price: 2990, original: 4490, tag: 'Sale', image: 'images/gents-editorial.png', colors: gentsColours },
  { id: 16, brand: 'Gul Ahmed Men', name: 'Summer Breeze Cotton', gender: 'Gents', season: 'Summer', price: 2890, original: 4290, tag: 'New', image: 'images/fabric-gents.png', colors: gentsColours },
]

export const dashboardGroups = [
  { type: 'Sale', description: 'Original branded suits at reduced prices', accent: 'Up to 35% off' },
  { type: 'New Arrivals', description: 'The latest unstitched designs and colours', accent: 'Just arrived' },
  { type: 'Summer', description: 'Light lawn, cotton and wash & wear', accent: 'Breathable edit' },
  { type: 'Winter', description: 'Khaddar, linen, karandi and warm fabrics', accent: 'Seasonal edit' },
]

export const ladiesBrands = ['Nishat Linen', 'Khaadi', 'Warda', 'Sapphire', 'Gul Ahmed', 'Zara Shahjahan', 'Alkaram Studio', 'Bonanza Satrangi']
export const gentsBrands = ['J.', 'Edenrobe', 'Gul Ahmed Men', 'Alkaram Men', 'Bonanza Satrangi', 'Cambridge', 'Charcoal', 'Diners']
