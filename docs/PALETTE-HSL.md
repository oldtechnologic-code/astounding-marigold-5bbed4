# Palette HSL — migration des couleurs

> État : **livré**. Thème clair par défaut, rendu inchangé (vérifié au pixel).

## Architecture à deux étages

```
:root          { --neutral-4: 0 0% 4%; … }        CANAUX : teintes, « H S% L% » sans hsl()
:root          { --background: var(--neutral-100); … }  INTENTIONS : ce qu'un thème peut changer
@theme         { --color-ink: hsl(var(--neutral-4)); … }          jetons historiques (var() + Tailwind)
@theme inline  { --color-surface-dark: hsl(var(--surface-dark)); … }  nouvelle couche sémantique
```

Pourquoi des canaux nus : `hsl(var(--canal) / 0.42)` donne n'importe quelle
opacité **sans variable supplémentaire**, et c'est la forme attendue par
Tailwind v4 pour que `bg-ink/50` fonctionne.

Aucune couleur littérale ne subsiste dans le code du site :
`node scripts/audit-colors-hex.mjs` échoue s'il en réapparaît une.

## Correspondance ancienne valeur → jeton

| Ancienne valeur | Variable | Canaux HSL | Occurrences |
| --- | --- | --- | --- |
| `#FFFFFF` | `--neutral-100` | `0 0% 100%` | 254 |
| `#000000` | `--neutral-0` | `0 0% 0%` | 110 |
| `#0A0A0A` | `--neutral-4` | `0 0% 4%` | 89 |
| `#08080A` | `--scrim-ink-0` | `240 11.1% 3.5%` | 39 |
| `#0A0A0C` | `--scrim-ink` | `240 9.1% 4.3%` | 27 |
| `#16151A` | `--scrim-night` | `252 10.6% 9.2%` | 23 |
| `#16100A` | `--scrim-warm` | `30 37.5% 6.3%` | 21 |
| `#0A1220` | `--scrim-navy` | `218.2 52.4% 8.2%` | 18 |
| `#180A0A` | `--scrim-red` | `0 41.2% 6.7%` | 13 |
| `#646462` | `--neutral-39` | `60 1% 39%` | 12 |
| `#E5E5E5` | `--neutral-90` | `0 0% 89.8%` | 11 |
| `#F5F5F5` | `--neutral-96` | `0 0% 96%` | 10 |
| `#8A8A8A` | `--neutral-54` | `0 0% 54%` | 9 |
| `#060609` | `--scrim-void` | `240 20% 3%` | 9 |
| `#171717` | `--neutral-9` | `0 0% 9%` | 8 |
| `#1A1416` | `--ink-photo` | `340 13% 9%` | 8 |
| `#140A0C` | `--scrim-red-deep` | `348 33% 6%` | 8 |
| `#F0F0F0` | `--neutral-94` | `0 0% 94%` | 7 |
| `#2A2A2A` | `--grey-16` | `0 0% 16.5%` | 7 |
| `#100C0D` | `--ink-photo-3` | `345 14.3% 5.5%` | 7 |
| `#ECECEC` | `--neutral-93` | `0 0% 92.5%` | 6 |
| `#D4D4D8` | `--grey-cool-84` | `240 5% 84%` | 5 |
| `#22C55E` | `--green` | `142.1 70.6% 45.3%` | 5 |
| `#FAFAFA` | `--neutral-98` | `0 0% 98%` | 5 |
| `#969696` | `--neutral-59` | `0 0% 59%` | 5 |
| `#141414` | `--ink-deep` | `0 0% 8%` | 4 |
| `#BC9038` | `--gold-cta-to` | `40 54% 48%` | 4 |
| `#101014` | `--surface-graphite` | `240 11% 7%` | 4 |
| `#F4F2EE` | `--beige-95` | `40 21.4% 94.5%` | 4 |
| `#2B2527` | `--ink-photo-2` | `340 7.5% 15.7%` | 4 |
| `#0B0B0F` | `--menu-panel` | `240 15% 5%` | 4 |
| `#5DFF9D` | `--lime-soft` | `143.7 100% 68.2%` | 4 |
| `#6B6B68` | `--grey-warm-41` | `60 1.4% 41.4%` | 3 |
| `#8A8A86` | `--grey-warm-53` | `60 1.7% 53.3%` | 3 |
| `#2E2E2E` | `--grey-18` | `0 0% 18%` | 3 |
| `#F0F1F3` | `--slate-95` | `220 11.1% 94.7%` | 2 |
| `#E2E2E2` | `--neutral-89` | `0 0% 88.6%` | 2 |
| `#D9B35F` | `--gold-cta-from` | `41.3 61.6% 61.2%` | 2 |
| `#B9B9B3` | `--grey-warm-71` | `60 4.1% 71.4%` | 2 |
| `#1C1C1A` | `--grey-warm-11` | `60 3.7% 10.6%` | 2 |
| `#B45309` | `--amber-deep` | `26 90.5% 37.1%` | 2 |
| `#4F4F4F` | `--grey-31` | `0 0% 31%` | 2 |
| `#262626` | `--neutral-15` | `0 0% 15%` | 2 |
| `#1A1A1F` | `--surface-charcoal` | `240 9% 11%` | 2 |
| `#CBD5E1` | `--border-cool` | `213 27% 84%` | 2 |
| `#625E68` | `--placeholder` | `264 5% 39%` | 2 |
| `#737373` | `--neutral-45` | `0 0% 45%` | 2 |
| `#B3121F` | `--danger` | `355.2 81.7% 38.6%` | 2 |
| `#0F1B2D` | `--navy` | `216 50% 11.8%` | 2 |
| `#D4FF00` | `--lime` | `70 100% 50%` | 2 |
| `#E01E2D` | `--primary` | `355.4 76.4% 49.8%` | 2 |
| `#17181D` | `--scrim-ink-2` | `230 11.5% 10.2%` | 2 |
| `#2A2C33` | `--surface-slate` | `226.7 9.7% 18.2%` | 2 |
| `#FAFAF8` | `--beige-98` | `60 16.7% 97.6%` | 2 |
| `#E2E0DB` | `--beige-87` | `42.9 10.8% 87.3%` | 2 |
| `#2E2618` | `--ink-warm-2` | `38.2 31.4% 13.7%` | 2 |
| `#1A1A1A` | `--ink-soft` | `0 0% 10%` | 2 |
| `#4ADE80` | `--green-58` | `142 69% 58%` | 2 |
| `#1FA855` | `--green-39` | `143.6 68.8% 39%` | 2 |
| `#EEEEE4` | `--beige-91` | `60 22.7% 91.4%` | 2 |
| `#E7E5E0` | `--beige-89` | `42.9 12.7% 89.2%` | 2 |
| `#126F39` | `--green-25` | `145.2 72.1% 25.3%` | 2 |
| `#105B30` | `--green-21` | `145.6 70.1% 21%` | 2 |
| `#9FB754` | `--avatar-olive` | `74.5 40.7% 52.4%` | 2 |
| `#C19456` | `--avatar-tan` | `34.8 46.3% 54.7%` | 2 |
| `#B69556` | `--tone-53` | `39.4 39.7% 52.5%` | 2 |
| `#54508A` | `--violet` | `244.1 26.6% 42.7%` | 2 |
| `#CFCFCF` | `--grey-81` | `0 0% 81%` | 1 |
| `#17803D` | `--green-30` | `141.7 69.5% 29.6%` | 1 |
| `#55554F` | `--grey-32` | `60 3.7% 32.2%` | 1 |
| `#B4B4AE` | `--grey-69` | `60 3.8% 69.4%` | 1 |
| `#C9A44C` | `--gold-detail` | `42.2 53.6% 54.3%` | 1 |
| `#7A5E1E` | `--gold-deep` | `41.7 60.5% 29.8%` | 1 |
| `#E7CF9E` | `--gold-lift` | `40.3 60.3% 76.3%` | 1 |
| `#F7F1E0` | `--gold-soft` | `44.3 59% 92.4%` | 1 |
| `#0B0908` | `--ink-warm` | `20 15.8% 3.7%` | 1 |
| `#F7F2EA` | `--ivory-warm` | `36.9 44.8% 94.3%` | 1 |
| `#26262C` | `--surface-smoke` | `240 7% 16%` | 1 |
| `#1F7449` | `--ok` | `149.6 57.8% 28.8%` | 1 |
| `#E8F2EC` | `--ok-bg` | `144 28% 93%` | 1 |
| `#CBE1D4` | `--ok-border` | `145 27% 84%` | 1 |
| `#33556B` | `--info` | `204 35% 31%` | 1 |
| `#EBF1F5` | `--info-bg` | `204 33% 94%` | 1 |
| `#D3E0E9` | `--info-border` | `205 33% 87%` | 1 |
| `#8A6012` | `--amber` | `39 76.9% 30.6%` | 1 |
| `#F7EFDD` | `--amber-bg` | `41.5 61.9% 91.8%` | 1 |
| `#E9DBB8` | `--amber-border` | `42.9 52.7% 81.8%` | 1 |
| `#F7E9E7` | `--danger-bg` | `7.5 50% 93.7%` | 1 |
| `#ECCDC8` | `--danger-border` | `8.3 48.6% 85.5%` | 1 |
| `#1A2C44` | `--navy-hover` | `214.3 44.7% 18.4%` | 1 |
| `#F59E0B` | `--amber-bright` | `37.7 92.1% 50.2%` | 1 |
| `#404040` | `--neutral-25` | `0 0% 25%` | 1 |
| `#B5121F` | `--primary-strong` | `355 82% 39%` | 1 |
| `#B7B7BD` | `--grey-73` | `240 4% 73%` | 1 |
| `#6B7280` | `--slate-46` | `220 9% 46%` | 1 |
| `#3A3A3A` | `--grey-23` | `0 0% 22.7%` | 1 |
| `#1A9A4F` | `--green-35` | `144.8 71.1% 35.3%` | 1 |
| `#21B25B` | `--green-41` | `144 68.7% 41.4%` | 1 |
| `#0D0D11` | `--scrim-ink-3` | `240 13% 6%` | 1 |
| `#FBF5F6` | `--blush-97` | `350 42.9% 97.3%` | 1 |
| `#7FE0A8` | `--green-69` | `145.4 61% 68.8%` | 1 |
| `#86EFAC` | `--green-73` | `141.7 76.6% 73.1%` | 1 |
| `#D6D1D1` | `--grey-83` | `0 6% 83%` | 1 |
| `#1F1F21` | `--grey-13` | `240 3.1% 12.5%` | 1 |
| `#2F2F33` | `--grey-19` | `240 4.1% 19.2%` | 1 |
| `#8A8A90` | `--grey-55` | `240 2.6% 55.3%` | 1 |
| `#FF6B78` | `--coral` | `354.7 100% 71%` | 1 |
| `#A3A39E` | `--grey-63` | `60 3% 63%` | 1 |
| `#D9D9D9` | `--grey-85` | `0 0% 85%` | 1 |
| `#171614` | `--grey-8` | `40 7% 8.4%` | 1 |
| `#4285F4` | `--google-blue` | `217.4 89% 60.8%` | 1 |
| `#34A853` | `--google-green` | `136 53% 43%` | 1 |
| `#FBBC05` | `--google-yellow` | `44.6 96.9% 50.2%` | 1 |
| `#EA4335` | `--google-red` | `4.6 81.2% 56.3%` | 1 |
| `#DDDAE9` | `--slate-88` | `252 25.4% 88.4%` | 1 |

