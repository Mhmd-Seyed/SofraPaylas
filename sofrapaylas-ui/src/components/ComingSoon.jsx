/**
 * Henüz içerik bulunmayan alanlar için sade, anlaşılır bilgilendirme kutusu
 * (örn. "Şu anda paylaşılan yemek yok, yakında burada olacak").
 */
export default function ComingSoon({ icon = '🕒', title = 'Yakında burada olacak', message, children }) {
  return (
    <div className="card flex flex-col items-center gap-3 py-10 text-center">
      <span className="text-5xl" aria-hidden="true">
        {icon}
      </span>
      <h3 className="text-xl">{title}</h3>
      {message && <p className="max-w-xl text-gray-800">{message}</p>}
      {children && <div className="mt-2 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
