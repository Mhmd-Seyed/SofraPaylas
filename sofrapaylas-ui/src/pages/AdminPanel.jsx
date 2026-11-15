import { useCallback, useEffect, useState } from 'react';
import ComingSoon from '../components/ComingSoon';
import { Alert, Loading, PageHeader, usePageTitle } from '../components/ui';
import { adminApi, getErrorMessage } from '../services/api';
import { formatDateTime } from '../utils/date';

function ApprovalBadge({ approved }) {
  return approved ? (
    <span className="inline-flex items-center gap-1 rounded-full border-2 border-green-700 bg-green-100 px-3 py-1 font-bold text-green-950">
      <span aria-hidden="true">✅</span> Onaylı
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border-2 border-amber-600 bg-amber-100 px-3 py-1 font-bold text-amber-950">
      <span aria-hidden="true">⏳</span> Onaysız
    </span>
  );
}

function Actions({ restaurant: r, busy, onAction }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <button type="button" className="btn-primary px-4" disabled={busy || r.isApproved} onClick={() => onAction(r, 'approve')}>
        Onayla <span className="sr-only">: {r.name}</span>
      </button>
      <button type="button" className="btn-danger px-4" disabled={busy || !r.isApproved} onClick={() => onAction(r, 'suspend')}>
        Askıya Al <span className="sr-only">: {r.name}</span>
      </button>
    </div>
  );
}

export default function AdminPanel() {
  usePageTitle('Yönetici Paneli');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null); // { type, text }
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setRows(await adminApi.restaurants());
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

  const handleAction = async (r, action) => {
    if (action === 'suspend' && !window.confirm(`“${r.name}” askıya alınsın mı? Restoran yeniden onaylanana kadar ilan açamaz.`)) return;
    setBusyId(r.id);
    setNotice(null);
    try {
      if (action === 'approve') await adminApi.approve(r.id);
      else await adminApi.suspend(r.id);
      setNotice({
        type: 'success',
        text: action === 'approve' ? `“${r.name}” onaylandı. Restoran artık ilan ekleyebilir.` : `“${r.name}” askıya alındı.`,
      });
      await load();
    } catch (e) {
      setNotice({ type: 'error', text: getErrorMessage(e) });
    } finally {
      setBusyId(null);
    }
  };

  const pending = rows.filter((r) => !r.isApproved).length;

  return (
    <div>
      <PageHeader title="Yönetici Paneli" description="Tüm restoran hesaplarını görüntüleyin; yeni restoranları onaylayın veya gerektiğinde askıya alın." />

      {notice && (
        <Alert type={notice.type} className="mb-6" live onClose={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}

      {loading && <Loading text="Restoranlar yükleniyor…" />}
      {!loading && error && (
        <Alert type="error" live>
          {error}
        </Alert>
      )}
      {!loading && !error && rows.length === 0 && <ComingSoon icon="🏪" title="Henüz kayıtlı restoran yok" message="Restoranlar kayıt olduğunda burada listelenecek." />}

      {!loading && rows.length > 0 && (
        <>
          <p className="mb-4 text-lg">
            Toplam <strong>{rows.length}</strong> restoran · Onay bekleyen / onaysız: <strong>{pending}</strong>
          </p>

          {/* Geniş ekranlar: tablo */}
          <div className="hidden overflow-x-auto rounded-2xl border border-gray-300 bg-white shadow-sm lg:block">
            <table className="w-full text-left">
              <caption className="sr-only">Restoran hesapları</caption>
              <thead className="bg-stone-100 text-base">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Restoran Adı</th>
                  <th scope="col" className="px-4 py-3 font-bold">Adres</th>
                  <th scope="col" className="px-4 py-3 font-bold">Telefon</th>
                  <th scope="col" className="px-4 py-3 font-bold">Onay Durumu</th>
                  <th scope="col" className="px-4 py-3 font-bold">Oluşturulma Tarihi</th>
                  <th scope="col" className="px-4 py-3 font-bold">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-gray-200 align-top">
                    <th scope="row" className="px-4 py-4 font-bold">{r.name}</th>
                    <td className="max-w-xs px-4 py-4">{r.address}</td>
                    <td className="whitespace-nowrap px-4 py-4">{r.phone}</td>
                    <td className="px-4 py-4"><ApprovalBadge approved={r.isApproved} /></td>
                    <td className="px-4 py-4">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-4"><Actions restaurant={r} busy={busyId === r.id} onAction={handleAction} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Küçük ekranlar: kartlar */}
          <ul className="grid gap-4 lg:hidden">
            {rows.map((r) => (
              <li key={r.id} className="card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-xl">{r.name}</h2>
                  <ApprovalBadge approved={r.isApproved} />
                </div>
                <dl className="space-y-2">
                  <div><dt className="font-semibold text-gray-800">Adres</dt><dd>{r.address}</dd></div>
                  <div><dt className="font-semibold text-gray-800">Telefon</dt><dd>{r.phone}</dd></div>
                  <div><dt className="font-semibold text-gray-800">Oluşturulma Tarihi</dt><dd>{formatDateTime(r.createdAt)}</dd></div>
                </dl>
                <Actions restaurant={r} busy={busyId === r.id} onAction={handleAction} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
