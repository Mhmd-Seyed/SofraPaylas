import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatDeadline, formatTimeLeft, isPast } from '../utils/date';

// Sayfalarda tekrar kullanılan küçük arayüz parçaları.

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | SofraPaylaş` : 'SofraPaylaş';
  }, [title]);
}

const ALERT_STYLES = {
  info: 'border-blue-700 bg-blue-50 text-blue-950',
  warning: 'border-amber-600 bg-amber-50 text-amber-950',
  error: 'border-red-700 bg-red-50 text-red-950',
  success: 'border-green-700 bg-green-50 text-green-950',
};
const ALERT_ICONS = { info: 'ℹ️', warning: '⚠️', error: '⛔', success: '✅' };

/** Renkli, simgeli bilgi kutusu. live=true ise ekran okuyuculara anında duyurulur. */
export function Alert({ type = 'info', title, children, live = false, className = '', onClose }) {
  const liveProps = live ? { role: type === 'error' ? 'alert' : 'status', 'aria-live': type === 'error' ? 'assertive' : 'polite' } : {};
  return (
    <div className={`flex gap-3 rounded-xl border-l-8 border-2 p-4 ${ALERT_STYLES[type]} ${className}`} {...liveProps}>
      <span className="text-2xl leading-none" aria-hidden="true">
        {ALERT_ICONS[type]}
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="text-lg font-bold">{title}</p>}
        {children && <div className={title ? 'mt-1' : ''}>{children}</div>}
      </div>
      {onClose && (
        <button type="button" onClick={onClose} className="self-start rounded-lg px-2 py-1 font-bold hover:bg-black/5" aria-label="Mesajı kapat">
          ✕
        </button>
      )}
    </div>
  );
}

export function FoodSafetyNotice({ className = '' }) {
  return (
    <Alert type="warning" title="Gıda güvenliği uyarısı" className={className}>
      <p>
        <strong>Gıda güvenliğinden paylaşan restoran sorumludur.</strong> Yemeği teslim alırken alerjen bilgisini okuyun ve son
        teslim saatine dikkat edin.
      </p>
    </Alert>
  );
}

export function Loading({ text = 'Yükleniyor…' }) {
  return (
    <div role="status" className="flex items-center gap-3 py-8 text-lg text-gray-900">
      <span className="h-7 w-7 animate-spin rounded-full border-4 border-green-700 border-t-transparent" aria-hidden="true" />
      {text}
    </div>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-lg text-gray-800">{description}</p>}
      </div>
      {children}
    </div>
  );
}

/** Kalan porsiyon çubuğu: AvailablePortions = TotalPortions - ReservedPortions */
export function PortionBar({ available, total, size = 'md' }) {
  const percent = total > 0 ? Math.round((Math.max(available, 0) / total) * 100) : 0;
  const color = available <= 0 ? 'bg-gray-400' : percent <= 25 ? 'bg-red-600' : percent <= 50 ? 'bg-amber-500' : 'bg-green-600';
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="font-semibold text-gray-900">Kalan porsiyon</span>
        <span className={`font-extrabold ${size === 'lg' ? 'text-2xl' : 'text-lg'} ${available <= 0 ? 'text-red-800' : 'text-gray-900'}`}>
          {available <= 0 ? 'Tükendi' : `${available} / ${total}`}
        </span>
      </div>
      <div
        className={`w-full overflow-hidden rounded-full border border-gray-400 bg-gray-200 ${size === 'lg' ? 'h-5' : 'h-4'}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.max(available, 0)}
        aria-label={`Kalan porsiyon: toplam ${total} porsiyondan ${Math.max(available, 0)} porsiyon kaldı`}
      >
        <div className={`h-full ${color}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

const STATUS_INFO = {
  Pending: { label: 'Bekliyor', icon: '⏳', cls: 'border-amber-600 bg-amber-100 text-amber-950' },
  Approved: { label: 'Onaylandı', icon: '👍', cls: 'border-blue-700 bg-blue-100 text-blue-950' },
  Delivered: { label: 'Teslim Alındı', icon: '✅', cls: 'border-green-700 bg-green-100 text-green-950' },
  Cancelled: { label: 'İptal Edildi', icon: '✖', cls: 'border-gray-600 bg-gray-200 text-gray-900' },
};

export function StatusBadge({ status }) {
  const info = STATUS_INFO[status] ?? STATUS_INFO.Pending;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-base font-bold ${info.cls}`}>
      <span aria-hidden="true">{info.icon}</span>
      {info.label}
    </span>
  );
}

/** Yemek ilanı kartı (Ana Sayfa ve Yemekleri Keşfet) */
export function ListingCard({ listing }) {
  const soldOut = listing.availablePortions <= 0;
  const expired = isPast(listing.pickupDeadline);
  return (
    <article className="card flex h-full flex-col gap-4">
      <div>
        <h3 className="text-xl sm:text-2xl">{listing.title}</h3>
        <p className="mt-1 text-gray-800">
          <span aria-hidden="true">🏪 </span>
          <span className="sr-only">Restoran: </span>
          {listing.restaurantName}
        </p>
      </div>
      <PortionBar available={listing.availablePortions} total={listing.totalPortions} />
      <p>
        <span className="font-semibold">Son teslim saati: </span>
        <span className="font-bold">{formatDeadline(listing.pickupDeadline)}</span>
        <br />
        <span className={expired ? 'font-semibold text-red-800' : 'text-gray-700'}>{formatTimeLeft(listing.pickupDeadline)}</span>
      </p>
      <Link to={`/yemek/${listing.id}`} className={`mt-auto ${soldOut || expired ? 'btn-secondary' : 'btn-primary'}`}>
        {soldOut || expired ? 'Detayı Gör' : 'Detayı Gör ve Rezerve Et'}
        <span className="sr-only">: {listing.title}</span>
      </Link>
    </article>
  );
}
