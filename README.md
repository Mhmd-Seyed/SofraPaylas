# SofraPaylaş 

Restoranlarda gün sonunda satılmayan yenilebilir yemeklerin çöpe gitmesini önlemek ve ihtiyaç sahiplerine porsiyon bazlı çevrimiçi rezervasyonla ücretsiz ulaşmasını sağlamak amacıyla geliştirilen web platformudur[cite: 2]. UNEP ve FAO raporlarında vurgulanan gıda israfı sorununa (SKA 12.3 ve SKA 2) çözüm sunmayı hedefler[cite: 1, 2].

## 🚀 Teknolojiler
* **Backend:** ASP.NET Core Web API, Entity Framework Core[cite: 2]
* **Frontend:** React, Tailwind CSS[cite: 1, 2]
* **Database:** MSSQL[cite: 2]

## 👥 Ekip ve Görevler
* **Hiba Jazba (233301088):** MSSQL Veritabanı ve Mimari[cite: 1, 2]
* **Muhammed Seyed Hemedi (233301097):** ASP.NET Core API ve Kimlik Doğrulama[cite: 1, 2]
* **Tesnim Suteyf (233301126):** React Ön Yüz Geliştirme[cite: 1, 2]

## 🔑 Temel Özellikler
* Müşteri, Restoran ve Yönetici olmak üzere 3 temel rol ile Identity/JWT tabanlı yetkilendirme[cite: 1, 2].
* Restoranların sadece kendi ilanlarını yönetebildiği sahiplik kontrolü (Ownership Check)[cite: 1, 2].
* Aynı anda yapılan işlemlerde aşırı rezervasyonu önlemek için EF Core iyimser eşzamanlılık (Optimistic Concurrency) kontrolü[cite: 2].
* Güvenli teslimat için 6 haneli tekil teslim kodu üretimi ve süre kontrolü[cite: 1, 2].
