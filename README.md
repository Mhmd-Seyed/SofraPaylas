# SofraPaylaş 

Restoranlarda gün sonunda satılmayan yenilebilir yemeklerin çöpe gitmesini önlemek ve ihtiyaç sahiplerine porsiyon bazlı çevrimiçi rezervasyonla ücretsiz ulaşmasını sağlamak amacıyla geliştirilen web platformudur. UNEP ve FAO raporlarında vurgulanan gıda israfı sorununa (SKA 12.3 ve SKA 2) çözüm sunmayı hedefler.

## 🚀 Teknolojiler
* **Backend:** ASP.NET Core Web API, Entity Framework Core
* **Frontend:** React, Tailwind CSS
* **Database:** MSSQL

## 👥 Ekip ve Görevler
* **Hiba Jazba (233301088):** MSSQL Veritabanı ve Mimari
* **Muhammed Seyed Hemedi (233301097):** ASP.NET Core API ve Kimlik Doğrulama
* **Tesnim Suteyf (233301126):** React Ön Yüz Geliştirme

## 🔑 Temel Özellikler
* Müşteri, Restoran ve Yönetici olmak üzere 3 temel rol ile Identity/JWT tabanlı yetkilendirme.
* Restoranların sadece kendi ilanlarını yönetebildiği sahiplik kontrolü (Ownership Check).
* Aynı anda yapılan işlemlerde aşırı rezervasyonu önlemek için EF Core iyimser eşzamanlılık (Optimistic Concurrency) kontrolü.
* Güvenli teslimat için 6 haneli tekil teslim kodu üretimi ve süre kontrolü.
