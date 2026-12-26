import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, usePageTitle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, isDemoMode } from '../services/api';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../services/demoApi';

const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordChecks(pw) {
  return [
    { ok: pw.length >= 6, text: 'En az 6 karakter' },
    { ok: /\p{Lu}/u.test(pw), text: 'En az bir büyük harf (A, B, C…)' },
    { ok: /\p{Ll}/u.test(pw), text: 'En az bir küçük harf (a, b, c…)' },
    { ok: /\d/.test(pw), text: 'En az bir rakam (0–9)' },
  ];
}

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-ipucu`} className="hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-hata`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id, error, hint) => [hint && `${id}-ipucu`, error && `${id}-hata`].filter(Boolean).join(' ') || undefined;

// ----------------------------------------------------------------------------

function LoginForm({ initialEmail = '', notice }) {
  const { login } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(email, password); // başarılı olunca ReturnUrl'e veya role uygun panele yönlendirilir
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {notice}
      <Field id="giris-eposta" label="E-posta">
        <input id="giris-eposta" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field id="giris-sifre" label="Şifre">
        <input id="giris-sifre" type="password" className="input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </Field>
      {error && (
        <Alert type="error" live>
          {error}
        </Alert>
      )}
      <button type="submit" className="btn-primary w-full text-lg" disabled={busy}>
        {busy ? 'Giriş yapılıyor…' : 'Giriş Yap'}
      </button>

      {isDemoMode() && (
        <div className="rounded-xl border-2 border-dashed border-blue-600 bg-blue-50 p-4">
          <p className="font-bold text-blue-950">Demo hesapları (kurgusal)</p>
          <p className="text-sm text-blue-950">
            Tüm demo hesaplarının şifresi: <strong>{DEMO_PASSWORD}</strong>
          </p>
          <ul className="mt-3 grid gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <li key={acc.email}>
                <button
                  type="button"
                  className="flex w-full flex-col items-start rounded-lg border-2 border-blue-300 bg-white px-3 py-2 text-left hover:border-blue-700"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(DEMO_PASSWORD);
                    setError('');
                  }}
                >
                  <span className="font-bold">{acc.role}</span>
                  <span className="break-all text-sm text-gray-800">{acc.email}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-blue-950">Bir hesaba tıklayınca bilgiler forma yazılır; ardından “Giriş Yap”a basın.</p>
        </div>
      )}
    </form>
  );
}

// ----------------------------------------------------------------------------

const EMPTY_FORM = { role: 'Customer', fullName: '', email: '', password: '', name: '', address: '', phone: '' };

