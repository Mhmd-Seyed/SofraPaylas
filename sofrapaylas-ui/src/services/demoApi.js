import { AxiosError } from 'axios';

// ---------------------------------------------------------------------------
// DEMO VERİ DESTEĞİ
// Backend API henüz bağlı değilken tüm sayfaların gezilebilmesi ve test edilebilmesi için
// Axios'a takılan sahte bir "adapter". Tüm restoran, kullanıcı ve ilanlar KURGUSALDIR.
// Veriler yalnızca bellekte tutulur; sayfa yenilenince başlangıç durumuna döner.
// ---------------------------------------------------------------------------

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const PASSWORD_RULE = /^(?=.*\p{Ll})(?=.*\p{Lu})(?=.*\d).{6,}$/u;
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const iso = (ms) => new Date(ms).toISOString();

export const DEMO_PASSWORD = 'Demo123';
export const DEMO_ACCOUNTS = [
  { role: 'Müşteri', email: 'musteri@sofrapaylas.test' },
  { role: 'Restoran (onaylı)', email: 'restoran@sofrapaylas.test' },
  { role: 'Restoran (onay bekleyen)', email: 'onaybekleyen@sofrapaylas.test' },
  { role: 'Yönetici', email: 'yonetici@sofrapaylas.test' },
];

