import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ROLE_LABELS, useAuth } from '../context/AuthContext';

/** Rol bazlı menü: her kullanıcı yalnızca yetkili olduğu bağlantıları görür. */
function getLinks(role) {
  const links = [
    { to: '/', label: 'Ana Sayfa', end: true },
    { to: '/yemekler', label: 'Yemekleri Keşfet' },
  ];
  if (role === 'Customer') links.push({ to: '/rezervasyonlarim', label: 'Rezervasyonlarım' });
  if (role === 'Restaurant') links.push({ to: '/restoran-paneli', label: 'Restoran Paneli' });
  if (role === 'Admin') links.push({ to: '/yonetici', label: 'Yönetici Paneli' });
  return links;
}

const linkClass = ({ isActive }) =>
  `block rounded-xl px-4 py-3 text-lg font-bold transition-colors ${
    isActive ? 'bg-green-800 text-white' : 'text-gray-900 hover:bg-green-50 hover:text-green-900'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="border-b-4 border-green-800 bg-white">
      <nav aria-label="Ana menü" className="container-page flex flex-wrap items-center justify-between gap-3 py-3">
        <Link to="/" className="flex items-center gap-2 rounded-lg text-2xl font-extrabold text-green-900 sm:text-3xl">
          <span aria-hidden="true">🍲</span> SofraPaylaş
        </Link>

        <button
          type="button"
          className="btn-secondary lg:hidden"
          aria-expanded={open}
          aria-controls="ana-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true">{open ? '✕' : '☰'}</span>
          {open ? 'Menüyü Kapat' : 'Menü'}
        </button>

        <div
          id="ana-menu"
          className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-3 border-t border-gray-200 pt-3 lg:flex lg:w-auto lg:flex-row lg:items-center lg:border-0 lg:pt-0`}
        >
          <ul className="flex flex-col gap-1 lg:flex-row">
            {getLinks(user?.role).map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className={linkClass}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          {user ? (
            <div className="flex flex-col gap-2 lg:ml-3 lg:flex-row lg:items-center lg:border-l-2 lg:border-gray-200 lg:pl-4">
              <p className="px-1 leading-tight">
                <span className="block font-bold">{user.fullName || user.email}</span>
                <span className="text-sm text-gray-700">{ROLE_LABELS[user.role] ?? 'Kullanıcı'} hesabı</span>
              </p>
              <button type="button" className="btn-secondary" onClick={handleLogout}>
                Çıkış Yap
              </button>
            </div>
          ) : (
            <Link to="/giris" className="btn-primary lg:ml-3">
              Giriş Yap / Kayıt Ol
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
