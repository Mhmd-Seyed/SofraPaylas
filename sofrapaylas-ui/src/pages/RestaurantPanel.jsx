import { useCallback, useEffect, useRef, useState } from 'react';
import ComingSoon from '../components/ComingSoon';
import { Alert, Loading, PageHeader, PortionBar, StatusBadge, usePageTitle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, listingsApi, reservationsApi } from '../services/api';
import { formatDateTime, getTimeZoneLabel, isPast, localInputToUtcIso, toLocalInputValue } from '../utils/date';

// ----------------------------------------------------------------------------
// Yeni İlan Ekleme / İlan Düzenleme formu
// ----------------------------------------------------------------------------

function emptyForm() {
  const now = Date.now();
  return {
    title: '',
    description: '',
    allergenInfo: '',
    preparedAt: toLocalInputValue(new Date(now)),
    pickupDeadline: toLocalInputValue(new Date(now + 3 * 60 * 60 * 1000)),
    totalPortions: '',
    isActive: true,
  };
}

function fromListing(l) {
  return {
    title: l.title ?? '',
    description: l.description ?? '',
    allergenInfo: l.allergenInfo ?? '',
    preparedAt: toLocalInputValue(l.preparedAt),
    pickupDeadline: toLocalInputValue(l.pickupDeadline),
    totalPortions: String(l.totalPortions ?? ''),
    isActive: !!l.isActive,
  };
}