function createSeed() {
  const t = Date.now();
  const users = [
    { id: 1, fullName: 'Ayşe Yılmaz', email: 'musteri@sofrapaylas.test', role: 'Customer' },
    { id: 2, fullName: 'Mehmet Kaya', email: 'restoran@sofrapaylas.test', role: 'Restaurant' },
    { id: 3, fullName: 'Zeynep Demir', email: 'onaybekleyen@sofrapaylas.test', role: 'Restaurant' },
    { id: 4, fullName: 'Sistem Yöneticisi', email: 'yonetici@sofrapaylas.test', role: 'Admin' },
    { id: 5, fullName: 'Ali Çelik', email: 'anadolu@sofrapaylas.test', role: 'Restaurant' },
    { id: 6, fullName: 'Elif Şahin', email: 'ege@sofrapaylas.test', role: 'Restaurant' },
    { id: 7, fullName: 'Hasan Aydın', email: 'hasan@sofrapaylas.test', role: 'Customer' },
    { id: 8, fullName: 'Fatma Koç', email: 'fatma@sofrapaylas.test', role: 'Customer' },
  ].map((u) => ({ ...u, password: DEMO_PASSWORD }));

  const restaurants = [
    { id: 1, userId: 2, name: 'Lezzet Durağı Lokantası', address: 'Cumhuriyet Mah. Atatürk Cad. No:12, Çankaya / Ankara', phone: '0312 555 01 01', isApproved: true, createdAt: iso(t - 40 * DAY) },
    { id: 2, userId: 5, name: 'Anadolu Sofrası', address: 'Caferağa Mah. Moda Cad. No:45, Kadıköy / İstanbul', phone: '0216 555 02 02', isApproved: true, createdAt: iso(t - 25 * DAY) },
    { id: 3, userId: 6, name: 'Ege Mutfağı', address: 'Alsancak Mah. Kıbrıs Şehitleri Cad. No:8, Konak / İzmir', phone: '0232 555 03 03', isApproved: true, createdAt: iso(t - 12 * DAY) },
    { id: 4, userId: 3, name: 'Yeni Fırın Kafe', address: 'İstasyon Sok. No:3, Odunpazarı / Eskişehir', phone: '0222 555 04 04', isApproved: false, createdAt: iso(t - 2 * DAY) },
  ];

  const L = (id, restaurantId, title, description, allergenInfo, preparedOffset, deadlineOffset, totalPortions, isActive = true) => ({
    id, restaurantId, title, description, allergenInfo,
    preparedAt: iso(t + preparedOffset), pickupDeadline: iso(t + deadlineOffset),
    totalPortions, isActive, createdAt: iso(t + preparedOffset + 20 * MIN),
  });

  const listings = [
    L(1, 1, 'Etli Kuru Fasulye', 'Dana etiyle pişirilmiş kuru fasulye. Yanında pirinç pilavı ile birlikte paketlenir.', 'Bilinen alerjen yok.', -3 * HOUR, 3 * HOUR, 10),
    L(2, 1, 'Mercimek Çorbası', 'Kırmızı mercimek, havuç ve soğanla hazırlanmış süzme çorba. Limon ayrı verilir.', 'Tereyağı (süt ürünü) içerir.', -2 * HOUR, 2.5 * HOUR, 12),
    L(3, 1, 'Sebzeli Bulgur Pilavı', 'Domates, biber ve soğanla pişirilmiş bulgur pilavı.', 'Gluten (bulgur) içerir.', -4 * HOUR, 1.5 * HOUR, 8),
    L(4, 2, 'Tavuklu Pilav', 'Haşlanmış tavuk göğsü ile tereyağlı pirinç pilavı.', 'Tereyağı (süt ürünü) içerir.', -3 * HOUR, 4 * HOUR, 15),
    L(5, 2, 'Fırında Karnıyarık', 'Kıymalı iç harçla doldurulmuş fırın patlıcan.', 'Bilinen alerjen yok.', -2 * HOUR, 2 * HOUR, 6),
    L(6, 2, 'Zeytinyağlı Taze Fasulye', 'Zeytinyağlı, soğuk servis edilen taze fasulye.', 'Bilinen alerjen yok.', -5 * HOUR, 3 * HOUR, 8, false),
    L(7, 3, 'Izgara Köfte ve Piyaz', 'Izgara köfte, yanında fasulye piyazı.', 'Gluten (ekmek içi), yumurta içerir.', -1 * HOUR, 5 * HOUR, 10),
    L(8, 3, 'Kabak Mücveri', 'Dereotlu, peynirli kabak mücveri.', 'Gluten, yumurta ve süt ürünü (peynir) içerir.', -5 * HOUR, -30 * MIN, 9),
    L(9, 1, 'Yayla Çorbası', 'Yoğurtlu, naneli pirinç çorbası.', 'Süt ürünü (yoğurt) ve yumurta içerir.', -1 * DAY - 4 * HOUR, -1 * DAY + 2 * HOUR, 14),
    L(10, 3, 'Fırın Makarna', 'Beşamel soslu fırın makarna.', 'Gluten, süt ürünü ve yumurta içerir.', -1 * DAY - 3 * HOUR, -1 * DAY + 3 * HOUR, 10),
    L(11, 2, 'Ezogelin Çorbası', 'Mercimek ve bulgurla hazırlanan geleneksel çorba.', 'Gluten (bulgur) içerir.', -2 * DAY - 4 * HOUR, -2 * DAY + 2 * HOUR, 20),
  ];

  const R = (id, listingId, customerId, portionCount, status, pickupCode, createdOffset) => ({
    id, listingId, customerId, portionCount, status, pickupCode, createdAt: iso(t + createdOffset),
  });

  const reservations = [
    R(1, 1, 1, 2, 'Approved', '482913', -2 * HOUR),
    R(2, 4, 1, 1, 'Pending', null, -40 * MIN),
    R(3, 9, 1, 3, 'Delivered', '115204', -1 * DAY - 2 * HOUR),
    R(4, 2, 7, 2, 'Pending', null, -30 * MIN),
    R(5, 1, 8, 3, 'Approved', '739051', -90 * MIN),
    R(6, 5, 7, 3, 'Approved', '604217', -80 * MIN),
    R(7, 5, 8, 3, 'Pending', null, -20 * MIN),
    R(8, 10, 7, 3, 'Delivered', '228106', -1 * DAY - 1 * HOUR),
    R(9, 10, 8, 2, 'Delivered', '901372', -1 * DAY - 1 * HOUR),
    R(10, 9, 7, 3, 'Delivered', '357810', -1 * DAY - 3 * HOUR),
    R(11, 9, 8, 2, 'Delivered', '640095', -1 * DAY - 3 * HOUR),
    R(12, 3, 1, 1, 'Cancelled', null, -3 * HOUR),
    R(13, 11, 7, 3, 'Delivered', '713580', -2 * DAY - 2 * HOUR),
    R(14, 11, 8, 3, 'Delivered', '480126', -2 * DAY - 2 * HOUR),
    R(15, 11, 1, 2, 'Delivered', '159732', -2 * DAY - 1 * HOUR),
  ];

  return { users, restaurants, listings, reservations };
}

