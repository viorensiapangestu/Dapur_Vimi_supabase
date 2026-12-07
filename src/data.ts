export type Product = { id: string; name: string; cat: string; desc: string; price: number; available: boolean; pop: number; added: number; img: string; kind: 'drink' | 'food' }
export const CATS = [
  { id: 'thai', name: 'Thai Tea' },
  { id: 'rasa', name: 'Original Taste' },
  { id: 'coffee', name: 'Coffee' },
  { id: 'food', name: 'Food' },
]
const P = (id: string, name: string, cat: string, price: number, pop: number, added: number, desc: string): Product => ({ id, name, cat, price, available: true, pop, added, img: `/menu/${id}.jpg`, desc, kind: cat === 'food' ? 'food' : 'drink' })
export const PRODUCTS: Product[] = [
  P('t1', 'Thai Tea Ori', 'thai', 15000, 98, 3, 'Our signature Thai tea with creamy milk.'),
  P('t2', 'Green Tea', 'thai', 16000, 80, 5, 'Fresh green tea with a natural matcha taste.'),
  P('t3', 'Thai Milo', 'thai', 17000, 84, 14, 'Thai tea crowned with chocolate malt Milo.'),
  P('t4', 'Thai Ovaltine', 'thai', 17000, 78, 6, 'Thai tea with crunchy malted Ovaltine.'),
  P('t5', 'Thai Royal Choco', 'thai', 18000, 82, 12, 'Thai tea layered with rich royal chocolate.'),
  P('t6', 'Thai Hazelnut', 'thai', 18000, 76, 8, 'Thai tea with sweet, nutty hazelnut syrup.'),
  P('o1', 'Brown Sugar Milk', 'rasa', 18000, 95, 7, 'Creamy milk, brown sugar syrup and boba pearls.'),
  P('o2', 'Teh Tarik Malay', 'rasa', 16000, 83, 13, 'Frothy pulled milk tea, Malaysian style.'),
  P('o3', 'Red Velvet', 'rasa', 18000, 86, 9, 'Creamy red velvet milk with a cheesy foam top.'),
  P('o4', 'Choco Hazelnut', 'rasa', 19000, 81, 10, 'Rich chocolate milk with hazelnut.'),
  P('o5', 'Taro', 'rasa', 17000, 88, 4, 'Smooth, nutty and lightly sweet taro milk.'),
  P('o6', 'Milo', 'rasa', 17000, 85, 15, 'Classic chocolate malt milk over ice.'),
  P('o7', 'Ovaltine', 'rasa', 17000, 79, 16, 'Malty chocolate milk with crunchy Ovaltine.'),
  P('o8', 'Choco Oreo', 'rasa', 19000, 87, 2, 'Chocolate milk topped with crushed Oreo.'),
  P('c1', 'Coffee Thailand', 'coffee', 17000, 77, 17, 'Strong Thai-style iced coffee with sweet milk.'),
  P('c2', 'Cappuccino', 'coffee', 18000, 74, 1, 'Espresso with velvety steamed milk foam.'),
  P('c3', 'Caramel Latte', 'coffee', 19000, 70, 18, 'Espresso, milk and buttery caramel drizzle.'),
  P('c4', 'Coffee Gula Aren', 'coffee', 18000, 92, 19, 'Milk coffee sweetened with palm sugar.'),
  P('c5', 'Tiramisu Coffee', 'coffee', 20000, 75, 20, 'Coffee with mascarpone cream and cocoa.'),
  P('c6', 'Coffee Milo', 'coffee', 19000, 73, 21, 'Espresso meets chocolate malt Milo.'),
  P('c7', 'Coffee Hazelnut', 'coffee', 20000, 72, 22, 'Iced coffee with a hazelnut twist.'),
  P('c8', 'Coffee Oreo', 'coffee', 20000, 71, 23, 'Iced coffee with crushed Oreo cookies.'),
  P('r1', 'Rice Miso Soup Tofu', 'food', 20000, 89, 11, 'Steamed rice with miso soup, tofu, spring onion and seaweed.'),
  P('r2', 'Hainan Chicken Rice', 'food', 25000, 91, 24, 'Fragrant rice, poached chicken, cucumber, ginger and chili sauce.'),
  P('r3', 'Charsiu Chicken Rice', 'food', 25000, 90, 25, 'Glossy char siu chicken over rice with greens.'),
  P('r4', 'Rice Japanese Curry', 'food', 30000, 88, 26, 'Japanese rice with thick curry, chicken, potato and carrot.'),
]
export const BOBA_IMG = '/menu/b1.jpg'
export const priceText = (p: Product) => rp(p.price)
export const lineText = (i: CartItem) => rp(lineTotal(i))
export const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim()
export const matches = (p: Product, q: string) => { const n = norm(q); if (!n) return true; const hay = norm(p.name + ' ' + (CATS.find((c) => c.id === p.cat)?.name || '')); return hay.includes(n) || hay.replace(/ /g, '').includes(n.replace(/ /g, '')) }
export const prod = (id: string) => PRODUCTS.find((p) => p.id === id)!
export const TOPPINGS = [
  { name: 'Boba (Tapioca Pearls)', price: 2000 },
  { name: 'Grass Jelly', price: 4000 },
  { name: 'Pudding', price: 5000 },
  { name: 'Aloe Vera', price: 4000 },
]
export const ADDONS = [
  { name: 'Extra Milk', price: 3000 },
  { name: 'Extra Tea', price: 3000 },
  { name: 'Whipped Cream', price: 5000 },
]
export const SUGARS = [0, 25, 50, 75, 100]
export const ICES = ['No Ice', 'Less Ice', 'Normal Ice', 'Extra Ice']
export const LARGE_EXTRA = 5000
export type CartItem = { id: string; pid: string; size: 'Regular' | 'Large'; sugar: number; ice: string; toppings: string[]; addons: string[]; qty: number; note?: string }
export const unitPrice = (i: Omit<CartItem, 'id' | 'qty'>) => {
  const p = prod(i.pid)
  if (p.kind !== 'drink') return p.price
  return p.price + (i.size === 'Large' ? LARGE_EXTRA : 0) + i.toppings.reduce((s, t) => s + (TOPPINGS.find((x) => x.name === t)?.price || 0), 0) + i.addons.reduce((s, t) => s + (ADDONS.find((x) => x.name === t)?.price || 0), 0)
}
export const lineTotal = (i: CartItem) => unitPrice(i) * i.qty
export const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID')
export const VOUCHERS = [
  { id: 'v1', name: 'Free Topping', desc: 'One topping of your choice on us, applied to your drink order.', cost: 100, expires: '31 Dec 2026', kind: 'topping' },
  { id: 'v2', name: '10% Discount', desc: 'Take 10% off your order subtotal.', cost: 200, expires: '30 Nov 2026', kind: 'pct' },
  { id: 'v3', name: 'Free Regular Drink', desc: 'Your cheapest drink in the cart is free.', cost: 350, expires: '31 Oct 2026', kind: 'drink' },
  { id: 'v4', name: 'Discount on Next Order', desc: 'Rp15.000 off your next order.', cost: 150, expires: '31 Dec 2026', kind: 'flat' },
]
export const LEVELS = [
  { name: 'Vimi Member', min: 0, benefits: ['Earn 1 point per Rp1.000', 'Birthday drink surprise'] },
  { name: 'Vimi Silver', min: 500, benefits: ['Earn 1.2x points', 'Free topping every month', 'Early access to new flavors'] },
  { name: 'Vimi Gold', min: 1500, benefits: ['Earn 1.5x points', 'Free regular drink every month', 'Priority pickup queue'] },
]
export const levelOf = (lifetime: number) => [...LEVELS].reverse().find((l) => lifetime >= l.min)!
export const AREAS = [
  { name: 'Tebet', km: 1.5 }, { name: 'Setiabudi', km: 3 }, { name: 'Menteng', km: 4.5 }, { name: 'Kuningan', km: 6 }, { name: 'Kemang', km: 8 },
]
export const deliveryFee = (km: number) => 5000 + Math.ceil(Math.max(0, km - 2)) * 2000
export const FAQS = [
  { q: 'How do I pick up my order?', a: 'Once your order is Ready, open Order Status and tap "View Pickup QR Code". Show it to our crew at the stall counter.' },
  { q: 'How long does preparation take?', a: 'Drinks usually take 8-12 minutes. Rice dishes may take up to 20 minutes during busy hours.' },
  { q: 'How does QRIS payment work?', a: 'At checkout, scan the QRIS code with any banking or e-wallet app, then tap "Confirm Payment".' },
  { q: 'How do I earn loyalty points?', a: 'You earn 1 point for every Rp1.000 spent. Redeem points for vouchers in the Rewards section.' },
  { q: 'Can I change my order after paying?', a: 'Please contact the stall via WhatsApp right away; orders already being prepared cannot be changed.' },
]
