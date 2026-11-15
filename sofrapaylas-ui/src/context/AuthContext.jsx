import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, TOKEN_KEY, UNAUTHORIZED_EVENT } from '../services/api';

// Giriş, kayıt, çıkış ve aktif kullanıcı oturum bilgisi yönetimi.

const USER_KEY = 'sofrapaylas_user';
const SESSION_HOURS = 8;
const ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const EXPIRED_MESSAGE = 'Oturumunuzun süresi doldu ve güvenliğiniz için çıkış yapıldı. Lütfen tekrar giriş yapın.';

export const ROLE_LABELS = { Customer: 'Müşteri', Restaurant: 'Restoran', Admin: 'Yönetici' };
const ROLE_HOME = { Customer: '/yemekler', Restaurant: '/restoran-paneli', Admin: '/yonetici' };
const ROLE_ONLY_PATHS = { '/rezervasyonlarim': 'Customer', '/restoran-paneli': 'Restaurant', '/yonetici': 'Admin' };

/** Rolüne göre kullanıcının varsayılan sayfası. */
export function getRoleHome(role) {
  return ROLE_HOME[role] || '/';
}

/** Girişten sonra gidilecek adres: güvenli bir ReturnUrl varsa o, yoksa rolün ana sayfası. */
export function resolveReturnUrl(returnUrl, role) {
  if (!returnUrl || !returnUrl.startsWith('/') || returnUrl.startsWith('//') || returnUrl.startsWith('/giris')) {
    return getRoleHome(role);
  }
  const requiredRole = ROLE_ONLY_PATHS[returnUrl.split(/[?#]/)[0]];
  if (requiredRole && requiredRole !== role) return getRoleHome(role);
  return returnUrl;
}

function decodeJwt(token) {
  try {
    const part = token.split('.')[1];
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function normalizeRole(role) {
  if (role === null || role === undefined) return null;
  if (Array.isArray(role)) return normalizeRole(role[0]);
  const text = String(role).toLowerCase();
  if (text.startsWith('cust')) return 'Customer';
  if (text.startsWith('rest')) return 'Restaurant';
  if (text.startsWith('admin')) return 'Admin';
  return null;
}

function buildUser(token, apiUser, expiresAt) {
  const claims = decodeJwt(token) || {};
  const u = apiUser || {};
  let exp = claims.exp ? claims.exp * 1000 : Date.parse(expiresAt);
  if (!exp || Number.isNaN(exp)) exp = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  return {
    id: u.id ?? claims.sub ?? claims.nameid ?? null,
    fullName: u.fullName ?? claims.name ?? claims.unique_name ?? '',
    email: u.email ?? claims.email ?? '',
    role: normalizeRole(u.role ?? claims.role ?? claims[ROLE_CLAIM]),
    restaurant: u.restaurant ?? null,
    exp,
  };
}

function loadSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    if (!token || !user || !user.exp || user.exp <= Date.now()) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return null;
    }
    return { token, user };
  } catch {
    return null;
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);
  const [flash, setFlash] = useState(null); // { type, text } — tüm sayfalarda gösterilen bilgi mesajı

  const persist = useCallback((token, apiUser, expiresAt) => {
    const user = buildUser(token, apiUser, expiresAt);
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      /* depolama kullanılamıyorsa oturum yalnızca bu sekmede sürer */
    }
    setSession({ token, user });
    return user;
  }, []);

  const logout = useCallback((message) => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      /* yoksay */
    }
    setSession(null);
    setFlash(typeof message === 'string' ? { type: 'warning', text: message } : null);
  }, []);

  // 8 saatlik token süresi dolduğunda otomatik çıkış
  useEffect(() => {
    if (!session?.user?.exp) return undefined;
    const remaining = session.user.exp - Date.now();
    if (remaining <= 0) {
      logout(EXPIRED_MESSAGE);
      return undefined;
    }
    const timer = setTimeout(() => logout(EXPIRED_MESSAGE), Math.min(remaining, 2147483647));
    return () => clearTimeout(timer);
  }, [session, logout]);

  // API 401 döndürdüğünde (token geçersiz/süresi dolmuş) çıkış yap
  useEffect(() => {
    const handler = () => {
      if (session) logout(EXPIRED_MESSAGE);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handler);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler);
  }, [session, logout]);

  const login = useCallback(
    async (email, password) => {
      const data = await authApi.login(email.trim(), password);
      if (!data?.token) throw new Error('Giriş yanıtı beklenen biçimde değil. Lütfen tekrar deneyin.');
      setFlash(null);
      return persist(data.token, data.user, data.expiresAt);
    },
    [persist],
  );

  const register = useCallback(
    async (form) => {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      };
      if (form.role === 'Restaurant') {
        payload.name = form.name.trim();
        payload.address = form.address.trim();
        payload.phone = form.phone.trim();
      }
      const data = await authApi.register(payload);
      if (form.role === 'Restaurant') {
        setFlash({
          type: 'success',
          text: 'Restoran kaydınız tamamlandı. Hesabınız onaysız (IsApproved = false) olarak oluşturuldu; yönetici onay verene kadar ilan açamazsınız.',
        });
      } else {
        setFlash({ type: 'success', text: 'Kaydınız tamamlandı. SofraPaylaş’a hoş geldiniz!' });
      }
      if (data?.token) {
        persist(data.token, data.user, data.expiresAt);
        return { loggedIn: true };
      }
      return { loggedIn: false };
    },
    [persist],
  );

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: !!session,
      login,
      register,
      logout,
      flash,
      setFlash,
    }),
    [session, login, register, logout, flash],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalıdır.');
  return ctx;
}
