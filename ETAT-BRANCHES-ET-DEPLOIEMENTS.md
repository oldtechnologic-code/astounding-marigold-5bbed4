# État réel des branches et des déploiements — vérifié le 21/09/2026

Contrôles effectués depuis ce dépôt : API GitHub (arbres, contenus, statuts de commit,
commentaires `vercel[bot]` décodés) + chargement effectif des URLs de production.

## Résumé en trois lignes

1. **`main` ne contient plus l'application de gestion** : depuis le PR #19 (14/09/2026 17:09) c'est
   le **site public** seul (1 commit orphelin, 100 fichiers). L'app complète est sur
   **`oldtechnologic-code-patch-1`**.
2. **L'app est bien en ligne aujourd'hui** sur `https://astounding-marigold-5bbed4.vercel.app`
   (page « Connexion interne », `/demo` fonctionnel) — mais sa build de production est **antérieure
   au PR #19**. Rien dans Git ne garantit qu'elle le reste : si un déploiement de production repart
   de `main`, c'est le **site** qui sera publié à la place de l'app.
3. 🔴 **Le mot de passe de la base Supabase est versionné** dans `.next/standalone/.env` sur les
   trois branches de l'app (détail §6 — à traiter en premier).

---

## 1. Contenu réel de chaque branche

