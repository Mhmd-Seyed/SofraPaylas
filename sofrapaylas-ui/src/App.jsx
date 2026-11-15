import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { Alert } from './components/ui';
import { useAuth } from './context/AuthContext';
import { isDemoMode, onDemoModeChange } from './services/api';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import ListingDetailPage from './pages/ListingDetailPage';
import LoginPage from './pages/LoginPage';
import MyReservations from './pages/MyReservations';
import RestaurantPanel from './pages/RestaurantPanel';
import AdminPanel from './pages/AdminPanel';
import { ForbiddenPage, NotFoundPage } from './pages/ErrorPages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function DemoBanner() {
  const [demo, setDemo] = useState(isDemoMode());
  useEffect(() => {
    const unsubscribe = onDemoModeChange(setDemo);
    return () => {
      unsubscribe();
    };
  }, []);
  if (!demo) return null;
  return (
    <div className="border-b border-blue-300 bg-blue-50 text-blue-950">
      <p className="container-page py-2 text-center text-sm sm:text-base">
        <strong>Demo modu:</strong> Sunucu bağlı olmadığı için kurgusal örnek veriler gösteriliyor. Sayfa yenilenince veriler
        sıfırlanır.
      </p>
    </div>
  );
}

function FlashMessage() {
  const { flash, setFlash } = useAuth();
  if (!flash) return null;
  return (
    <div className="container-page pt-6">
      <Alert type={flash.type} live onClose={() => setFlash(null)}>
        <p className="font-semibold">{flash.text}</p>
      </Alert>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-12 border-t-4 border-green-800 bg-white">
      <div className="container-page grid gap-4 py-8 md:grid-cols-2">
        <div>
          <p className="text-xl font-extrabold text-green-900">
            <span aria-hidden="true">🍲</span> SofraPaylaş
          </p>
          <p className="mt-2 text-gray-800">
            Restoranlarda gün sonunda satılmayan ama yenilebilir durumdaki yemeklerin çöpe gitmeden, porsiyon bazlı rezervasyonla
            ücretsiz paylaşılması için bir platform.
          </p>
        </div>
        <div className="space-y-3">
          <p className="rounded-xl border-2 border-amber-600 bg-amber-50 p-3 font-bold text-amber-950">
            <span aria-hidden="true">⚠️ </span>Gıda güvenliğinden paylaşan restoran sorumludur.
          </p>
          <p className="text-gray-800">
            <strong>Bilgilendirme:</strong> Bu site bir eğitim / prototip projesidir. Gerçek bir restoranla çalışılmamaktadır ve
            gerçek yemek dağıtımı yapılmamaktadır. Sitedeki restoran ve yemek bilgileri kurgusaldır.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:font-bold"
      >
        İçeriğe geç
      </a>

      <div className="border-b border-amber-400 bg-amber-100 text-amber-950">
        <p className="container-page py-2 text-center text-sm sm:text-base">
          <strong>Bilgilendirme:</strong> Bu bir eğitim / prototip projesidir. Gerçek bir restoranla çalışılmamaktadır ve gerçek
          yemek dağıtımı yapılmamaktadır.
        </p>
      </div>

      <Navbar />
      <DemoBanner />
      <FlashMessage />

      <main id="icerik" className="container-page flex-1 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/yemekler" element={<ExplorePage />} />
          <Route path="/yemek/:id" element={<ListingDetailPage />} />
          <Route
            path="/giris"
            element={
              <ProtectedRoute guestOnly>
                <LoginPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rezervasyonlarim"
            element={
              <ProtectedRoute roles={['Customer']}>
                <MyReservations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/restoran-paneli"
            element={
              <ProtectedRoute roles={['Restaurant']}>
                <RestaurantPanel />
              </ProtectedRoute>
            }
          />
          <Route
            path="/yonetici"
            element={
              <ProtectedRoute roles={['Admin']}>
                <AdminPanel />
              </ProtectedRoute>
            }
          />
          <Route path="/erisim-engellendi" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}