function ListingForm({ editing, disabled, onSaved, onCancel }) {
  const [form, setForm] = useState(() => (editing ? fromListing(editing) : emptyForm()));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const reserved = editing?.reservedPortions ?? 0;
  const minPortions = Math.max(1, reserved);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const validate = () => {
    const next = {};
    if (!form.title.trim()) next.title = 'Yemek başlığı zorunludur.';
    if (!form.description.trim()) next.description = 'Açıklama / içerik zorunludur.';
    if (!form.allergenInfo.trim()) next.allergenInfo = 'Alerjen bilgisi zorunludur. Alerjen yoksa “Bilinen alerjen yok” yazın.';
    const prepared = localInputToUtcIso(form.preparedAt);
    const deadline = localInputToUtcIso(form.pickupDeadline);
    if (!prepared) next.preparedAt = 'Hazırlanma zamanını seçin.';
    if (!deadline) next.pickupDeadline = 'Son teslim saatini seçin.';
    if (prepared && deadline && new Date(deadline) <= new Date(prepared)) {
      next.pickupDeadline = 'Son teslim saati, hazırlanma zamanından sonra olmalıdır.';
    } else if (!editing && deadline && new Date(deadline).getTime() <= Date.now()) {
      next.pickupDeadline = 'Son teslim saati geçmiş bir zaman olamaz.';
    }
    const total = Number(form.totalPortions);
    if (!Number.isInteger(total) || total < 1) next.totalPortions = 'Toplam porsiyon en az 1 olmalıdır.';
    else if (total < reserved) next.totalPortions = `Toplam porsiyon, ayrılmış porsiyon sayısından (${reserved}) az olamaz.`;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      allergenInfo: form.allergenInfo.trim(),
      preparedAt: localInputToUtcIso(form.preparedAt),
      pickupDeadline: localInputToUtcIso(form.pickupDeadline),
      totalPortions: Number(form.totalPortions),
      isActive: form.isActive,
    };
    setBusy(true);
    try {
      if (editing) {
        await listingsApi.update(editing.id, payload);
        onSaved(`“${payload.title}” ilanı güncellendi.`);
      } else {
        await listingsApi.create(payload);
        setForm(emptyForm());
        onSaved(`“${payload.title}” ilanı eklendi.${payload.isActive ? ' Müşteriler artık bu yemeği görebilir.' : ''}`);
      }
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const fieldProps = (id, key) => ({
    id,
    className: `input ${errors[key] ? 'input-invalid' : ''}`,
    value: form[key],
    onChange: set(key),
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `${id}-hata` : undefined,
  });
  const err = (id, key) =>
    errors[key] && (
      <p id={`${id}-hata`} className="field-error">
        {errors[key]}
      </p>
    );

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={disabled || busy} className="space-y-5">
        <legend className="sr-only">{editing ? 'İlanı düzenle' : 'Yeni ilan ekle'}</legend>
        <div>
          <label htmlFor="ilan-baslik" className="label">
            Yemek Başlığı
          </label>
          <input {...fieldProps('ilan-baslik', 'title')} placeholder="Örn: Etli Kuru Fasulye" />
          {err('ilan-baslik', 'title')}
        </div>
        <div>
          <label htmlFor="ilan-aciklama" className="label">
            Açıklama / İçerik
          </label>
          <textarea {...fieldProps('ilan-aciklama', 'description')} rows={3} placeholder="Yemeğin içeriği ve nasıl paketleneceği" />
          {err('ilan-aciklama', 'description')}
        </div>
        <div>
          <label htmlFor="ilan-alerjen" className="label">
            Alerjen Bilgisi
          </label>
          <input {...fieldProps('ilan-alerjen', 'allergenInfo')} placeholder="Örn: Gluten, süt ürünü içerir" />
          <p className="hint">Alerjen yoksa “Bilinen alerjen yok” yazın.</p>
          {err('ilan-alerjen', 'allergenInfo')}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="ilan-hazirlanma" className="label">
              Hazırlanma Zamanı
            </label>
            <input {...fieldProps('ilan-hazirlanma', 'preparedAt')} type="datetime-local" />
            {err('ilan-hazirlanma', 'preparedAt')}
          </div>
          <div>
            <label htmlFor="ilan-son-teslim" className="label">
              Son Teslim Saati
            </label>
            <input {...fieldProps('ilan-son-teslim', 'pickupDeadline')} type="datetime-local" />
            {err('ilan-son-teslim', 'pickupDeadline')}
          </div>
        </div>
        <p className="hint -mt-2">Saatleri yerel saatinize göre girin ({getTimeZoneLabel()}).</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="ilan-porsiyon" className="label">
              Toplam Porsiyon
            </label>
            <input {...fieldProps('ilan-porsiyon', 'totalPortions')} type="number" inputMode="numeric" min={minPortions} step={1} />
            <p className="hint">
              En az {minPortions}
              {editing && reserved > 0 ? ` (şu ana kadar ${reserved} porsiyon ayrıldı)` : ''}.
            </p>
            {err('ilan-porsiyon', 'totalPortions')}
          </div>
          <div className="flex items-start sm:pt-8">
            <label htmlFor="ilan-yayinda" className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-gray-400 bg-white p-3">
              <input id="ilan-yayinda" type="checkbox" className="mt-1 h-6 w-6 accent-green-800" checked={form.isActive} onChange={set('isActive')} />
              <span>
                <span className="block font-bold">Yayında</span>
                <span className="text-sm text-gray-800">İşaretliyse müşteriler bu ilanı görebilir.</span>
              </span>
            </label>
          </div>
        </div>

        {apiError && (
          <Alert type="error" live>
            {apiError}
          </Alert>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="submit" className="btn-primary text-lg">
            {busy ? 'Kaydediliyor…' : editing ? 'Değişiklikleri Kaydet' : 'İlanı Yayınla'}
          </button>
          {editing && (
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Vazgeç
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}

// ----------------------------------------------------------------------------
// Gelen rezervasyon satırı: Onayla / Teslim kodu doğrulama
// ----------------------------------------------------------------------------

function IncomingReservation({ reservation: r, onChanged }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputId = `teslim-kodu-${r.id}`;

  const approve = async () => {
    setBusy(true);
    setError('');
    try {
      await reservationsApi.approve(r.id);
      onChanged(`${r.customerName ? `${r.customerName} adlı müşterinin` : 'Müşterinin'} rezervasyonu onaylandı. Müşteriye 6 haneli teslim kodu oluşturuldu.`);
    } catch (e) {
      setError(getErrorMessage(e));
      setBusy(false);
    }
  };

  const deliver = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Teslim kodu 6 rakamdan oluşmalıdır.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await reservationsApi.deliver(r.id, code);
      onChanged(`Teslim kodu doğrulandı: “${r.listingTitle}” için ${r.portionCount} porsiyon teslim edildi olarak işaretlendi.`);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <li className="card">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xl font-bold">{r.listingTitle}</p>
          <p className="text-gray-800">
            {r.customerName && (
              <>
                Müşteri: <strong>{r.customerName}</strong> ·{' '}
              </>
            )}
            <strong>{r.portionCount}</strong> porsiyon
          </p>
          <p className="text-gray-800">Son teslim: {formatDateTime(r.pickupDeadline)}</p>
        </div>
        <StatusBadge status={r.status} />
      </div>

      {r.status === 'Pending' && (
        <button type="button" className="btn-primary mt-4 w-full sm:w-auto" onClick={approve} disabled={busy}>
          {busy ? 'Onaylanıyor…' : 'Onayla'}
        </button>
      )}

      {r.status === 'Approved' && (
        <form onSubmit={deliver} className="mt-4 flex flex-col gap-3 rounded-xl bg-blue-50 p-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor={inputId} className="label">
              Müşterinin söylediği 6 haneli teslim kodu
            </label>
            <input
              id={inputId}
              className="input font-mono text-2xl tracking-[0.3em]"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              placeholder="______"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={busy}
            />
          </div>
          <button type="submit" className="btn-blue" disabled={busy || code.length !== 6}>
            {busy ? 'Doğrulanıyor…' : 'Teslim Alındı'}
          </button>
        </form>
      )}

      {error && (
        <Alert type="error" className="mt-3" live>
          {error}
        </Alert>
      )}
    </li>
  );
}

// ----------------------------------------------------------------------------

const STATUS_ORDER = { Pending: 0, Approved: 1, Delivered: 2, Cancelled: 3 };

function listingState(l) {
  if (!l.isActive) return { label: 'Yayında değil', cls: 'border-gray-600 bg-gray-200 text-gray-900' };
  if (isPast(l.pickupDeadline)) return { label: 'Süresi doldu', cls: 'border-amber-600 bg-amber-100 text-amber-950' };
  return { label: 'Yayında', cls: 'border-green-700 bg-green-100 text-green-950' };
}

function StatCard({ label, value, icon }) {
  return (
    <div className="card flex items-center gap-4">
      <span className="text-4xl" aria-hidden="true">
        {icon}
      </span>
      <div>
        <p className="text-4xl font-extrabold tabular-nums text-green-900">{value}</p>
        <p className="text-lg font-semibold text-gray-900">{label}</p>
      </div>
    </div>
  );
}

export default function RestaurantPanel() {
  usePageTitle('Restoran Paneli');
  const { user } = useAuth();
  const isApproved = !!user?.restaurant?.isApproved;
  const [listings, setListings] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const formRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const [l, r] = await Promise.all([listingsApi.mine(), reservationsApi.restaurant()]);
      setListings(l);
      setReservations(r);
      setError('');
    } catch (e) {
      // Onaysız hesaplarda API erişimi kısıtlı olabilir; bu durumda boş liste gösterilir.
      if (isApproved) setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [isApproved]);

  useEffect(() => {
    load();
  }, [load]);

  const showNotice = (message) => {
    setNotice(message);
    load();
  };

  const startEdit = (listing) => {
    setEditing(listing);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };

  const activeCount = listings.filter((l) => l.isActive && !isPast(l.pickupDeadline)).length;
  const pendingCount = reservations.filter((r) => r.status === 'Pending').length;
  const deliveredPortions = reservations.filter((r) => r.status === 'Delivered').reduce((s, r) => s + r.portionCount, 0);
  const sortedReservations = [...reservations].sort(
    (a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9) || new Date(b.createdAt) - new Date(a.createdAt),
  );

  return (
    <div className="space-y-10">
      <PageHeader title="Restoran Paneli" description={user?.restaurant?.name ? `${user.restaurant.name} — ilanlarınızı ve gelen rezervasyonları buradan yönetin.` : 'İlanlarınızı ve gelen rezervasyonları buradan yönetin.'} />

      {/* Özet istatistikler */}
      <section aria-label="Özet istatistikler" className="grid gap-4 sm:grid-cols-3">
        <StatCard icon="📢" label="Aktif İlan Sayısı" value={loading ? '—' : activeCount} />
        <StatCard icon="⏳" label="Bekleyen Rezervasyon Sayısı" value={loading ? '—' : pendingCount} />
        <StatCard icon="✅" label="Teslim Edilen Porsiyon Sayısı" value={loading ? '—' : deliveredPortions} />
      </section>

      {!isApproved && (
        <Alert type="warning" title="Hesabınız onay bekliyor" live>
          <p>Hesabınız henüz yönetici tarafından onaylanmadı; onay sonrası ilan ekleyebilirsiniz.</p>
          <p className="mt-1 text-sm">Onay verildikten sonra çıkış yapıp tekrar giriş yaptığınızda ilan ekleme formu açılır.</p>
        </Alert>
      )}

      {notice && (
        <Alert type="success" live onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}
      {error && (
        <Alert type="error" live>
          {error}
        </Alert>
      )}

      {/* Yeni ilan / düzenleme */}
      <section ref={formRef} aria-labelledby="form-baslik" className="card scroll-mt-4">
        <h2 id="form-baslik" className="mb-1 text-2xl">
          {editing ? `İlanı Düzenle: ${editing.title}` : 'Yeni İlan Ekle'}
        </h2>
        <p className="mb-5 text-gray-800">
          {editing ? 'Bilgileri güncelleyip “Değişiklikleri Kaydet” düğmesine basın.' : 'Gün sonunda artan, yenilebilir durumdaki yemeğinizi paylaşın.'}
        </p>
        <ListingForm
          key={editing?.id ?? 'yeni'}
          editing={editing}
          disabled={!isApproved}
          onSaved={(msg) => {
            setEditing(null);
            showNotice(msg);
          }}
          onCancel={() => setEditing(null)}
        />
      </section>

      {/* İlanlarım */}
      <section aria-labelledby="ilanlarim-baslik">
        <h2 id="ilanlarim-baslik" className="mb-4 text-2xl">
          İlanlarım ({listings.length})
        </h2>
        {loading && <Loading text="İlanlarınız yükleniyor…" />}
        {!loading && listings.length === 0 && (
          <ComingSoon icon="📢" title="Henüz ilanınız yok" message={isApproved ? 'Yukarıdaki formu kullanarak ilk ilanınızı ekleyebilirsiniz.' : 'Hesabınız onaylandığında ilan ekleyebileceksiniz.'} />
        )}
        {!loading && listings.length > 0 && (
          <ul className="grid gap-5 lg:grid-cols-2">
            {listings.map((l) => {
              const state = listingState(l);
              return (
                <li key={l.id} className="card flex flex-col gap-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-xl">{l.title}</h3>
                      <p className="text-gray-800">Son teslim: {formatDateTime(l.pickupDeadline)}</p>
                    </div>
                    <span className={`self-start rounded-full border-2 px-3 py-1 font-bold ${state.cls}`}>{state.label}</span>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-stone-100 p-2">
                      <dt className="text-sm font-semibold text-gray-800">Toplam</dt>
                      <dd className="text-2xl font-extrabold">{l.totalPortions}</dd>
                    </div>
                    <div className="rounded-xl bg-stone-100 p-2">
                      <dt className="text-sm font-semibold text-gray-800">Ayrılmış</dt>
                      <dd className="text-2xl font-extrabold">{l.reservedPortions}</dd>
                    </div>
                    <div className="rounded-xl bg-stone-100 p-2">
                      <dt className="text-sm font-semibold text-gray-800">Kalan</dt>
                      <dd className="text-2xl font-extrabold">{l.availablePortions}</dd>
                    </div>
                  </dl>
                  <PortionBar available={l.availablePortions} total={l.totalPortions} />
                  <button type="button" className="btn-secondary mt-auto" onClick={() => startEdit(l)} disabled={!isApproved}>
                    Düzenle <span className="sr-only">: {l.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Gelen rezervasyonlar */}
      <section aria-labelledby="gelen-baslik">
        <h2 id="gelen-baslik" className="mb-1 text-2xl">
          Gelen Rezervasyonlar ({reservations.length})
        </h2>
        <p className="mb-4 text-gray-800">
          Bekleyen talepleri onaylayın. Müşteri geldiğinde söylediği 6 haneli kodu girerek teslimi tamamlayın.
        </p>
        {loading && <Loading text="Rezervasyonlar yükleniyor…" />}
        {!loading && reservations.length === 0 && (
          <ComingSoon icon="🧾" title="Henüz rezervasyon yok" message="Müşteriler ilanlarınızı rezerve ettiğinde talepler burada görünecek." />
        )}
        {!loading && reservations.length > 0 && (
          <ul className="grid gap-4 lg:grid-cols-2">
            {sortedReservations.map((r) => (
              <IncomingReservation key={`${r.id}-${r.status}`} reservation={r} onChanged={showNotice} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