const db = createSeed();
const nextId = (list) => list.reduce((max, x) => Math.max(max, x.id), 0) + 1;

// ----------------------------- Yardımcılar ---------------------------------

class DemoHttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new DemoHttpError(status, message);
};

const restaurantById = (id) => db.restaurants.find((r) => r.id === id);
const restaurantOfUser = (userId) => db.restaurants.find((r) => r.userId === userId);
const listingById = (id) => db.listings.find((l) => l.id === Number(id));
const isActiveStatus = (s) => s === 'Pending' || s === 'Approved';
const reservedOf = (listingId) =>
  db.reservations
    .filter((r) => r.listingId === listingId && r.status !== 'Cancelled')
    .reduce((sum, r) => sum + r.portionCount, 0);
const trLower = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');

function listingDto(l) {
  const r = restaurantById(l.restaurantId);
  const reservedPortions = reservedOf(l.id);
  return {
    id: l.id,
    title: l.title,
    description: l.description,
    allergenInfo: l.allergenInfo,
    preparedAt: l.preparedAt,
    pickupDeadline: l.pickupDeadline,
    totalPortions: l.totalPortions,
    reservedPortions,
    availablePortions: Math.max(l.totalPortions - reservedPortions, 0),
    isActive: l.isActive,
    restaurantId: r.id,
    restaurantName: r.name,
    restaurantAddress: r.address,
    createdAt: l.createdAt,
  };
}

function reservationDto(res, { includeCode }) {
  const l = listingById(res.listingId);
  const r = restaurantById(l.restaurantId);
  const customer = db.users.find((u) => u.id === res.customerId);
  return {
    id: res.id,
    listingId: l.id,
    listingTitle: l.title,
    restaurantName: r.name,
    restaurantAddress: r.address,
    customerName: customer?.fullName ?? '',
    portionCount: res.portionCount,
    status: res.status,
    pickupDeadline: l.pickupDeadline,
    pickupCode: includeCode && res.status === 'Approved' ? res.pickupCode : null,
    createdAt: res.createdAt,
  };
}

function publicUser(u) {
  const user = { id: u.id, fullName: u.fullName, email: u.email, role: u.role };
  if (u.role === 'Restaurant') {
    const r = restaurantOfUser(u.id);
    user.restaurant = r ? { id: r.id, name: r.name, isApproved: r.isApproved } : null;
  }
  return user;
}