| Branche | Contenu | Commits | `.next/` versionné | `.env` versionné |
|---|---|---|---|---|
| **`oldtechnologic-code-patch-1`** | ✅ **App de gestion à la racine** + site dans `site-public/` | 60 (tip `48ab311`, 14/09 00:48) | ⚠️ 1386 fichiers (~157 Mo) | 🔴 `.next/standalone/.env` |
| `website` | App de gestion (ancêtre de `patch-1`, sans `/demo`) | 17 (tip `0f41fdf`) | ⚠️ 1386 | 🔴 oui |
| `v0/web-architecture-analysis-13d77a95` | App de gestion (état v0) | 13 | ⚠️ 1386 | 🔴 oui |
| `main` | **Site public seul** (racine `src/` = le site) | **1** (`7314f3e`, PR #19) | non | non |
| `site-public` | Site public (branche active du site) | 128 (tip `478919e`, 20/09) | non | non |
| ancien `main` pré-PR #19 (`1a62235`) | App de gestion (même contenu que `patch-1`) | — | ⚠️ oui | 🔴 oui |

> `main` n'a plus qu'**un seul commit** : l'historique de l'app a été détaché de `main` par le
> PR #19. Il reste toutefois accessible via les branches ci-dessus et les refs de PR.

---

## 2. Ce qui est réellement servi en production (chargé et vérifié)

| URL | Réponse observée | Conclusion |
|---|---|---|
| `https://astounding-marigold-5bbed4.vercel.app` | Redirection vers `/login?from=%2F`, titre **« AHMED RED CARS — Gestion d'agence de location automobile »**, écran « Connexion interne / Accès sécurisé » | ✅ **L'application de gestion est en production ici** |
| `https://astounding-marigold-5bbed4.vercel.app/demo` | Tableau de bord complet avec données réelles : 14 véhicules, 12 clients, `RES-2026-0007`, revenus 20 532 MAD, 5 maintenances en retard (AdBlue, vignette, assurance) | ✅ La build contient `src/app/demo/page.tsx`, route qui **n'existe que sur `patch-1` / ancien `main`** (absente de `website`) → la production vient bien du **dernier état de l'app** |
| `https://ahmedredcarsma.vercel.app` | `404 DEPLOYMENT_NOT_FOUND` | Le projet `ahmedredcars.ma` n'a **aucun** déploiement de production (uniquement des previews) |
| `https://redcars.vercel.app` | `404 NOT_FOUND` | Alias de production non servi |
| `https://ahmedredcars.ma`, `https://ahmed-red-cars.ma` | Injoignables depuis l'environnement de vérification | ⚠️ À tester depuis votre navigateur (DNS/domaine personnalisé) |

**Point important** : le commit `7314f3e` (main = site) porte bien un statut
`Vercel – astounding-marigold-5bbed4 → success`, et pourtant l'alias de production sert toujours
**l'app**. Autrement dit ce déploiement n'a pas pris la place de la production (preview, ou
restauration/promotion d'une build antérieure). La situation est donc **stable en apparence mais
non garantie par Git**.

---

## 3. Projets de déploiement connectés à ce dépôt unique

Équipe Vercel `oldtechnologic-8691` — informations décodées des rapports `vercel[bot]` :

| Projet | Root Directory | Comportement observé |
|---|---|---|
| `astounding-marigold-5bbed4` | `/` (racine) | Build **toutes** les branches (main, `patch-1`, `site-public`, arena). **Alias de production = l'APP.** |
| `ahmedredcars.ma` | `/` (racine) | Build main, `patch-1`, branches arena ; **aucun** build sur la branche `site-public` (PR #56) ; pas de production sur son alias `.vercel.app` |
| `site-public` | **`site-public/`** | 🔴 **En échec sur chaque push** vers `main` et `patch-1` (ce sous-dossier n'existe pas sur ces branches) → `state=failure` permanent dans les statuts |
| `redcars` | — | Build la branche `site-public` (`success` sur `478919e`) → projet du **site** |

Côté Netlify : projet **`rediscar`** qui build aussi la branche `site-public`
(`deploy-preview-56--rediscar.netlify.app`). Le site est donc déployé **deux fois** (Vercel
`redcars` + Netlify `rediscar`).

---

## 4. Le risque concret si la production part de `main`

- `main` = le **site**. Tout déploiement de production déclenché depuis `main` (push sur main,
  bouton **Redeploy**, ajout d'une variable d'environnement, promotion manuelle) publiera le
  **site public** sur l'URL de l'app : plus de `/login`, plus de `/api/dashboard`,
  `/api/vehicles`, `/api/reservations` → **l'application disparaît pour vos agents**, et les
  éventuels liens/bookmarks renvoient le site.
- Symétriquement, le projet `site-public` (Root Directory `site-public/`) échoue à chaque push
  sur `main`/`patch-1` : bruit permanent, et risque de confondre « build en échec » avec un vrai
  problème.

---

## 5. Décision à prendre — trois options

### Option 1 (recommandée, 2 minutes, réversible)
Vercel → projet qui sert l'app (`astounding-marigold-5bbed4`, et `ahmedredcars.ma` s'il est
utilisé) → **Settings → Git → Production Branch** = **`oldtechnologic-code-patch-1`**.
Ensuite : appliquer le correctif photo sur cette branche → `git push` → la production se met à
jour normalement. Le site garde son propre projet (`redcars` ou Netlify `rediscar`) sur la branche
`site-public`.

**Automatisé** — une commande fait la partie Git (clone de la branche app, application du patch,
vérifications, branche de correctif + PR, ou push direct), puis affiche la checklist Vercel /
mot de passe :

```bash
bash correctif-app-import-photo/appliquer-sur-app.sh --dry-run          # contrôle à blanc
bash correctif-app-import-photo/appliquer-sur-app.sh                    # branche + PR
bash correctif-app-import-photo/appliquer-sur-app.sh --direct --nettoyer-next
```

Le réglage **Production Branch** dans Vercel et la **rotation du mot de passe** Supabase (§6)
restent nécessairement manuels : ce sont vos comptes.

### Option 2 (si vous voulez que `main` redevienne l'app, comme le documentait `DEPLOY.md`)
```bash
git clone https://github.com/oldtechnologic-code/astounding-marigold-5bbed4.git repo && cd repo
git checkout main
git push origin main:refs/heads/backup/main-site-2026-09-21   # sauvegarde du site sur main
git rm -rq .                                                   # vide main (le site reste sur site-public + la sauvegarde)
git checkout oldtechnologic-code-patch-1 -- .                  # restaure l'app
git commit -m "restore(app): remettre l'application de gestion sur main (écrasée par le PR #19)"
git push origin main
```
Vérifier ensuite que le projet du **site** pointe bien sur `site-public` (et non sur `main`).

### Option 3 (le plus sain à terme)
**Deux dépôts séparés** — un pour l'app de gestion, un pour le site public — avec un projet de
déploiement chacun. C'est la cause racine de toute l'ambiguïté actuelle (4 projets Vercel +
1 projet Netlify sur un seul dépôt, branches mélangées, `main` écrasée par un PR).

### Nettoyage recommandé quelle que soit l'option
- Supprimer ou repointer le projet Vercel **`site-public`** (Root Directory `site-public/`) : il
  échoue sur chaque push.
- Trancher entre Vercel **`redcars`** et Netlify **`rediscar`** pour le site, et couper l'autre.
- Retirer `.next/` du versionnage sur les branches de l'app (157 Mo) :
  ```bash
  git checkout oldtechnologic-code-patch-1
  git rm -r --cached .next && git commit -m "chore: déversionner .next (157 Mo, contient une copie du .env)"
  ```
  Le `.gitignore` l'ignore déjà — mais les fichiers déjà suivis restent versionnés tant qu'on ne
  fait pas `git rm --cached`.

---

## 6. 🔴 Secret exposé — à traiter avant tout le reste

**Fichier** : `.next/standalone/.env`, versionné sur `oldtechnologic-code-patch-1`, `website` et
`v0/web-architecture-analysis-13d77a95` (absent de `main` et `site-public`).

**Contenu vérifié** (valeurs non reproduites ici) : 2 lignes —
`DATABASE_URL` et `DIRECT_URL`, chacune une chaîne de connexion Supabase complète
(`postgresql://…@…pooler.supabase.com…`), donc **avec le mot de passe de la base**. C'est
exactement ce que le `.gitignore` de l'app dénonçait déjà dans son commentaire :
*« Artefacts de build committés par erreur : ils contiennent une copie du .env (donc le mot de
passe de la base). »*

Cette base est **partagée** : l'app de gestion **et** le site public y écrivent (réservations,
clients, audit). Toute personne ayant accès au dépôt — ou un token qui fuit — peut lire et écrire
dans la base de production.

**Actions, dans l'ordre**

1. **Faire tourner le mot de passe maintenant** : Supabase → *Settings → Database → Reset database
   password*. C'est la seule action qui annule réellement l'exposition.
2. Mettre à jour le nouveau mot de passe partout : variables Vercel des projets de l'app **et** du
   site (`DATABASE_URL`, `DIRECT_URL`), Netlify le cas échéant, `.env` locaux, cron, puis
   redéployer.
3. `git rm -r --cached .next` sur les branches de l'app (commande au §5) pour stopper l'hémorragie.
4. Purger l'historique (`git filter-repo` ou BFG) sur les branches concernées — **après** la
   rotation : purger sans tourner le mot de passe ne protège de rien.
5. Vérifier les accès au dépôt (collaborateurs, applications GitHub installées, forks) et les
   journaux Supabase (connexions inhabituelles depuis le 10/09).

---

## 7. Rappel — correctif « import photo » en attente

Le correctif du bug caméra (objet de la demande initiale) est prêt et vérifié dans
[`correctif-app-import-photo/`](./correctif-app-import-photo/README.md) ; il s'applique sur
**`oldtechnologic-code-patch-1`** (les chemins du patch sont ceux de la racine de l'app). Une fois
l'option 1 ou 2 choisie ci-dessus, le pousser déclenchera un déploiement de production cohérent.