function RegisterForm({ onRegisteredWithoutLogin }) {
  const { register } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const isRestaurant = form.role === 'Paylşımcı işletme';
  const checks = passwordChecks(form.password);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Lütfen adınızı ve soyadınızı yazın.';
    if (!EMAIL_RULE.test(form.email.trim())) next.email = 'Lütfen geçerli bir e-posta adresi yazın (örn: ad@ornek.com).';
    if (!checks.every((c) => c.ok)) next.password = 'Şifre aşağıdaki kuralların tamamını karşılamalıdır.';
    if (isRestaurant) {
      if (!form.name.trim()) next.name = 'Restoran adı zorunludur.';
      if (!form.address.trim()) next.address = 'Adres zorunludur.';
      if (form.phone.replace(/\D/g, '').length < 10) next.phone = 'Lütfen geçerli bir telefon numarası yazın (örn: 0312 555 01 01).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const { loggedIn } = await register(form);
      if (!loggedIn) onRegisteredWithoutLogin(form.email.trim(), isRestaurant);
    } catch (err) {
      setApiError(getErrorMessage(err));
      setBusy(false);
    }
  };

  const inputProps = (id, key, hint) => ({
    id,
    className: `input ${errors[key] ? 'input-invalid' : ''}`,
    value: form[key],
    onChange: set(key),
    'aria-invalid': !!errors[key],
    'aria-describedby': describedBy(id, errors[key], hint),
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <fieldset>
        <legend className="label">Hesap türünüzü seçin</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { value: 'Customer', title: 'Müşteri', text: 'Yemek rezerve etmek istiyorum', icon: '🙋' },
            { value: 'Restaurant', title: 'Restoran', text: 'Artan yemeğimi paylaşmak istiyorum', icon: '🏪' },
          ].map((opt) => (
            <label
              key={opt.value}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 ${
                form.role === opt.value ? 'border-green-800 bg-green-50 ring-2 ring-green-700' : 'border-gray-400 bg-white hover:border-green-700'
              }`}
            >
              <input
                type="radio"
                name="rol"
                value={opt.value}
                checked={form.role === opt.value}
                onChange={set('role')}
                className="mt-1.5 h-5 w-5 accent-green-800"
              />
              <span>
                <span className="block text-lg font-bold">
                  <span aria-hidden="true">{opt.icon} </span>
                  {opt.title}
                </span>
                <span className="text-gray-800">{opt.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field id="kayit-ad" label="Ad Soyad" error={errors.fullName}>
        <input {...inputProps('kayit-ad', 'fullName')} autoComplete="name" />
      </Field>
      <Field id="kayit-eposta" label="E-posta" error={errors.email}>
        <input {...inputProps('kayit-eposta', 'email')} type="email" autoComplete="email" />
      </Field>
      <Field id="kayit-sifre" label="Şifre" error={errors.password}>
        <input {...inputProps('kayit-sifre', 'password')} type="password" autoComplete="new-password" aria-describedby={describedBy('kayit-sifre', errors.password, true)} />
        <div id="kayit-sifre-ipucu" className="mt-2 rounded-xl bg-stone-100 p-3">
          <p className="font-semibold">Şifreniz şunları içermelidir:</p>
          <ul className="mt-1 space-y-1">
            {checks.map((c) => (
              <li key={c.text} className={`flex items-center gap-2 ${c.ok ? 'font-semibold text-green-900' : 'text-gray-800'}`}>
                <span aria-hidden="true" className="inline-block w-5 text-center">
                  {c.ok ? '✔' : '○'}
                </span>
                {c.text}
                <span className="sr-only">{c.ok ? ' (sağlandı)' : ' (henüz sağlanmadı)'}</span>
              </li>
            ))}
          </ul>
        </div>
      </Field>

      {isRestaurant && (
        <fieldset className="space-y-5 rounded-xl border-2 border-green-800 p-4">
          <legend className="px-2 text-lg font-bold">Restoran bilgileri (zorunlu)</legend>
          <Field id="kayit-restoran" label="Restoran Adı" error={errors.name}>
            <input {...inputProps('kayit-restoran', 'name')} autoComplete="organization" required />
          </Field>
          <Field id="kayit-adres" label="Adres" error={errors.address}>
            <textarea {...inputProps('kayit-adres', 'address')} rows={3} autoComplete="street-address" required />
          </Field>
          <Field id="kayit-telefon" label="Telefon" error={errors.phone}>
            <input {...inputProps('kayit-telefon', 'phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="0312 555 01 01" required />
          </Field>
          <Alert type="info">
            Restoran hesapları <strong>onaysız</strong> olarak oluşturulur. Yönetici onay verene kadar ilan açamazsınız.
          </Alert>
        </fieldset>
      )}

      {apiError && (
        <Alert type="error" title="Kayıt tamamlanamadı" live>
          {apiError}
        </Alert>
      )}
      {Object.keys(errors).length > 0 && (
        <Alert type="error" live>
          Lütfen kırmızı ile işaretlenen alanları düzeltin.
        </Alert>
      )}

      <button type="submit" className="btn-primary w-full text-lg" disabled={busy}>
        {busy ? 'Kayıt oluşturuluyor…' : 'Kayıt Ol'}
      </button>
    </form>
  );
}

// ----------------------------------------------------------------------------

export default function LoginPage() {
  usePageTitle('Giriş / Kayıt');
  const [params] = useSearchParams();
  const hasReturnUrl = !!params.get('returnUrl');
  const [tab, setTab] = useState('login');
  const [registered, setRegistered] = useState(null); // { email, isRestaurant }

  const tabs = [
    { key: 'login', label: 'Giriş Yap' },
    { key: 'register', label: 'Kayıt Ol' },
  ];

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = tab === 'login' ? 'register' : 'login';
      setTab(next);
      document.getElementById(`sekme-${next}`)?.focus();
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-2 text-3xl sm:text-4xl">Giriş Yap veya Kayıt Ol</h1>
      <p className="mb-6 text-lg text-gray-800">Yemek rezerve etmek veya artan yemeğinizi paylaşmak için hesabınızla giriş yapın.</p>

      {hasReturnUrl && (
        <Alert type="info" className="mb-4">
          Devam etmek için lütfen giriş yapın. Giriş yaptıktan sonra kaldığınız sayfaya geri döneceksiniz.
        </Alert>
      )}

      <div className="card p-0 sm:p-0">
        <div role="tablist" aria-label="Giriş veya kayıt" className="grid grid-cols-2 border-b-2 border-gray-300">
          {tabs.map((t) => (
            <button
              key={t.key}
              id={`sekme-${t.key}`}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              aria-controls={`panel-${t.key}`}
              tabIndex={tab === t.key ? 0 : -1}
              onClick={() => setTab(t.key)}
              onKeyDown={handleKeyDown}
              className={`min-h-[56px] rounded-t-2xl px-4 py-3 text-lg font-bold ${
                tab === t.key ? 'border-b-4 border-green-800 bg-white text-green-900' : 'bg-stone-100 text-gray-800 hover:bg-stone-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-6">
          <div id="panel-login" role="tabpanel" aria-labelledby="sekme-login" hidden={tab !== 'login'}>
            {tab === 'login' && (
              <LoginForm
                key={registered?.email ?? 'login'}
                initialEmail={registered?.email}
                notice={
                  registered && (
                    <Alert type="success" live>
                      Kaydınız oluşturuldu. Şimdi e-posta ve şifrenizle giriş yapabilirsiniz.
                      {registered.isRestaurant && ' Restoran hesabınız yönetici onayı verilene kadar ilan açamaz.'}
                    </Alert>
                  )
                }
              />
            )}
          </div>
          <div id="panel-register" role="tabpanel" aria-labelledby="sekme-register" hidden={tab !== 'register'}>
            {tab === 'register' && (
              <RegisterForm
                onRegisteredWithoutLogin={(email, isRestaurant) => {
                  setRegistered({ email, isRestaurant });
                  setTab('login');
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
