import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Alert, FoodSafetyNotice, Loading, PortionBar, usePageTitle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, listingsApi, reservationsApi } from '../services/api';
import { formatDateTime, formatTimeLeft, getTimeZoneLabel, isPast } from '../utils/date';

const MAX_PER_PERSON = 3;

function getClosedReason(listing, now) {
  if (!listing.isActive) return 'Bu ilan şu anda yayında değil. Restoran ilanı kapatmış olabilir.';
  if (isPast(listing.pickupDeadline, now)) return 'Bu yemeğin son teslim saati geçti. Artık rezervasyon yapılamaz.';
  if (listing.availablePortions <= 0) return 'Bu yemeğin tüm porsiyonları rezerve edildi. Diğer yemeklere göz atabilirsiniz.';
  return null;
}

export default function ListingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [count, setCount] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { type: 'success' | 'error', text }
  const [now, setNow] = useState(Date.now());
  usePageTitle(listing?.title ?? 'Yemek Detayı');

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await listingsApi.get(id);
        setListing(data);
        setLoadError('');
      } catch (e) {
        setLoadError(e.response?.status === 404 ? 'Bu yemek ilanı bulunamadı. Kaldırılmış olabilir.' : getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  // Son teslim saati sayfa açıkken geçerse form kendiliğinden kapanır
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const maxCount = listing ? Math.max(0, Math.min(MAX_PER_PERSON, listing.availablePortions)) : 0;

  useEffect(() => {
    setCount((c) => Math.min(Math.max(1, c), Math.max(1, maxCount)));
  }, [maxCount]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);
    try {
      await reservationsApi.create(listing.id, count);
      setResult({ type: 'success' });
      await load(true);
    } catch (err) {
      setResult({ type: 'error', text: getErrorMessage(err) });
      if (err.response?.status === 409 || err.response?.status === 400) load(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading text="Yemek bilgileri yükleniyor…" />;

  if (loadError || !listing) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Alert type="error" title="Yemek gösterilemiyor" live>
          {loadError || 'Bu yemek ilanı bulunamadı.'}
        </Alert>
        <Link to="/yemekler" className="btn-primary">
          Tüm Yemeklere Dön
        </Link>
      </div>
    );
  }

  const closedReason = getClosedReason(listing, now);
  const loginUrl = `/giris?returnUrl=${encodeURIComponent(location.pathname)}`;

  let reservationArea;
  if (result?.type === 'success') {
    reservationArea = (
      <Alert type="success" title="Rezervasyonunuz oluşturuldu" live>
        <p>
          Durumu şu an <strong>“Bekliyor”</strong>. Restoran onayladığında 6 haneli teslim kodunuz “Rezervasyonlarım” sayfasında
          görünecek.
        </p>
        <Link to="/rezervasyonlarim" className="btn-primary mt-3 w-full">
          Rezervasyonlarıma Git
        </Link>
      </Alert>
    );
  } else if (closedReason) {
    reservationArea = (
      <Alert type="warning" title="Rezervasyon yapılamıyor" live>
        <p>{closedReason}</p>
        <Link to="/yemekler" className="btn-secondary mt-3 w-full">
          Diğer Yemeklere Bak
        </Link>
      </Alert>
    );
  } else if (!user) {
    reservationArea = (
      <div className="space-y-3">
        <p className="text-lg">Bu yemeği ücretsiz rezerve etmek için önce giriş yapmanız gerekir.</p>
        <Link to={loginUrl} className="btn-primary w-full text-lg">
          Rezervasyon İçin Giriş Yap
        </Link>
        <p className="text-gray-700">
          Hesabınız yok mu? Aynı sayfadaki <strong>“Kayıt Ol”</strong> sekmesinden ücretsiz hesap açabilirsiniz.
        </p>
      </div>
    );
  } else if (user.role !== 'Customer') {
    reservationArea = (
      <Alert type="info">
        <p>Rezervasyon yalnızca müşteri hesaplarıyla yapılabilir. Siz bu sayfayı yalnızca görüntüleyebilirsiniz.</p>
      </Alert>
    );
  } else {
    reservationArea = (
      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset>
          <legend className="label">Kaç porsiyon istiyorsunuz?</legend>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn-secondary h-14 w-14 p-0 text-3xl"
              onClick={() => setCount((c) => Math.max(1, c - 1))}
              disabled={count <= 1 || submitting}
              aria-label="Porsiyonu azalt"
            >
              −
            </button>
            <output className="min-w-[4rem] text-center text-4xl font-extrabold tabular-nums" aria-live="polite" aria-label={`${count} porsiyon seçildi`}>
              {count}
            </output>
            <button
              type="button"
              className="btn-secondary h-14 w-14 p-0 text-3xl"
              onClick={() => setCount((c) => Math.min(maxCount, c + 1))}
              disabled={count >= maxCount || submitting}
              aria-label="Porsiyonu artır"
            >
              +
            </button>
          </div>
          <p className="hint">
            En az 1, en fazla {maxCount} porsiyon seçebilirsiniz (kişi başı en fazla {MAX_PER_PERSON} porsiyon).
          </p>
        </fieldset>

        {result?.type === 'error' && (
          <Alert type="error" title="Rezervasyon oluşturulamadı" live>
            <p>{result.text}</p>
          </Alert>
        )}

        <button type="submit" className="btn-primary w-full text-lg" disabled={submitting}>
          {submitting ? 'Rezervasyon oluşturuluyor…' : 'Rezervasyon Oluştur'}
        </button>
        <p className="text-sm text-gray-700">Rezervasyon ücretsizdir. Restoran onayladıktan sonra teslim kodunuz oluşur.</p>
      </form>
    );
  }

  return (
    <div>
      <Link to="/yemekler" className="mb-4 inline-flex items-center gap-1 rounded-lg py-2 text-lg font-bold text-green-900 underline underline-offset-4">
        ← Tüm yemeklere dön
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <article className="card space-y-6 lg:col-span-2">
          <header>
            <h1 className="text-3xl sm:text-4xl">{listing.title}</h1>
            <p className="mt-2 text-xl text-gray-800">
              <span aria-hidden="true">🏪 </span>
              {listing.restaurantName}
            </p>
          </header>

          <section aria-labelledby="icerik-baslik">
            <h2 id="icerik-baslik" className="text-xl">
              İçerik / Açıklama
            </h2>
            <p className="mt-2 whitespace-pre-line text-lg">{listing.description || '—'}</p>
          </section>

          <section aria-labelledby="alerjen-baslik" className="rounded-xl border-2 border-amber-600 bg-amber-50 p-4">
            <h2 id="alerjen-baslik" className="text-xl text-amber-950">
              <span aria-hidden="true">⚠️ </span>Alerjen bilgisi
            </h2>
            <p className="mt-1 whitespace-pre-line text-lg text-amber-950">{listing.allergenInfo || 'Belirtilmemiş'}</p>
          </section>

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-stone-100 p-4">
              <dt className="font-semibold text-gray-800">Hazırlanma saati</dt>
              <dd className="text-lg font-bold">{formatDateTime(listing.preparedAt)}</dd>
            </div>
            <div className="rounded-xl bg-stone-100 p-4">
              <dt className="font-semibold text-gray-800">Son teslim saati</dt>
              <dd className="text-lg font-bold">{formatDateTime(listing.pickupDeadline)}</dd>
              <dd className={isPast(listing.pickupDeadline, now) ? 'font-semibold text-red-800' : 'text-gray-800'}>
                {formatTimeLeft(listing.pickupDeadline, now)}
              </dd>
            </div>
            <div className="rounded-xl bg-stone-100 p-4 sm:col-span-2">
              <dt className="font-semibold text-gray-800">Restoran adresi</dt>
              <dd className="text-lg font-bold">
                {listing.restaurantName}
                <span className="block font-normal">{listing.restaurantAddress || '—'}</span>
              </dd>
            </div>
          </dl>
          <p className="text-gray-700">Saatler yerel saatinize göre gösterilir ({getTimeZoneLabel()}).</p>
        </article>

        <aside className="space-y-4" aria-labelledby="rezervasyon-baslik">
          <div className="card space-y-5 lg:sticky lg:top-4">
            <h2 id="rezervasyon-baslik" className="text-2xl">
              Rezervasyon
            </h2>
            <PortionBar available={listing.availablePortions} total={listing.totalPortions} size="lg" />
            <p className="text-gray-800">
              Toplam <strong>{listing.totalPortions}</strong> porsiyon · Kalan <strong>{listing.availablePortions}</strong> porsiyon
            </p>
            {reservationArea}
          </div>
          <FoodSafetyNotice />
        </aside>
      </div>
    </div>
  );
}