function base64UrlEncode(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function base64UrlDecode(part) {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

/** 8 saat geçerli, demo amaçlı JWT biçiminde token üretir. */
function issueToken(u) {
  const exp = Math.floor(Date.now() / 1000) + 8 * 60 * 60;
  const payload = { sub: String(u.id), name: u.fullName, email: u.email, role: u.role, exp };
  return {
    token: `${base64UrlEncode({ alg: 'HS256', typ: 'JWT' })}.${base64UrlEncode(payload)}.demo-imza`,
    expiresAt: iso(exp * 1000),
    user: publicUser(u),
  };
}

function requireUser(ctx, roles) {
  const header = ctx.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) fail(401, 'Bu işlem için giriş yapmalısınız.');
  let claims;
  try {
    claims = base64UrlDecode(token.split('.')[1]);
  } catch {
    fail(401, 'Oturumunuz geçersiz. Lütfen tekrar giriş yapın.');
  }
  if (!claims?.exp || claims.exp * 1000 <= Date.now()) fail(401, 'Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.');
  const user = db.users.find((u) => String(u.id) === String(claims.sub));
  if (!user) fail(401, 'Oturumunuz geçersiz (demo verileri sıfırlanmış olabilir). Lütfen tekrar giriş yapın.');
  if (roles && !roles.includes(user.role)) fail(403, 'Bu işlem için yetkiniz yok.');
  return user;
}

function requireOwnRestaurant(user) {
  const r = restaurantOfUser(user.id);
  if (!r) fail(403, 'Restoran kaydınız bulunamadı.');
  return r;
}

function validateListingBody(body, { isCreate, reservedPortions = 0 }) {
  const title = String(body.title ?? '').trim();
  const description = String(body.description ?? '').trim();
  const allergenInfo = String(body.allergenInfo ?? '').trim();
  const preparedAt = new Date(body.preparedAt);
  const pickupDeadline = new Date(body.pickupDeadline);
  const totalPortions = Number(body.totalPortions);

  if (!title) fail(400, 'Yemek başlığı zorunludur.');
  if (!description) fail(400, 'Açıklama zorunludur.');
  if (!allergenInfo) fail(400, 'Alerjen bilgisi zorunludur.');
  if (Number.isNaN(preparedAt.getTime())) fail(400, 'Hazırlanma zamanı geçerli değil.');
  if (Number.isNaN(pickupDeadline.getTime())) fail(400, 'Son teslim saati geçerli değil.');
  if (pickupDeadline <= preparedAt) fail(400, 'Son teslim saati, hazırlanma zamanından sonra olmalıdır.');
  if (isCreate && pickupDeadline.getTime() <= Date.now()) fail(400, 'Son teslim saati geçmiş bir zaman olamaz.');
  if (!Number.isInteger(totalPortions) || totalPortions < 1) fail(400, 'Toplam porsiyon en az 1 olmalıdır.');
  if (totalPortions < reservedPortions) {
    fail(400, `Toplam porsiyon, şu ana kadar ayrılmış porsiyon sayısından (${reservedPortions}) az olamaz.`);
  }
  return {
    title, description, allergenInfo,
    preparedAt: preparedAt.toISOString(),
    pickupDeadline: pickupDeadline.toISOString(),
    totalPortions,
    isActive: body.isActive !== false,
  };
}

// ------------------------------ Uç noktalar --------------------------------

const handlers = [
  // --- Kimlik doğrulama ---
  ['POST', /^\/auth\/login$/, ({ body }) => {
    const email = trLower(body.email).trim();
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.password === body.password);
    if (!user) fail(401, 'E-posta adresi veya şifre hatalı.');
    return issueToken(user);
  }],

  ['POST', /^\/auth\/register$/, ({ body }) => {
    const fullName = String(body.fullName ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const role = body.role;
    if (fullName.length < 2) fail(400, 'Ad Soyad alanı zorunludur.');
    if (!EMAIL_RULE.test(email)) fail(400, 'Geçerli bir e-posta adresi girin.');
    if (!PASSWORD_RULE.test(password)) fail(400, 'Şifre en az 6 karakter olmalı; en az bir büyük harf, bir küçük harf ve bir rakam içermelidir.');
    if (role !== 'Customer' && role !== 'Restaurant') fail(400, 'Yalnızca Müşteri veya Restoran olarak kayıt olabilirsiniz.');
    if (db.users.some((u) => u.email.toLowerCase() === email)) fail(409, 'Bu e-posta adresiyle zaten bir hesap var.');

    let restaurant = null;
    if (role === 'Restaurant') {
      const name = String(body.name ?? '').trim();
      const address = String(body.address ?? '').trim();
      const phone = String(body.phone ?? '').trim();
      if (!name || !address || !phone) fail(400, 'Restoran adı, adres ve telefon alanları zorunludur.');
      restaurant = { name, address, phone };
    }
    const user = { id: nextId(db.users), fullName, email, password, role };
    db.users.push(user);
    if (restaurant) {
      db.restaurants.push({ id: nextId(db.restaurants), userId: user.id, ...restaurant, isApproved: false, createdAt: iso(Date.now()) });
    }
    return { status: 201, data: issueToken(user) };
  }],

  // --- İstatistik ---
  ['GET', /^\/stats$/, () => ({
    totalDeliveredPortions: db.reservations
      .filter((r) => r.status === 'Delivered')
      .reduce((sum, r) => sum + r.portionCount, 0),
  })],

  // --- İlanlar ---
  ['GET', /^\/listings$/, ({ params }) => {
    const search = trLower(params.search).trim();
    const now = Date.now();
    return db.listings
      .filter((l) => l.isActive && new Date(l.pickupDeadline).getTime() > now)
      .filter((l) => restaurantById(l.restaurantId)?.isApproved)
      .filter((l) => !search || trLower(l.title).includes(search))
      .sort((a, b) => new Date(a.pickupDeadline) - new Date(b.pickupDeadline))
      .map(listingDto);
  }],

  ['GET', /^\/listings\/my-restaurant$/, (ctx) => {
    const user = requireUser(ctx, ['Restaurant']);
    const r = requireOwnRestaurant(user);
    return db.listings
      .filter((l) => l.restaurantId === r.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(listingDto);
  }],

  ['GET', /^\/listings\/(\d+)$/, ({ match }) => {
    const l = listingById(match[1]);
    if (!l) fail(404, 'Bu yemek ilanı bulunamadı.');
    return listingDto(l);
  }],

  ['POST', /^\/listings$/, (ctx) => {
    const user = requireUser(ctx, ['Restaurant']);
    const r = requireOwnRestaurant(user);
    if (!r.isApproved) fail(403, 'Hesabınız henüz yönetici tarafından onaylanmadı; onay sonrası ilan ekleyebilirsiniz.');
    const data = validateListingBody(ctx.body, { isCreate: true });
    const listing = { id: nextId(db.listings), restaurantId: r.id, ...data, createdAt: iso(Date.now()) };
    db.listings.push(listing);
    return { status: 201, data: listingDto(listing) };
  }],

  ['PUT', /^\/listings\/(\d+)$/, (ctx) => {
    const user = requireUser(ctx, ['Restaurant']);
    const r = requireOwnRestaurant(user);
    if (!r.isApproved) fail(403, 'Hesabınız henüz yönetici tarafından onaylanmadı.');
    const l = listingById(ctx.match[1]);
    if (!l) fail(404, 'İlan bulunamadı.');
    if (l.restaurantId !== r.id) fail(403, 'Bu ilan size ait değil.');
    const data = validateListingBody(ctx.body, { isCreate: false, reservedPortions: reservedOf(l.id) });
    Object.assign(l, data);
    return listingDto(l);
  }],

  // --- Rezervasyonlar ---
  ['POST', /^\/reservations$/, (ctx) => {
    const user = requireUser(ctx, ['Customer']);
    const l = listingById(ctx.body.listingId);
    if (!l) fail(404, 'Bu yemek ilanı bulunamadı.');
    if (!l.isActive || !restaurantById(l.restaurantId)?.isApproved) fail(400, 'Bu ilan şu anda yayında değil.');
    if (new Date(l.pickupDeadline).getTime() <= Date.now()) fail(400, 'Bu ilanın son teslim saati geçti.');
    const count = Number(ctx.body.portionCount);
    if (!Number.isInteger(count) || count < 1 || count > 3) fail(400, 'Kişi başı en az 1, en fazla 3 porsiyon rezerve edebilirsiniz.');
    if (db.reservations.some((r) => r.listingId === l.id && r.customerId === user.id && isActiveStatus(r.status))) {
      fail(409, 'Bu ilan için zaten aktif rezervasyonunuz var.');
    }
    if (count > l.totalPortions - reservedOf(l.id)) fail(409, 'Bu arada porsiyonlar değişti, lütfen tekrar deneyin.');
    const res = { id: nextId(db.reservations), listingId: l.id, customerId: user.id, portionCount: count, status: 'Pending', pickupCode: null, createdAt: iso(Date.now()) };
    db.reservations.push(res);
    return { status: 201, data: reservationDto(res, { includeCode: true }) };
  }],

  ['GET', /^\/reservations\/mine$/, (ctx) => {
    const user = requireUser(ctx, ['Customer']);
    return db.reservations
      .filter((r) => r.customerId === user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => reservationDto(r, { includeCode: true }));
  }],

  ['GET', /^\/reservations\/restaurant$/, (ctx) => {
    const user = requireUser(ctx, ['Restaurant']);
    const r = requireOwnRestaurant(user);
    const ids = new Set(db.listings.filter((l) => l.restaurantId === r.id).map((l) => l.id));
    return db.reservations
      .filter((x) => ids.has(x.listingId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((x) => reservationDto(x, { includeCode: false }));
  }],

  ['POST', /^\/reservations\/(\d+)\/cancel$/, (ctx) => {
    const user = requireUser(ctx, ['Customer']);
    const res = db.reservations.find((r) => r.id === Number(ctx.match[1]));
    if (!res || res.customerId !== user.id) fail(404, 'Rezervasyon bulunamadı.');
    if (!isActiveStatus(res.status)) fail(400, 'Bu rezervasyon artık iptal edilemez.');
    res.status = 'Cancelled';
    return { message: `Rezervasyon iptal edildi. ${res.portionCount} porsiyon ilana geri döndü.`, reservation: reservationDto(res, { includeCode: true }) };
  }],

  ['POST', /^\/reservations\/(\d+)\/approve$/, (ctx) => {
    const user = requireUser(ctx, ['Restaurant']);
    const r = requireOwnRestaurant(user);
    const res = db.reservations.find((x) => x.id === Number(ctx.match[1]));
    if (!res || listingById(res.listingId).restaurantId !== r.id) fail(404, 'Rezervasyon bulunamadı.');
    if (res.status !== 'Pending') fail(400, 'Yalnızca bekleyen rezervasyonlar onaylanabilir.');
    res.status = 'Approved';
    res.pickupCode = String(Math.floor(100000 + Math.random() * 900000));
    return reservationDto(res, { includeCode: false });
  }],

  ['POST', /^\/reservations\/(\d+)\/deliver$/, (ctx) => {
    const user = requireUser(ctx, ['Restaurant']);
    const r = requireOwnRestaurant(user);
    const res = db.reservations.find((x) => x.id === Number(ctx.match[1]));
    if (!res || listingById(res.listingId).restaurantId !== r.id) fail(404, 'Rezervasyon bulunamadı.');
    if (res.status !== 'Approved') fail(400, 'Yalnızca onaylanmış rezervasyonlar teslim edilebilir.');
    if (String(ctx.body.pickupCode ?? '').trim() !== res.pickupCode) fail(400, 'Teslim kodu hatalı. Lütfen müşteriden kodu tekrar isteyin.');
    res.status = 'Delivered';
    return reservationDto(res, { includeCode: false });
  }],

  // --- Yönetici ---
  ['GET', /^\/admin\/restaurants$/, (ctx) => {
    requireUser(ctx, ['Admin']);
    return [...db.restaurants]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(({ id, name, address, phone, isApproved, createdAt }) => ({ id, name, address, phone, isApproved, createdAt }));
  }],

  ['POST', /^\/admin\/restaurants\/(\d+)\/(approve|suspend)$/, (ctx) => {
    requireUser(ctx, ['Admin']);
    const r = restaurantById(Number(ctx.match[1]));
    if (!r) fail(404, 'Restoran bulunamadı.');
    r.isApproved = ctx.match[2] === 'approve';
    return { id: r.id, isApproved: r.isApproved };
  }],
];

// ------------------------------ Adapter ------------------------------------

function readHeader(headers, name) {
  if (!headers) return undefined;
  if (typeof headers.get === 'function') return headers.get(name);
  return headers[name] ?? headers[name.toLowerCase()];
}

export async function demoAdapter(config) {
  await new Promise((resolve) => setTimeout(resolve, 250));

  const url = new URL(config.url || '/', 'http://demo.local');
  const path = url.pathname.replace(/^\/api(?=\/)/, '').replace(/\/+$/, '') || '/';
  const method = (config.method || 'get').toUpperCase();
  const params = { ...Object.fromEntries(url.searchParams), ...(config.params || {}) };
  let body = {};
  if (typeof config.data === 'string' && config.data) {
    try {
      body = JSON.parse(config.data);
    } catch {
      body = {};
    }
  } else if (config.data && typeof config.data === 'object') {
    body = config.data;
  }

  const respond = (status, data) => ({ data, status, statusText: String(status), headers: {}, config, request: {} });

  try {
    for (const [m, pattern, handler] of handlers) {
      if (m !== method) continue;
      const match = path.match(pattern);
      if (!match) continue;
      const result = handler({ match, params, body, authorization: readHeader(config.headers, 'Authorization') });
      if (result && typeof result === 'object' && 'status' in result && 'data' in result) {
        return respond(result.status, result.data);
      }
      return respond(200, result);
    }
    fail(404, 'İstenen adres bulunamadı.');
  } catch (err) {
    const status = err instanceof DemoHttpError ? err.status : 500;
    const message = err instanceof DemoHttpError ? err.message : 'Beklenmeyen bir hata oluştu.';
    const response = respond(status, { message });
    throw new AxiosError(message, status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, {}, response);
  }
  return undefined;
}
