"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { useI18n } from "@/lib/i18n";

import { AppIcon } from "@/components/shared/app-icon";
import "./login.css";

const loginCopy = {
  fr: {
    languageLabel: "Afficher l’interface en arabe",
    preferencesLabel: "Préférences d’affichage",
    title: "Bon retour !",
    help: "Connectez-vous pour suivre votre flotte et vos réservations.",
    email: "Adresse e-mail",
    emailPlaceholder: "Saisissez votre adresse e-mail",
    password: "Mot de passe",
    showPassword: "Afficher le mot de passe",
    hidePassword: "Masquer le mot de passe",
    remember: "Se souvenir de moi",
    submit: "Se connecter",
    loading: "Connexion…",
    restricted: "Accès strictement réservé au personnel autorisé.",
    accountHelp: "Contactez votre administrateur pour obtenir un compte.",
    passwordPlaceholder: "Saisissez votre mot de passe",
    headline: "Votre flotte. Vos réservations.",
    headlineSecond: "Vos revenus au quotidien.",
    pitch: "Suivez les véhicules, les réservations, les paiements et les clients en un coup d’œil.",
    back: "Retour au site",
    forgot: "Mot de passe oublié ?",
    alternative: "Ou continuer avec :",
    google: "Continuer avec Google",
    signup: "Vous n’avez pas de compte ?",
    signupAction: "Inscrivez-vous",
    unavailable: "Option indisponible",
    unavailableHelp: "Connexion Google, inscription et récupération du mot de passe indisponibles.",
    serverError: "Service de connexion temporairement indisponible. Réessayez dans quelques instants.",
    invalidCredentials: "Identifiants invalides",
    invalidRequest: "Requête de connexion invalide",
    missingCredentials: "Email et mot de passe requis",
    networkError: "Erreur de connexion. Vérifiez votre réseau puis réessayez.",
  },
  ar: {
    languageLabel: "عرض الواجهة بالفرنسية",
    preferencesLabel: "تفضيلات العرض",
    title: "تسجيل الدخول الداخلي",
    help: "سجّل الدخول لإدارة الحجوزات والمركبات وعمليات الوكالة.",
    email: "البريد الإلكتروني المهني",
    emailPlaceholder: "prenom@ahmed-red-cars.ma",
    password: "كلمة المرور",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    remember: "تذكرني",
    submit: "تسجيل الدخول",
    loading: "جارٍ تسجيل الدخول…",
    restricted: "الدخول مخصص حصراً للموظفين المصرح لهم.",
    accountHelp: "تواصل مع المسؤول للحصول على حساب.",
    passwordPlaceholder: "أدخل كلمة المرور",
    headline: "أسطولك. حجوزاتك.",
    headlineSecond: "إيراداتك كل يوم.",
    pitch: "تابع المركبات والحجوزات والمدفوعات والعملاء في لمحة واحدة.",
    back: "العودة إلى الموقع",
    forgot: "نسيت كلمة المرور؟",
    alternative: "أو المتابعة عبر:",
    google: "المتابعة باستخدام Google",
    signup: "ليس لديك حساب؟",
    signupAction: "أنشئ حساباً",
    unavailable: "الخيار غير متاح",
    unavailableHelp: "الدخول عبر Google والتسجيل واستعادة كلمة المرور غير متاحة.",
    serverError: "خدمة تسجيل الدخول غير متاحة مؤقتاً. يرجى المحاولة بعد قليل.",
    invalidCredentials: "بيانات الدخول غير صحيحة",
    invalidRequest: "طلب تسجيل الدخول غير صالح",
    missingCredentials: "البريد الإلكتروني وكلمة المرور مطلوبان",
    networkError: "تعذّر الاتصال. تحقق من الشبكة ثم أعد المحاولة.",
  },
} as const;