Les canaux restants (états, voiles photo, gris colorés) suivent le même schéma ;
ils sont commentés par famille en tête de `src/app/globals.css`.

## Noms sémantiques (`:root`)

| Variable | Rôle | Dérive de |
| --- | --- | --- |
| `--background` | fond de page | `--neutral-100` |
| `--foreground` | texte principal | `--neutral-9` |
| `--muted` | texte secondaire | `--neutral-39` |
| `--primary` | rouge de marque (traits, logo, états actifs) | #E01E2D exact |
| `--accent` | or des CTA | `--gold-cta-from` |
| `--accent-dark` | or enfoncé (survol / appui) | `--gold-cta-to` |
| `--surface-dark` | navbar et cartes sombres | `--surface-charcoal` |
| `--status-rental` | pastille « En location » | `--amber-deep` |
| `--status-maintenance` | pastille « En maintenance » | `--slate-46` |

### Deux collisions de nom, tranchées en faveur du rendu

`--color-primary` (encre) et `--color-accent` (gris de survol) existaient déjà
dans le contrat shadcn/ui et sont **utilisés** (`bg-accent` : skeleton, select,
dialog). Les repeindre en rouge / or aurait changé l'interface. Donc :

| Intention | Où elle vit | Classe Tailwind |
| --- | --- | --- |
| rouge de marque | `--primary` (canal) → `--color-brand-red` | `bg-brand-red`, `text-brand-red` |
| or des CTA | `--accent` / `--accent-dark` | `bg-accent-gold`, `bg-accent-gold-dark` |
| survol neutre (shadcn) | `--color-accent` | `bg-accent`, inchangé |

