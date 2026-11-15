// Sunucudan UTC (Z formatında) gelen tarih/saatleri kullanıcının yerel saatine çeviren yardımcılar.

const LOCALE = 'tr-TR';

/** Sunucu tarihini Date nesnesine çevirir. Saat dilimi bilgisi yoksa UTC kabul edilir. */
export function parseServerDate(value) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') return new Date(value);
  let text = String(value).trim();
  if (/T\d{2}:\d{2}/.test(text) && !/(Z|[+-]\d{2}:?\d{2})$/i.test(text)) text += 'Z';
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Örn: "15 Kasım 2026 21:30" */
export function formatDateTime(value) {
  const d = parseServerDate(value);
  if (!d) return '—';
  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/** Örn: "15 Kasım 2026" */
export function formatDate(value) {
  const d = parseServerDate(value);
  if (!d) return '—';
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

/** Örn: "21:30" */
export function formatTime(value) {
  const d = parseServerDate(value);
  if (!d) return '—';
  return new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' }).format(d);
}

/** "Bugün 21:30", "Yarın 09:00", "Dün 18:00" ya da tam tarih */
export function formatDeadline(value) {
  const d = parseServerDate(value);
  if (!d) return '—';
  const today = new Date();
  const shift = (days) => {
    const x = new Date(today);
    x.setDate(today.getDate() + days);
    return x.toDateString();
  };
  const key = d.toDateString();
  if (key === today.toDateString()) return `Bugün ${formatTime(d)}`;
  if (key === shift(1)) return `Yarın ${formatTime(d)}`;
  if (key === shift(-1)) return `Dün ${formatTime(d)}`;
  return formatDateTime(d);
}

/** Verilen zaman geçti mi? */
export function isPast(value, now = Date.now()) {
  const d = parseServerDate(value);
  return !!d && d.getTime() <= now;
}

/** Örn: "2 saat 15 dakika kaldı" */
export function formatTimeLeft(value, now = Date.now()) {
  const d = parseServerDate(value);
  if (!d) return '';
  const diff = d.getTime() - now;
  if (diff <= 0) return 'Süresi doldu';
  const totalMinutes = Math.floor(diff / 60000);
  if (totalMinutes < 1) return 'Son dakika';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) return `${Math.floor(hours / 24)} gün kaldı`;
  if (hours > 0) return minutes ? `${hours} saat ${minutes} dakika kaldı` : `${hours} saat kaldı`;
  return `${minutes} dakika kaldı`;
}

/** Kullanıcının saat dilimi, örn: "UTC+3" */
export function getTimeZoneLabel() {
  const offset = -new Date().getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const h = Math.floor(Math.abs(offset) / 60);
  const m = Math.abs(offset) % 60;
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
}

/** UTC tarihi <input type="datetime-local"> için yerel değere çevirir: "2026-11-15T21:30" */
export function toLocalInputValue(value) {
  const d = parseServerDate(value);
  if (!d) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Yerel datetime-local değerini sunucuya gönderilecek UTC ISO (Z) metnine çevirir. */
export function localInputToUtcIso(localValue) {
  if (!localValue) return null;
  const d = new Date(localValue);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