export default function LoginPage() {
  const router = useRouter();
  const { lang, setLang } = useI18n();
  const copy = loginCopy[lang];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        // Même origine : le navigateur accepte bien le cookie httpOnly de
        // session renvoyé par l'API. L'expliciter évite toute ambiguïté si ce
        // formulaire est déplacé dans un autre composant ultérieurement.
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      // Une erreur d'infrastructure (proxy, fonction serverless…) peut encore
      // répondre en HTML. Ne laissons pas son échec de parsing masquer le
      // statut HTTP réel derrière le message réseau générique.
      const isJson = res.headers.get("content-type")?.includes("application/json");
      const data = isJson ? await res.json() : null;

      if (!res.ok || !data?.ok) {
        setError(
          data?.error || (res.status >= 500 ? "serverError" : "invalidCredentials")
        );
        setLoading(false);
        return;
      }

      // Le jeton est posé dans un cookie httpOnly (protection anti-XSS).
      router.push("/");
      router.refresh();
    } catch {
      setError("networkError");
      setLoading(false);
    }
  }

  return (
    <div className="auth-page" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="auth-background" aria-hidden="true" />
      <main className="auth-layout" id="contenu-principal">
        <section className="auth-hero" aria-label="Ahmed Red Cars">
          <header className="auth-topbar">
            <div className="auth-brand" dir="ltr" aria-label="Ahmed Red Cars">
              <span className="auth-brand-mark" aria-hidden="true">AR</span>
              <span>Ahmed Red Cars</span>
            </div>
            <button type="button" className="auth-back" disabled title={copy.unavailable}>
              <span aria-hidden="true">←</span> {copy.back}
            </button>
          </header>
          <div className="auth-pitch">
            <h2>{copy.headline}<br />{copy.headlineSecond}</h2>
            <p>{copy.pitch}</p>
            <div className="auth-dots" aria-hidden="true"><span /><span /><span /></div>
          </div>
        </section>
        <section className="auth-panel" aria-labelledby="login-title">
          <div className="auth-card">
            <div className="auth-preferences" aria-label={copy.preferencesLabel}>
              <button type="button" className="auth-language" onClick={() => setLang(lang === "fr" ? "ar" : "fr")} aria-label={copy.languageLabel} aria-pressed={lang === "ar"} title={copy.languageLabel}>
                <AppIcon name="language" size="sm" aria-hidden="true" /><span>{lang === "fr" ? "AR" : "FR"}</span>
              </button>
              <ThemeToggle className="auth-theme" />
            </div>
            <form onSubmit={handleSubmit} className="auth-form" aria-busy={loading}>
              <h1 id="login-title">{copy.title}</h1>
              <p className="auth-lede">{copy.help}</p>
              <label className="auth-label" htmlFor="email">{copy.email}</label>
              <input className="auth-input" id="email" name="email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={copy.emailPlaceholder} aria-invalid={Boolean(error)} aria-describedby={error ? "auth-error" : undefined} />
              <label className="auth-label auth-password-label" htmlFor="password">{copy.password}</label>
              <div className="auth-password-field">
                <input className="auth-input" id="password" name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={copy.passwordPlaceholder} aria-invalid={Boolean(error)} aria-describedby={error ? "auth-error" : undefined} />
                <button type="button" className="auth-eye" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? copy.hidePassword : copy.showPassword} aria-pressed={showPassword} title={showPassword ? copy.hidePassword : copy.showPassword}>
                  <AppIcon name={showPassword ? "hide" : "view"} size="sm" aria-hidden="true" />
                </button>
              </div>
              <div id="auth-error" className="auth-error" role={error ? "alert" : undefined} aria-live="assertive" aria-atomic="true">
                {error && <span>{(() => {
                  const keys: Record<string, "serverError" | "invalidCredentials" | "invalidRequest" | "missingCredentials" | "networkError"> = {
                    serverError: "serverError", invalidCredentials: "invalidCredentials", networkError: "networkError",
                    "Identifiants invalides": "invalidCredentials", "Requête de connexion invalide": "invalidRequest",
                    "Email et mot de passe requis": "missingCredentials",
                    "Service de connexion temporairement indisponible. Réessayez dans quelques instants.": "serverError",
                  };
                  return keys[error] ? copy[keys[error]] : error;
                })()}</span>}
              </div>
              <div className="auth-row">
                <label className="auth-remember"><input name="remember" type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /><span>{copy.remember}</span></label>
                <button type="button" className="auth-link" disabled title={copy.unavailable}>{copy.forgot}</button>
              </div>
              <button type="submit" disabled={loading} className="auth-submit">{loading ? copy.loading : copy.submit}</button>
              <div className="auth-divider"><span>{copy.alternative}</span></div>
              <button className="auth-google" type="button" disabled title={copy.unavailable}>
                <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>
                <span>{copy.google}</span>
              </button>
              <p className="auth-signup">{copy.signup} <button className="auth-link" type="button" disabled title={copy.unavailable}>{copy.signupAction}</button></p>
              <p className="auth-notice">{copy.unavailableHelp}<br />{copy.restricted} {copy.accountHelp}</p>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
