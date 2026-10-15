/**
 * Mise en page racine « transparente ». La vraie mise en page (html, body,
 * langue, direction, en-tête, pied de page) est dans [lang]/layout.tsx :
 * une version par langue (/…, /ar/…, /en/… — voir src/middleware.ts).
 * Ce niveau ne sert qu'à porter la page 404 globale ci-dessous et à faire
 * de [lang]/not-found.tsx une page 404 imbriquée, rendue côté serveur
 * dans la langue de la page.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
