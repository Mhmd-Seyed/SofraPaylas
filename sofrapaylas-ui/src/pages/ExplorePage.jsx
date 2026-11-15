import { useEffect, useMemo, useRef, useState } from 'react';
import ComingSoon from '../components/ComingSoon';
import { Alert, FoodSafetyNotice, ListingCard, Loading, PageHeader, usePageTitle } from '../components/ui';
import { getErrorMessage, listingsApi } from '../services/api';
import { getTimeZoneLabel } from '../utils/date';

const restaurantKey = (l) => String(l.restaurantId ?? l.restaurantName);

export default function ExplorePage() {
  usePageTitle('Yemekleri Keşfet');
  const [search, setSearch] = useState('');
  const [restaurant, setRestaurant] = useState('');
  const [listings, setListings] = useState([]);
  const [knownRestaurants, setKnownRestaurants] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  // GET /api/listings?search= — yazmayı bitirince (kısa gecikmeyle) arar
  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await listingsApi.search(search.trim());
        if (id !== requestId.current) return;
        setListings(data);
        setError('');
        setKnownRestaurants((prev) => {
          const next = { ...prev };
          data.forEach((l) => {
            next[restaurantKey(l)] = l.restaurantName;
          });
          return next;
        });
      } catch (e) {
        if (id === requestId.current) setError(getErrorMessage(e));
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, search ? 350 : 0);
    return () => clearTimeout(timer);
  }, [search]);

  const restaurantOptions = useMemo(
    () => Object.entries(knownRestaurants).sort((a, b) => a[1].localeCompare(b[1], 'tr')),
    [knownRestaurants],
  );

  const visible = useMemo(
    () => (restaurant ? listings.filter((l) => restaurantKey(l) === restaurant) : listings),
    [listings, restaurant],
  );

  const hasFilter = search.trim() || restaurant;

  return (
    <div>
      <PageHeader
        title="Yemekleri Keşfet"
        description="Restoranların bugün paylaştığı artan yemekler. Bir yemeği seçip detayına girerek ücretsiz rezervasyon yapabilirsiniz."
      />

      {/* Arama ve filtre */}
      <form role="search" className="card mb-6 grid gap-4 md:grid-cols-[2fr_1fr_auto] md:items-end" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor="arama" className="label">
            Yemek adına göre ara
          </label>
          <input
            id="arama"
            type="search"
            className="input"
            placeholder="Örn: çorba, pilav, köfte"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div>
          <label htmlFor="restoran-filtre" className="label">
            Restorana göre filtrele
          </label>
          <select id="restoran-filtre" className="input" value={restaurant} onChange={(e) => setRestaurant(e.target.value)}>
            <option value="">Tüm restoranlar</option>
            {restaurantOptions.map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn-secondary"
          disabled={!hasFilter}
          onClick={() => {
            setSearch('');
            setRestaurant('');
          }}
        >
          Temizle
        </button>
      </form>

      <FoodSafetyNotice className="mb-6" />

      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-lg font-bold" aria-live="polite">
          {loading ? 'Aranıyor…' : `${visible.length} yemek bulundu`}
        </p>
        <p className="text-gray-700">Saatler yerel saatinize göre gösterilir ({getTimeZoneLabel()}).</p>
      </div>

      {loading && listings.length === 0 && <Loading text="Yemekler yükleniyor…" />}
      {error && !loading && (
        <Alert type="error" live>
          {error}
        </Alert>
      )}

      {!error && !loading && visible.length === 0 && (
        <ComingSoon
          icon="🔍"
          title={hasFilter ? 'Aramanıza uygun yemek bulunamadı' : 'Şu anda paylaşılan yemek yok'}
          message={
            hasFilter
              ? 'Farklı bir kelimeyle aramayı ya da “Tüm restoranlar” seçeneğini deneyin.'
              : 'Restoranlar yeni yemek paylaştığında burada görünecek. Daha sonra tekrar bakın.'
          }
        />
      )}

      {visible.length > 0 && (
        <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
          {visible.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
