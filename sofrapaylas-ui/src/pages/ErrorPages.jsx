import { Link } from 'react-router-dom';
import { usePageTitle } from '../components/ui';
import { getRoleHome, useAuth } from '../context/AuthContext';

function ErrorLayout({ code, icon, title, message, children }) {
  usePageTitle(title);
  return (
    <div className="mx-auto max-w-2xl py-8 text-center">
      <p className="text-6xl" aria-hidden="true">
        {icon}
      </p>
      <p className="mt-4 text-5xl font-extrabold text-green-900">{code}</p>
      <h1 className="mt-2 text-3xl sm:text-4xl">{title}</h1>
      <p className="mt-4 text-xl text-gray-800">{message}</p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">{children}</div>
    </div>
  );
}

/** 403 — /erisim-engellendi */
export function ForbiddenPage() {
  const { user } = useAuth();
  return (
    <ErrorLayout
      code="403"
      icon="🔒"
      title="Erişim engellendi"
      message={
        user
          ? 'Bu sayfayı görüntüleme yetkiniz yok. Hesabınızın türüne uygun sayfalara menüden ulaşabilirsiniz.'
          : 'Bu sayfayı görmek için uygun bir hesapla giriş yapmanız gerekir.'
      }
    >
      <Link to="/" className="btn-primary">
        Ana Sayfaya Dön
      </Link>
      {user ? (
        getRoleHome(user.role) !== '/' && (
          <Link to={getRoleHome(user.role)} className="btn-secondary">
            Bana Uygun Sayfaya Git
          </Link>
        )
      ) : (
        <Link to="/giris" className="btn-secondary">
          Giriş Yap
        </Link>
      )}
    </ErrorLayout>
  );
}

/** 404 — bulunamayan tüm adresler */
export function NotFoundPage() {
  return (
    <ErrorLayout code="404" icon="🧭" title="Sayfa bulunamadı" message="Aradığınız sayfa mevcut değil ya da taşınmış olabilir.">
      <Link to="/" className="btn-primary">
        Ana Sayfaya Dön
      </Link>
      <Link to="/yemekler" className="btn-secondary">
        Yemekleri Keşfet
      </Link>
    </ErrorLayout>
  );
}
