/**
 * Bannière « données fictives » — affichée sur TOUTES les pages quand
 * DEMO_MODE=true (voir src/lib/demo-mode.ts).
 *
 * Composant serveur volontairement minimal : pas de JS client, pas
 * d'i18n (message fixe en français, identique partout), impossible à
 * fermer — le mode démo doit rester visible en permanence pour que
 * personne (visiteur, agence, développeur) ne confonde le site démo
 * avec le site réel.
 */
export function DemoBanner() {
  return (
    <div role="alert" aria-label="Mode démonstration" className="bg-amber-400 text-black">
      <p className="mx-auto flex w-full max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-[13px] font-semibold leading-snug text-black sm:text-sm">
        <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-black opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-black" />
        </span>
        Données fictives&nbsp;: aucune réservation réelle
      </p>
    </div>
  );
}
