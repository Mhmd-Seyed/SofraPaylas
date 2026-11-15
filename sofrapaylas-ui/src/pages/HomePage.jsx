import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ComingSoon from '../components/ComingSoon';
import { Alert, ListingCard, Loading, usePageTitle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, listingsApi, statsApi } from '../services/api';

const STEPS = [
  {
    icon: '🏪',
    title: 'Restoran artan yemeği ilan eder',
    text: 'Gün sonunda satılmayan ama yenilebilir durumdaki yemeğini, kaç porsiyon olduğunu ve son teslim saatini yazarak paylaşır.',
  },
  {
    icon: '🙋',
    title: 'Siz giriş yapıp porsiyon rezerve edersiniz',
    text: 'Müşteri hesabınızla giriş yapar, ilandan en fazla 3 porsiyon ayırırsınız. Hiçbir ücret ödemezsiniz.',
  },
  {
    icon: '👍',
    title: 'Restoran rezervasyonu onaylar',
    text: 'Restoran talebinizi onaylar. Onaydan sonra “Rezervasyonlarım” sayfanızda 6 haneli teslim kodunuz görünür.',
  },
  {
    icon: '🔢',
    title: '6 haneli kodla restoranda teslim alırsınız',
    text: 'Son teslim saatinden önce restorana gider, 6 haneli teslim kodunuzu söyler ve yemeğinizi alırsınız.',
  },
];

export default function HomePage() {
  usePageTitle('Ana Sayfa');
  const { user } = useAuth();
  const [rescued, setRescued] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    statsApi
      .deliveredPortions()
      .then((n) => active && setRescued(n))
      .catch(() => active && setRescued(null));
    listingsApi
      .search('')
      .then((list) => {
        if (!active) return;
        const available = list.filter((l) => l.availablePortions > 0);
        setFeatured((available.length ? available : list).slice(0, 3));
      })
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-14">
      {/* Tanıtım */}
      <section aria-labelledby="tanitim-baslik" className="grid items-center gap-8 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <h1 id="tanitim-baslik" className="text-4xl leading-tight sm:text-5xl">
            Artan yemekler çöpe değil, <span className="text-green-800">sofraya</span>.
          </h1>
          <p className="mt-4 text-xl text-gray-800">
            SofraPaylaş, restoranlarda gün sonunda satılmayan ama hâlâ yenilebilir durumdaki yemeklerin çöpe gitmeden, porsiyon
            bazlı rezervasyonla <strong>ücretsiz</strong> paylaşılmasını sağlar.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link to="/yemekler" className="btn-primary text-lg">
              Yemekleri Keşfet
            </Link>
            {!user && (
              <Link to="/giris" className="btn-secondary text-lg">
                Giriş Yap / Kayıt Ol
              </Link>
            )}
          </div>
        </div>

        {/* Kurtarılan porsiyon sayacı */}
        <div className="lg:col-span-2">
          <div className="rounded-3xl border-4 border-green-800 bg-green-50 p-6 text-center shadow-sm sm:p-8" aria-live="polite">
            <p className="text-lg font-bold text-green-950">Şu ana kadar</p>
            <p className="my-2 text-6xl font-extrabold tabular-nums text-green-900 sm:text-7xl">
              {rescued === null ? '—' : rescued.toLocaleString('tr-TR')}
            </p>
            <p className="text-2xl font-bold text-green-950">porsiyon kurtarıldı</p>
            <p className="mt-3 text-gray-800">Sistem üzerinden teslim edilen porsiyonların toplamı</p>
          </div>
        </div>
      </section>

      {/* Nasıl çalışır */}
      <section aria-labelledby="nasil-baslik">
        <h2 id="nasil-baslik" className="text-3xl">
          Nasıl çalışır?
        </h2>
        <p className="mt-2 text-lg text-gray-800">Dört kolay adımda yemek israfını birlikte azaltıyoruz.</p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="card flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-800 text-2xl font-extrabold text-white">
                  {i + 1}
                </span>
                <span className="text-3xl" aria-hidden="true">
                  {step.icon}
                </span>
              </div>
              <h3 className="text-xl">{step.title}</h3>
              <p className="text-gray-800">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Öne çıkan ilanlar */}
      <section aria-labelledby="one-cikan-baslik">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="one-cikan-baslik" className="text-3xl">
              Öne çıkan yemekler
            </h2>
            <p className="mt-2 text-lg text-gray-800">Şu anda rezerve edebileceğiniz yemeklerden bazıları.</p>
          </div>
          <Link to="/yemekler" className="btn-secondary">
            Tüm Yemekleri Gör →
          </Link>
        </div>
        <div className="mt-6">
          {loading && <Loading text="Yemekler yükleniyor…" />}
          {!loading && error && <Alert type="error">{error}</Alert>}
          {!loading && !error && featured.length === 0 && (
            <ComingSoon
              icon="🍽️"
              title="Şu anda paylaşılan yemek yok"
              message="Restoranlar yeni yemek paylaştığında burada göreceksiniz. Daha sonra tekrar bakın."
            />
          )}
          {!loading && featured.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Sürdürülebilir Kalkınma Amaçları */}
      <section aria-labelledby="ska-baslik" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-300 sm:p-8">
        <h2 id="ska-baslik" className="text-3xl">
          Neden önemli?
        </h2>
        <p className="mt-2 text-lg text-gray-800">
          SofraPaylaş’ın amacı gıda israfını azaltmak ve yenilebilir yemeğin ihtiyacı olan sofralara ulaşmasına katkı sunmaktır.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border-2 border-amber-700 bg-amber-50 p-5">
            <p className="text-sm font-bold uppercase tracking-wide text-amber-900">SKA 12 · Hedef 12.3</p>
            <h3 className="mt-1 text-xl">Sorumlu Üretim ve Tüketim</h3>
            <p className="mt-2 text-gray-900">
              2030’a kadar perakende ve tüketici düzeyinde kişi başına düşen küresel gıda israfını yarıya indirmeyi ve gıda
              kayıplarını azaltmayı hedefler. Restoranlarda artan yemeği paylaşmak bu hedefe doğrudan katkıdır.
            </p>
          </div>
          <div className="rounded-2xl border-2 border-green-800 bg-green-50 p-5">
            <p className="text-sm font-bold uppercase tracking-wide text-green-900">SKA 2</p>
            <h3 className="mt-1 text-xl">Açlığa Son</h3>
            <p className="mt-2 text-gray-900">
              Herkesin güvenli ve besleyici gıdaya erişebilmesini amaçlar. Çöpe gidecek yemeğin ücretsiz paylaşılması, gıdaya
              erişimi kolaylaştırır.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
