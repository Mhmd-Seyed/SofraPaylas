import axios from 'axios';
import { demoAdapter } from './demoApi';

// ---------------------------------------------------------------------------
// Axios istemcisi
// - Her isteğe "Authorization: Bearer <token>" başlığını otomatik ekler.
// - API hata mesajlarını yakalar ve error.userMessage olarak Türkçe sunar.
// - 401 yanıtında oturumu sonlandırmak için uygulamaya olay gönderir.
// - Backend henüz bağlı değilse (VITE_API_URL tanımsız ya da sunucuya ulaşılamıyorsa)
//   kurgusal örnek verilerle çalışan demo moduna geçer (sayfa yenilenince sıfırlanır).
// ---------------------------------------------------------------------------

const API_URL = (import.meta.env.VITE_API_URL || '').trim();
export const TOKEN_KEY = 'sofrapaylas_token';
export const UNAUTHORIZED_EVENT = 'sofrapaylas:unauthorized';

let demoMode = !API_URL;
const demoListeners = new Set();

export const isDemoMode = () => demoMode;
export function onDemoModeChange(listener) {
  demoListeners.add(listener);
  return () => demoListeners.delete(listener);
}
function enableDemoMode() {
  if (demoMode) return;
  demoMode = true;
  demoListeners.forEach((fn) => fn(true));
}

export function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

const api = axios.create({
  baseURL: API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (demoMode) config.adapter = demoAdapter;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    // Sunucuya hiç ulaşılamadıysa demo verilerine geç ve isteği bir kez tekrarla.
    if (!error.response && config && !demoMode && !config.__demoRetry && !axios.isCancel(error)) {
      enableDemoMode();
      config.__demoRetry = true;
      return api.request(config);
    }

    error.userMessage = getErrorMessage(error);

    const url = config?.url || '';
    if (error.response?.status === 401 && !url.startsWith('/auth/')) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

const STATUS_MESSAGES = {
  400: 'Girdiğiniz bilgileri kontrol edip tekrar deneyin.',
  401: 'Oturumunuz geçersiz veya süresi dolmuş. Lütfen tekrar giriş yapın.',
  403: 'Bu işlem için yetkiniz yok.',
  404: 'Aradığınız kayıt bulunamadı.',
  409: 'İşlem şu anda yapılamadı; bilgiler değişmiş olabilir. Lütfen tekrar deneyin.',
};

/** API hatasından kullanıcıya gösterilecek anlaşılır Türkçe mesajı çıkarır. */
export function getErrorMessage(error, fallback = 'Bir hata oluştu. Lütfen tekrar deneyin.') {
  if (!error) return fallback;
  if (error.userMessage) return error.userMessage;
  const res = error.response;
  if (!res) {
    return error.message && !error.isAxiosError
      ? error.message
      : 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.';
  }
  const data = res.data;
  if (typeof data === 'string' && data.trim() && data.length < 300 && !data.trim().startsWith('<')) return data;
  if (data?.message) return data.message;
  if (data?.errors) {
    const list = Array.isArray(data.errors) ? data.errors : Object.values(data.errors).flat();
    const messages = list
      .map((x) => (typeof x === 'string' ? x : x?.message || x?.description || x?.errorMessage))
      .filter(Boolean);
    if (messages.length) return messages.join(' ');
  }
  if (data?.detail) return data.detail;
  if (data?.title && res.status !== 400) return data.title;
  if (STATUS_MESSAGES[res.status]) return STATUS_MESSAGES[res.status];
  if (res.status >= 500) return 'Sunucuda bir sorun oluştu. Lütfen daha sonra tekrar deneyin.';
  return fallback;
}

// ---------------------------------------------------------------------------
// Veri normalleştirme (backend alan adları farklı biçimlerde gelse de arayüz aynı çalışsın)
// ---------------------------------------------------------------------------

const STATUS_KEYS = ['Pending', 'Approved', 'Delivered', 'Cancelled'];

export function normalizeStatus(status) {
  if (typeof status === 'number') return STATUS_KEYS[status] ?? 'Pending';
  const text = String(status ?? '').toLowerCase();
  if (text === 'canceled') return 'Cancelled';
  return STATUS_KEYS.find((k) => k.toLowerCase() === text) ?? 'Pending';
}

export function normalizeListing(l) {
  if (!l) return l;
  const totalPortions = Number(l.totalPortions ?? 0);
  const reservedPortions = Number(l.reservedPortions ?? 0);
  const availablePortions = Number(l.availablePortions ?? Math.max(totalPortions - reservedPortions, 0));
  return {
    ...l,
    totalPortions,
    reservedPortions,
    availablePortions,
    isActive: l.isActive ?? true,
    restaurantId: l.restaurantId ?? l.restaurant?.id ?? null,
    restaurantName: l.restaurantName ?? l.restaurant?.name ?? '',
    restaurantAddress: l.restaurantAddress ?? l.address ?? l.restaurant?.address ?? '',
  };
}

export function normalizeReservation(r) {
  if (!r) return r;
  return {
    ...r,
    status: normalizeStatus(r.status),
    portionCount: Number(r.portionCount ?? 0),
    listingId: r.listingId ?? r.listing?.id ?? null,
    listingTitle: r.listingTitle ?? r.listing?.title ?? '',
    restaurantName: r.restaurantName ?? r.listing?.restaurantName ?? r.restaurant?.name ?? '',
    pickupDeadline: r.pickupDeadline ?? r.listing?.pickupDeadline ?? null,
    customerName: r.customerName ?? r.customer?.fullName ?? '',
    pickupCode: r.pickupCode ?? null,
  };
}

const toArray = (data) => (Array.isArray(data) ? data : data?.items ?? data?.data ?? []);

// ---------------------------------------------------------------------------
// API uç noktaları
// ---------------------------------------------------------------------------

export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
};

export const listingsApi = {
  search: (search = '') =>
    api.get('/listings', { params: { search } }).then((r) => toArray(r.data).map(normalizeListing)),
  get: (id) => api.get(`/listings/${id}`).then((r) => normalizeListing(r.data)),
  mine: () => api.get('/listings/my-restaurant').then((r) => toArray(r.data).map(normalizeListing)),
  create: (data) => api.post('/listings', data).then((r) => r.data),
  update: (id, data) => api.put(`/listings/${id}`, data).then((r) => r.data),
};

export const reservationsApi = {
  create: (listingId, portionCount) => api.post('/reservations', { listingId, portionCount }).then((r) => r.data),
  mine: () => api.get('/reservations/mine').then((r) => toArray(r.data).map(normalizeReservation)),
  restaurant: () => api.get('/reservations/restaurant').then((r) => toArray(r.data).map(normalizeReservation)),
  cancel: (id) => api.post(`/reservations/${id}/cancel`).then((r) => r.data),
  approve: (id) => api.post(`/reservations/${id}/approve`).then((r) => r.data),
  deliver: (id, pickupCode) => api.post(`/reservations/${id}/deliver`, { pickupCode }).then((r) => r.data),
};

export const adminApi = {
  restaurants: () => api.get('/admin/restaurants').then((r) => toArray(r.data)),
  approve: (id) => api.post(`/admin/restaurants/${id}/approve`).then((r) => r.data),
  suspend: (id) => api.post(`/admin/restaurants/${id}/suspend`).then((r) => r.data),
};

/** Ana sayfadaki "X porsiyon kurtarıldı" sayacı için teslim edilen toplam porsiyon. */
export const statsApi = {
  deliveredPortions: () =>
    api.get('/stats').then((r) => Number(r.data?.totalDeliveredPortions ?? r.data?.deliveredPortions ?? 0)),
};

export default api;
