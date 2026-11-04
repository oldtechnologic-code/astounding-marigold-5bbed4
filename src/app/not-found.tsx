import "./buttons.css";
import Link from "next/link";

/**
 * 404 GLOBALE — uniquement pour les adresses que le middleware ne traite
 * pas (fichiers inexistants, ex. /image-absente.jpg). Toutes les pages du
 * site ont leur 404 traduite : [lang]/not-found.tsx.
 */
export default function GlobalNotFound() {
  return (
    <html lang="fr" dir="ltr">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--btn-dark-bg)", color: "hsl(var(--beige-95))", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <main style={{ padding: 24 }}>
          <p style={{ fontSize: 64, margin: 0 }}>404</p>
          <p style={{ margin: "12px 0 24px" }}>Page introuvable · Page not found · الصفحة غير موجودة</p>
          <Link href="/" style={{ color: "var(--brand-text-on-dark)" }}>Ahmed Red Cars</Link>
        </main>
      </body>
    </html>
  );
}
