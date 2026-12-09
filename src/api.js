/**
 * Thin fetch wrapper for the Flask API.
 * Adds the JWT, serialises JSON and throws `ApiError` with the server's message.
 */
const BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'token';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

/** Remove empty values and build a query string. */
function toQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== false) q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

/**
 * @param {string} path   e.g. '/api/products'
 * @param {{method?:string, body?:object, params?:object}} [opts]
 * @returns {Promise<object>} parsed JSON body
 * @throws {ApiError}
 */
export async function request(path, { method = 'GET', body, params } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(BASE + path + toQuery(params), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is it running?', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event('auth:expired'));
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

const get = (p, params) => request(p, { params });
const send = (method) => (p, body) => request(p, { method, body });
const post = send('POST'), put = send('PUT'), patch = send('PATCH');
const del = (p) => request(p, { method: 'DELETE' });

export const api = {
  // auth
  register: (b) => post('/api/auth/register', b),
  login: (b) => post('/api/auth/login', b),
  me: () => get('/api/auth/me'),
  updateMe: (b) => patch('/api/auth/me', b),
  changePassword: (b) => post('/api/auth/change-password', b),
  // catalogue
  products: (params) => get('/api/products', params),
  product: (id) => get(`/api/products/${id}`),
  categories: () => get('/api/products/categories'),
  reviews: (id) => get(`/api/products/${id}/reviews`),
  myReviews: () => get('/api/products/my-reviews'),
  store: () => get('/api/store'),
  order: (id) => get(`/api/orders/${id}`),
  addReview: (id, b) => post(`/api/products/${id}/reviews`, b),
  // cart
  cart: () => get('/api/cart'),
  addToCart: (product_id, quantity = 1) => post('/api/cart/items', { product_id, quantity }),
  setCartQty: (id, quantity) => put(`/api/cart/items/${id}`, { quantity }),
  removeFromCart: (id) => del(`/api/cart/items/${id}`),
  // orders
  checkout: (b) => post('/api/orders/checkout', b),
  orders: (params) => get('/api/orders', params),
  cancelOrder: (id) => post(`/api/orders/${id}/cancel`),
  // notifications
  notifications: () => get('/api/notifications'),
  readNotification: (id) => post(`/api/notifications/${id}/read`),
  readAllNotifications: () => post('/api/notifications/read-all'),
  // seller
  sellerStats: () => get('/api/seller/stats'),
  sellerProducts: () => get('/api/seller/products'),
  sellerProduct: (id) => get(`/api/seller/products/${id}`),
  createProduct: (b) => post('/api/seller/products', b),
  updateProduct: (id, b) => patch(`/api/seller/products/${id}`, b),
  deleteProduct: (id) => del(`/api/seller/products/${id}`),
  sellerOrders: (params) => get('/api/seller/orders', params),
  setOrderStatus: (id, status, note, tracking) => patch(`/api/seller/orders/${id}/status`, { status, note, tracking }),
};
