import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ComingSoon from '../components/ComingSoon';
import { Alert, Loading, PageHeader, StatusBadge, usePageTitle } from '../components/ui';
import { getErrorMessage, reservationsApi } from '../services/api';
import { formatDateTime, formatTimeLeft, getTimeZoneLabel, isPast } from '../utils/date';

const isActive = (r) => r.status === 'Pending' || r.status === 'Approved';

function PickupCode({ code }) {
  const text = String(code);
  return (
    <div className="mt-4 rounded-2xl border-4 border-blue-800 bg-blue-50 p-4 text-center">
      <p className="text-lg font-bold text-blue-950">Teslim Kodunuz</p>
      <p
        className="my-2 font-mono text-4xl font-extrabold tabular-nums tracking-[0.15em] text-blue-950 min-[420px]:text-5xl sm:text-7xl"
        aria-label={`Teslim kodu: ${text.split('').join(' ')}`}
      >
        {text.length === 6 ? `${text.slice(0, 3)} ${text.slice(3)}` : text}
      </p>
      <p className="text-blue-950">Restorana gittiğinizde bu 6 haneli kodu görevliye söyleyin veya ekranı gösterin.</p>
    </div>
  );
}

function ReservationCard({ reservation: r, onCancelled }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const cancel = async () => {
    setBusy(true);
    setError('');
    try {
      await reservationsApi.cancel(r.id);
      onCancelled(r);
    } catch (e) {
      setError(getErrorMessage(e));
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <article className={`card ${r.status === 'Approved' ? 'border-2 border-blue-700' : ''}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-2xl">
            {r.listingId ? (
              <Link to={`/yemek/${r.listingId}`} className="underline-offset-4 hover:underline">
                {r.listingTitle}
              </Link>
            ) : (
              r.listingTitle
            )}
          </h3>
          <p className="mt-1 text-lg text-gray-800">
            <span aria-hidden="true">🏪 </span>
            {r.restaurantName}
          </p>
        </div>
        <StatusBadge status={r.status} />
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-stone-100 p-3">
          <dt className="font-semibold text-gray-800">Rezerve edilen porsiyon</dt>
          <dd className="text-2xl font-extrabold">{r.portionCount} porsiyon</dd>
        </div>
        <div className="rounded-xl bg-stone-100 p-3">
          <dt className="font-semibold text-gray-800">Son teslim saati</dt>
          <dd className="text-lg font-bold">{formatDateTime(r.pickupDeadline)}</dd>
          {isActive(r) && (
            <dd className={isPast(r.pickupDeadline) ? 'font-semibold text-red-800' : 'text-gray-800'}>{formatTimeLeft(r.pickupDeadline)}</dd>
          )}
        </div>
      </dl>

      {r.status === 'Pending' && <p className="mt-4 text-lg">⏳ Restoranın onayı bekleniyor. Onaylanınca teslim kodunuz burada görünecek.</p>}
      {r.status === 'Approved' && r.pickupCode && <PickupCode code={r.pickupCode} />}

      {error && (
        <Alert type="error" className="mt-4" live>
          {error}
        </Alert>
      )}

      {isActive(r) && (
        <div className="mt-4">
          {!confirming ? (
            <button type="button" className="btn-danger w-full sm:w-auto" onClick={() => setConfirming(true)}>
              İptal Et
            </button>
          ) : (
            <div className="rounded-xl border-2 border-red-700 bg-red-50 p-4" role="group" aria-label="İptal onayı">
              <p className="font-bold text-red-950">Bu rezervasyonu iptal etmek istediğinize emin misiniz?</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button type="button" className="btn-danger-solid" onClick={cancel} disabled={busy}>
                  {busy ? 'İptal ediliyor…' : 'Evet, İptal Et'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setConfirming(false)} disabled={busy}>
                  Vazgeç
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export default function MyReservations() {
  usePageTitle('Rezervasyonlarım');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await reservationsApi.mine());
      setError('');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancelled = (r) => {
    setNotice(
      `“${r.listingTitle}” rezervasyonunuz iptal edildi. Ayırdığınız ${r.portionCount} porsiyon ilana geri döndü; artık başka kişiler rezerve edebilir.`,
    );
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const active = items.filter(isActive);
  const past = items.filter((r) => !isActive(r));

  return (
    <div>
      <PageHeader title="Rezervasyonlarım" description="Aktif ve geçmiş tüm rezervasyonlarınız. Onaylanan rezervasyonlarda teslim kodunuz büyük olarak gösterilir." />

      {notice && (
        <Alert type="success" title="İptal tamamlandı" className="mb-6" live onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}

      {loading && <Loading text="Rezervasyonlarınız yükleniyor…" />}
      {!loading && error && (
        <Alert type="error" live>
          {error}
        </Alert>
      )}

      {!loading && !error && items.length === 0 && (
        <ComingSoon icon="🧾" title="Henüz rezervasyonunuz yok" message="Bir yemek seçip rezerve ettiğinizde burada göreceksiniz.">
          <Link to="/yemekler" className="btn-primary">
            Yemekleri Keşfet
          </Link>
        </ComingSoon>
      )}

      {!loading && items.length > 0 && (
        <div className="space-y-10">
          <section aria-labelledby="aktif-baslik">
            <h2 id="aktif-baslik" className="mb-4 text-2xl">
              Aktif rezervasyonlar ({active.length})
            </h2>
            {active.length === 0 ? (
              <p className="text-lg text-gray-800">Şu anda aktif rezervasyonunuz yok.</p>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {active.map((r) => (
                  <ReservationCard key={r.id} reservation={r} onCancelled={handleCancelled} />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="gecmis-baslik">
            <h2 id="gecmis-baslik" className="mb-4 text-2xl">
              Geçmiş rezervasyonlar ({past.length})
            </h2>
            {past.length === 0 ? (
              <p className="text-lg text-gray-800">Geçmiş rezervasyonunuz yok.</p>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {past.map((r) => (
                  <ReservationCard key={r.id} reservation={r} onCancelled={handleCancelled} />
                ))}
              </div>
            )}
          </section>
          <p className="text-gray-700">Saatler yerel saatinize göre gösterilir ({getTimeZoneLabel()}).</p>
        </div>
      )}
    </div>
  );
}
