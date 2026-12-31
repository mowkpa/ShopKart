import samples from './sample.json';

export const demo = import.meta.env.VITE_GUEST_DEMO === 'true';
const store = 'shopkart.guest.v1';
const catalog = samples.map((p, i) => ({ ...p, _id: String(i + 1) }));
const state = (demo ? JSON.parse(sessionStorage.getItem(store) || 'null') : null) ??
  { quantities: {}, saved: [], orders: [] };
const guest = { fullName: 'Demo Guest', email: 'guest@example.com', phone: '0000000000' };

async function request(method, url, body = {}) {
  const [, resource, id] = url.split('/');
  const product = catalog.find(p => p._id === id);
  const result = { success: true };
  const save = () => sessionStorage.setItem(store, JSON.stringify(state));
  if (url === '/customers/me') {
    result.customer = { ...guest, wishlist: state.saved };
  } else if (resource === 'products') {
    const { category, search = '' } = body.params || {};
    result.products = catalog.filter(p => (!category || category === p.category)
      && p.name.toLowerCase().includes(search.toLowerCase()));
    result.product = product;
  } else if (resource === 'wishlist') {
    if (product) {
      state.saved = state.saved.filter(key => key !== id);
      if (method === 'post') state.saved.push(id);
      save();
    }
    result.wishlist = catalog.filter(p => state.saved.includes(p._id));
  } else if (resource === 'cart' || resource === 'orders') {
    if (resource === 'cart' && product) {
      const quantity = method === 'patch' ? body.quantity : (state.quantities[id] || 0) + 1;
      if (method === 'delete') delete state.quantities[id];
      else if (Number.isInteger(quantity) && quantity > 0 && quantity <= product.stock) {
        state.quantities[id] = quantity;
      } else throw new Error('Not enough sample stock');
      save();
      result.message = 'Demo cart updated';
    }
    const cart = catalog.filter(p => state.quantities[p._id])
      .map(product => ({ product, quantity: state.quantities[product._id] }));
    const subtotal = cart.reduce((n, row) => n + row.product.price * row.quantity, 0);
    if (url === '/orders/simulate') {
      if (!cart.length) throw new Error('The demo cart is empty');
      state.orders.unshift({
        _id: 'DEMO-' + (state.orders.length + 1), createdAt: new Date().toISOString(),
        status: 'SIMULATED', paymentStatus: 'NO CHARGE', totalAmount: subtotal,
        items: cart.map(row => ({ ...row.product, quantity: row.quantity })),
        shippingAddress: { ...guest, addressLine1: 'Example Street', city: 'Bengaluru',
          state: 'Karnataka', pincode: '560001' },
      });
      state.quantities = {};
      save();
    }
    Object.assign(result, { orders: state.orders, cart, subtotal,
      totalItems: cart.reduce((n, row) => n + row.quantity, 0) });
  } else throw new Error('Unavailable in the guest demo');
  return { data: result };
}

export const guestApi = Object.fromEntries(['get', 'post', 'patch', 'delete']
  .map(method => [method, (url, body) => request(method, url, body)]));
export function resetGuest() {
  sessionStorage.removeItem(store);
  window.location.replace('/products');
}