## Thème sombre

`[data-theme="dark"]` redéfinit **uniquement** les intentions
(`--background`, `--foreground`, `--surface-dark`, surfaces `--color-*`).
Il n'est **jamais activé par le site** : aucune page ne pose l'attribut, et
`prefers-color-scheme` est volontairement ignoré (le clair reste le défaut).
Testé : `data-theme="dark"` sur `<html>` → fond #0A0A0A, texte #FAFAFA.

## Exclusions (couleurs littérales assumées)

| Fichier | Raison |
| --- | --- |
| `src/lib/email.ts`, `src/app/api/public/quote-pro/route.ts` | HTML d'e-mail : les clients mail (Outlook) ne résolvent pas `var()` |
| `scripts/check-contrast.mjs` | table de tokens du calcul WCAG : doit porter les valeurs exactes |
| `scripts/test/**` | assertions sur `getComputedStyle`, que le navigateur rend toujours en `rgb()` |

## Vérifications

| Contrôle | Résultat |
| --- | --- |
| Aller-retour HSL → RGB des 116 canaux | exact (0 écart) |
| Styles calculés, 4 099 éléments colorés × 7 routes | Δ ≤ 3/255, aucun au-delà |
| Captures 360 / 768 / 1280 × 7 routes | Δmax 1–2 (hors barre de progression du carrousel, animée) |
| `next build` | 42/42 pages |
| `scripts/check-contrast.mjs` | 79/79 AA |
| `node scripts/audit-colors-hex.mjs` | 0 littéral hors exclusions |
