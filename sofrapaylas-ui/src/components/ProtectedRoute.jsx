import { Navigate, useLocation } from 'react-router-dom';
import { resolveReturnUrl, useAuth } from '../context/AuthContext';

/**
 * Rol matrisine göre sayfa koruması.
 * - roles: sayfaya erişebilen roller (örn. ['Customer'])
 * - guestOnly: yalnızca giriş yapmamış kullanıcılar (örn. /giris)
 */
export default function ProtectedRoute({ roles, guestOnly = false, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (guestOnly) {
    if (user) {
      const returnUrl = new URLSearchParams(location.search).get('returnUrl');
      return <Navigate to={resolveReturnUrl(returnUrl, user.role)} replace />;
    }
    return children;
  }

  if (!user) {
    const returnUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/giris?returnUrl=${returnUrl}`} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/erisim-engellendi" replace />;
  }

  return children;
}
