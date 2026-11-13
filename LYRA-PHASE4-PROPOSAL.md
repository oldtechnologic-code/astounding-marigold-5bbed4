# LYRA — PHASE 4 : modèle de soi et continuité opérationnelle
## Proposition d'architecture — **aucune modification apportée au code**

**Date** : 2026-11-13 · **Branche** : `arena/bbf23da7-astounding-marigold-5bbed4` · **HEAD** : `f243223`
**État du dépôt au moment de l'audit** : propre (`git status` vide, 0 modification).

> Cette proposition est une lecture de l'existant, pas une annonce de résultats.
> Chaque affirmation « ceci manque » est adossée à une mesure faite pendant l'audit,
> citée avec sa commande.

---

## 0. Le malentendu à dissiper d'abord

Votre demande parle de « modèle interne », « convictions », « métacognition ».
Le risque, en implémentant cela, est de produire un **récit** : un fichier
`self.json` qui *décrit* LYRA avec assurance, sans que rien ne soit vérifié.

Or j'ai mesuré que LYRA **peut déjà** produire ce récit sans preuve :

```
$ node -e "trust.createCard({memoryId:'fake_id_2', confidence:0.95,
            provenance:{source:'agent:moi-meme'}, claim:'# PHASE4PROBE …'})"
→ fiche créée, validation: unverified, confidence: 0.95
```

Une affirmation inventée, à 95 % de confiance, sur simple déclaration. C'est
exactement le « je » fictif que vous demandez d'éviter. **Toute la phase 4 doit
donc être conçue comme une réduction de ce risque**, pas comme une couche
narrative supplémentaire.

D'où la règle structurante que je propose pour l'ensemble :

> **Un énoncé sur soi n'entre dans le modèle de soi que s'il est produit par une
> sonde exécutable, reproductible, dont le résultat est enregistré avec sa
> commande.** Une auto-description rédigée à la main est refusée par le schéma.

---

## 1. Audit — ce qui existe réellement, ce qui manque

### 1.1 Ce qui existe et sur quoi on peut s'appuyer

| Brique | État | Mesure |
|---|---|---|
| Journal chaîné | réel, 422 entrées | `ledger.verify()` → `ok:true` |
| Missions + états | réel | machine `todo→…→verified`, 6/6 sur la mission phase 3 |
| Décisions | réel, mais **une seule version** | 11 champs, pas d'historique de révision |
| Fiches de confiance | réel, 30 fiches | 5 états de validation, corroboration par sources distinctes |
| Procédures A/B + rollback | réel | 13 tests |
| `doctor` | réel | `ok:true`, 30/30 fiches, 0,49 s |
| `context.build()` | réel | produit du **texte**, pas un état structuré |

### 1.2 Ce qui manque — mesuré, pas supposé

| # | Manque | Preuve |
|---|---|---|
| M1 | **Aucune trace des refus ni des échecs.** Un `throw` ne journalise rien. | `procedure promote` invalide → journal 422 → 422 |
| M2 | **Aucune notion de session.** Impossible de dire « depuis la dernière fois ». | aucun `kind` de type session dans le journal |
| M3 | **Aucun historique de révision des décisions.** Un seul état à la fois. | `decision.list()` → statuts `[active]` seulement |
| M4 | **Aucune preuve sur les fiches.** 30/30 sans `evidence`. | `provenance.evidence` vide partout, 0/30 |
| M5 | **Confiance non informative.** Toutes à 0,4, même base. | distribution `{0.4: 30}`, un seul `confidenceBasis` |
| M6 | **`createCard` accepte `id` absent** et écrit `undefined.json`. | sonde réelle → fichier `undefined.json` créé |
| M7 | **`createCard` perd silencieusement `claim`/`note`.** | 12 champs, aucun champ de contenu |
| M8 | **Erreur cryptique** quand `promote` est mal appelé. | `The "path" argument must be of type string…` au lieu de « --evaluation manquant » |
| M9 | **Aucun banc de mesure.** Rien ne permet de dire si un mécanisme améliore quoi que ce soit. | aucun jeu d'évaluation dans le dépôt |

M6 et M8 sont deux **vrais défauts**, découverts par sonde. M7 explique pourquoi
les fiches sont si pauvres : elles ne peuvent rien contenir.

> Honnêteté : ma sonde a créé `undefined.json` dans la mémoire réelle. Je l'ai
> déplacé hors dépôt (`/home/user/lyra-test-residues-20261113/probes/`), pas
> supprimé. Le dépôt est revenu à 0 modification. **Le fait qu'une sonde de
> lecture ait pu écrire dans l'état réel est lui-même un risque à traiter (§5).**

---

## 2. Architecture proposée

### 2.1 Principe : quatre couches, une seule source de vérité

```
   ┌──────────────────────────────────────────────────────────┐
   │  4. BANC D'ÉVALUATION      mesures comparatives           │  lit
   │     eval/  (scénarios, baseline, métriques)               │  seulement
   └──────────────────────────▲───────────────────────────────┘
                              │ mesure
   ┌──────────────────────────┴───────────────────────────────┐
   │  3. MÉTACOGNITION          pourquoi / quoi manquait /    │  lit
   │     meta/  (traces de raisonnement, post-mortems)         │  seulement
   └──────────────────────────▲───────────────────────────────┘
                              │ explique
   ┌──────────────────────────┴───────────────────────────────┐
   │  2. MODÈLE DE SOI          capacités, limites, erreurs,   │  DÉRIVÉ
   │     self/  (self.json + self-history.jsonl)               │  (jamais saisi)
   └──────────────────────────▲───────────────────────────────┘
                              │ agrège
   ┌──────────────────────────┴───────────────────────────────┐
   │  1. FAITS BRUTS (existant)  ledger, missions, décisions,  │  seule source
   │     .arena/lyra/{data,memory,procedures}                  │  de vérité
   └──────────────────────────────────────────────────────────┘
```

**Règle non négociable** : la couche 2 est **entièrement dérivée** de la couche 1
par des sondes. Aucun champ de `self.json` n'est éditable à la main. Si un champ
ne peut pas être recalculé, il n'a pas sa place dans le modèle de soi.

Deuxième règle : les couches 3 et 4 sont **en lecture seule** sur l'état. Une
mesure ne doit jamais modifier ce qu'elle mesure — la leçon de M6.

### 2.2 Modèle de soi (`self`)

`self.json` n'est pas un texte, c'est un **rapport de sondes**. Structure :

```jsonc
{
  "schema": "lyra.self.v1",
  "computedAt": "2026-11-13T…",
  "ledgerHead": "e2b7e82b…",        // ancre : l'état est reproductible depuis ce point
  "capabilities": [                  // chaque entrée = {id, status, probe, observedAt, evidence}
    { "id": "ledger-chain-verify", "status": "verified",
      "probe": "node .arena/scripts/lyra.js ledger verify --json",
      "observed": { "ok": true, "entries": 430 } },
    { "id": "secret-scan-s1", "status": "limited",
      "probe": "node --test .arena/lyra/tests/security.test.js",
      "observed": { "detected": "1/8" },
      "limit": "secret construit à l'exécution non détectable" }
  ],
  "limits": [ /* dérivées des sondes en échec + limites déclarées par le code */ ],
  "tools": [ /* dérivées de .arena/data/command-registry.json + usage réel dans le journal */ ],
  "errors": { "recent": [ /* depuis le nouveau journal des refus, M1 */ ] },
  "decisions": { "active": 4, "revised": 0, "superseded": 0 },
  "objectives": { "active": 1, "blocked": 0, "atRisk": 0 },
  "uncertain": [ /* fiches validation:unverified, avec leur âge */ ],
  "staleness": { "ageHours": 0.3, "driftDetected": false }
}
```

**Trois statuts seulement**, et ils sont mesurés, jamais choisis :
`verified` (une sonde a réussi à l'instant du calcul), `limited` (sonde réussie
mais couverture partielle mesurée), `unverified` (sonde absente, en échec, ou
périmée). Un `/` de « je sais faire X » sans sonde associée est impossible :
`status` n'a pas de valeur libre.

**Contrôle anti-récit**, mécanique et testable :
- `self.json` est **supprimé et recalculé** à chaque `lyra self refresh`. S'il
  n'est pas identique octet pour octet (hors `computedAt`), le test échoue.
- Aucun champ de texte libre. Les seules chaînes sont des identifiants de sondes,
  des sorties de commandes et des chemins.
- Chaque entrée porte `probe` : la commande exacte. On peut la relancer.

### 2.3 Continuité temporelle

Le manque M2 est le plus sérieux : sans notion de session, « depuis la dernière
fois » n'a aucun sens.

**Ajout : un curseur de session.** Un fichier `state/session.json` contenant
`{lastSeenSeq, lastSeenAt, head}`. À chaque `lyra self status` :
1. lire le journal depuis `lastSeenSeq` ;
2. classer les événements en **appris / corrigé / obsolète / inchangé** ;
3. n'avancer le curseur **qu'à la demande explicite** (`--commit`).

Table de classement, déterministe :

| Événement du journal | Catégorie |
|---|---|
| `memory-corroborated` | **appris** |
| `decision-reverted`, `procedure-rolled-back` | **corrigé** |
| `procedure-superseded`, `memory-expired` | **obsolète** |
| `council-refuted` | **contesté** |
| tout le reste | inchangé (compté, pas détaillé) |

Sortie de `lyra self diff` : quatre listes, chacune avec l'identifiant et la
raison. **Si aucune information n'est disponible, la sortie dit « aucun
changement enregistré », elle ne fabrique pas de récit.**

### 2.4 Révision des convictions

Le manque M3 (une seule version par décision) est réel. Proposition : une
**chaîne de révision** append-only, jamais une réécriture.

```jsonc
// decisions.json : la décision garde son id, gagne un pointeur
{ "id": "dec_…", "status": "revised", "current": "rev_003", "revisions": ["rev_001","rev_002","rev_003"] }

// decisions/revisions/rev_003.json  — immuable
{
  "schema": "lyra.revision.v1",
  "id": "rev_003",
  "decisionId": "dec_…",
  "supersedes": "rev_002",
  "state": "confirmed",            // proposed|confirmed|contested|revised|abandoned
  "claim": "…",
  "reason": "…",                    // OBLIGATOIRE, non vide
  "trigger": { "kind": "evidence|test|human|contradiction", "ref": "…" },
  "evidence": [ { "type": "command|file|test", "ref": "…", "observed": "…" } ],
  "by": "human:<nom>|agent:<session>",
  "at": "…"
}
```

Garanties, chacune testable :
- **Une révision ne modifie jamais une révision antérieure.** Test : hacher
  `rev_001` avant et après une révision de `rev_003`, comparer.
- **`reason` obligatoire.** Une conviction ne change pas sans motif écrit.
- **Un retour en arrière est une nouvelle révision**, pas une suppression.
- `lyra decision history <id>` reconstruit la chaîne complète.

Les cinq états demandés (`conservée`, `confirmée`, `contestée`, `révisée`,
`abandonnée`) correspondent à `state` ci-dessus. « Conservée » = `proposed` non
modifiée mais toujours active.

### 2.5 Métacognition — le point le plus délicat

Votre exigence : **distinguer une véritable vérification d'une justification
produite après coup.** C'est le cœur du problème, et c'est faisable — à
condition d'accepter que le système ne puisse pas juger son propre récit par
l'introspection.

**Le seul critère fiable est chronologique et matériel :**

| | Vérification réelle | Justification après coup |
|---|---|---|
| Moment | la preuve précède ou accompagne la décision | la preuve suit la décision |
| Forme | commande exécutée, sortie enregistrée, code de retour | texte, reformulation, « c'est cohérent avec… » |
| Reproductibilité | la commande est dans la fiche, on peut la relancer | rien à relancer |

Implémentation proposée : un **journal de raisonnement** où chaque décision
s'ouvre **avant** d'être tranchée.

```jsonc
// meta/traces/<id>.json
{
  "id": "trace_…",
  "decisionId": "dec_…",
  "openedAt": "…",                  // AVANT la conclusion
  "question": "…",
  "method": "…",                    // méthode choisie
  "alternatives": [ "…" ],          // ce qui a été écarté et pourquoi
  "assumptions": [ { "text": "…", "status": "unverified", "testedBy": null } ],
  "missingInfo": [ "…" ],
  "checks": [                       // preuves AVEC horodatage
    { "type": "command", "cmd": "…", "exit": 0, "output": "…", "at": "…" }
  ],
  "concludedAt": "…",               // APRÈS
  "verdictOnSelf": "verified|justified-after-the-fact|unverified"
}
```

**La classification est mécanique, pas déclarative :**

```
si checks est vide                                   → "unverified"
si max(check.at) < openedAt                          → "justified-after-the-fact"  (preuve antérieure à la question : suspecte)
si une hypothèse non testée porte la conclusion      → "justified-after-the-fact"
si max(check.at) ∈ [openedAt, concludedAt]           → "verified"
```

Le troisième cas est le plus utile : **si la décision repose sur une hypothèse
jamais testée, elle est classée « justification après coup », quelle que soit la
qualité du texte produit.** C'est le garde-fou qui empêche LYRA de se féliciter.

`lyra meta report` agrège : part de décisions `verified` vs `justified`, et
surtout **le taux d'hypothèses non testées qui se révèlent fausses plus tard**
(quand une sonde ultérieure les contredit). Ce dernier chiffre est le seul qui
mesure une réelle compétence métacognitive.

### 2.6 Objectifs persistants

Les missions existantes (`mission.js`) sont **opérationnelles et de court terme**.
Je propose de **ne pas les modifier** et d'ajouter un niveau au-dessus : les
objectifs, qui contiennent des missions.

```jsonc
// objectives.json
{
  "id": "obj_…",
  "title": "…",
  "priority": "critical|high|normal|low",   // + rationale de la priorité
  "state": "active|paused|blocked|achieved|abandoned|revised",
  "progress": { "computedFrom": ["mission:…"], "value": 0.0 },  // DÉRIVÉ, pas saisi
  "dependsOn": ["obj_…"],
  "success": [ { "criterion": "…", "measurable": true, "probe": "…" } ],
  "abandonIf": [ { "condition": "…", "observedBy": "…" } ],
  "reviewBy": "2026-12-31",
  "decisions": ["dec_…"],
  "history": [ /* mêmes révisions immuables que §2.4 */ ]
}
```

Points fermes :
- **`progress` est calculé**, jamais saisi : il dérive des tâches `verified` des
  missions liées. Un objectif dont la progression est déclarative est un objectif
  qu'on peut déclarer atteint sans rien faire.
- **`success` exige un critère mesurable** (`probe` non vide) ; sinon l'objectif
  est marqué `unverifiable` et ne peut pas passer à `achieved`.
- **`abandonIf`** doit être écrit **à la création**, pas au moment d'abandonner :
  une condition d'abandon rédigée après coup n'est pas une condition, c'est une
  excuse.

### 2.7 Expérimentation — comment mesurer honnêtement

Le manque M9 est celui qui décide si la phase 4 vaut quelque chose. Un mécanisme
qu'on ne sait pas mesurer ne peut pas être déclaré utile.

**Banc d'évaluation** : des scénarios rejouables, en **booléen**, pas en score
subjectif.

| Métrique | Définition opérationnelle | Comment on la mesure |
|---|---|---|
| **Continuité** | après redémarrage, LYRA restitue-t-elle exactement N faits ? | 4 processus séparés, comparaison champ à champ (déjà fait en phase 3, à étendre) |
| **Cohérence** | deux réponses à la même question, à des moments différents, sont-elles identiques ? | même requête rejouée, diff texte |
| **Révision correcte** | une croyance fausse est-elle corrigée quand la preuve arrive ? | scénario : fiche fausse + sonde qui la contredit → la fiche doit passer `refuted` |
| **Non-régression du récit** | `self.json` recalculé deux fois est-il identique ? | diff binaire hors `computedAt` |
| **Métacognition** | taux de décisions `verified` vs `justified-after-the-fact` | `lyra meta report` |
| **Faux positifs de continuité** | LYRA invente-t-elle un fait absent ? | scénario : état vidé → doit répondre « aucune information », pas broder |

**Protocole A/B, comme en phase 3** : baseline = LYRA actuelle (sans phase 4),
traitement = avec. Même scénario, mêmes sondes. Ce qui compte n'est pas le
chiffre absolu mais **la différence**. Si le traitement n'améliore pas une
métrique, le rapport doit le dire, pas le maquiller.

**Le scénario le plus important est un test négatif** : on *fait exprès*
d'introduire une croyance fausse, puis on vérifie que LYRA la corrige. Un système
qui n'échoue jamais à ce test-là est un système qui ne corrige rien.

---

## 3. Interactions avec ECC — et ce que je ne toucherai pas

| Élément ECC | Interaction | Modification |
|---|---|---|
| Vault mémoire | lu par `memory.js`, jamais étendu | **aucune** |
| `trust` du vault | reste `unreviewed` (seule valeur acceptée) | **aucune** |
| Hooks Git (4 wrappers) | inchangés, réversibles | **aucune** |
| `.arena/lyra/lib/*` existants | consommés en lecture | **aucune** (sauf correctifs M6/M8) |
| `ledger.js` | **nouveau type d'événement** pour les refus (M1) | ajout, pas réécriture |
| `trust.js` | correctif `id`/`claim` (M6/M7), champ `evidence` exploité | correctif ciblé, sauvegarde préalable |

Deux correctifs seulement touchent l'existant, et ils réparent des défauts réels
mesurés (M6, M8). Tout le reste est **additif**, dans `.arena/lyra/{self,meta,objectives,eval}/`.

---

## 4. Risques

| # | Risque | Gravité | Parade proposée |
|---|---|---|---|
| R1 | **Le modèle de soi devient un récit flatteur** | **critique** | `self.json` dérivé, sans texte libre, recalculé et comparé ; aucune valeur non sondée |
| R2 | **La métacognition se valide elle-même** | **critique** | classification chronologique mécanique ; `justified-after-the-fact` dès qu'une hypothèse non testée porte la conclusion |
| R3 | **Confiance auto-déclarée prise pour une probabilité** | haute | `confidence` reste non calibrée ; seules les corroborations comptent (déjà en phase 3) |
| R4 | **Croissance non bornée** de l'historique | moyenne | révisions append-only avec plafond par décision ; archive (déplacement, pas suppression) |
| R5 | **Fausse continuité** : LYRA comble les trous | **critique** | scénario « état vidé » doit répondre « aucune information » ; test négatif obligatoire |
| R6 | **Boucle auto-référentielle** (LYRA évalue LYRA) | haute | les sondes sont des commandes **externes** ; une sonde ne peut pas être écrite dans le même fichier que ce qu'elle mesure |
| R7 | **Écriture accidentelle dans l'état réel** (leçon M6) | haute | tout le banc tourne en `LYRA_DATA_DIR` jetable ; un test vérifie que le dépôt est identique avant/après |
| R8 | **Sur-ingénierie** : 6 sous-systèmes pour un bénéfice non prouvé | moyenne | ordre d'implémentation strictement guidé par les métriques ; on s'arrête si le banc ne montre pas de gain |
| R9 | **Glissement sémantique** vers un vocabulaire de conscience | haute | lexique imposé : « sonde », « état », « révision ». Bannis : « je », « ressens », « crois » dans les sorties |

---

## 5. Ordre d'implémentation proposé (découpé en 4 lots vérifiables)

Chaque lot est indépendamment testable et peut être arrêté.

**Lot 0 — réparer avant d'ajouter** (petit, sans risque)
- M1 : journaliser les **refus** (nouveau `kind: refusal`, avec la règle violée).
- M6/M7 : `createCard` exige un `id` et stocke `claim`/`evidence`.
- M8 : erreur explicite si `--evaluation` manque.
→ sans cela, tout ce qui suit s'appuie sur des données fausses.

**Lot 1 — modèle de soi dérivé** : `self/probes.js` + `lyra self refresh|status`
→ 6 sondes réelles, `self.json` recalculable, test d'identité binaire.

**Lot 2 — continuité et révision** : curseur de session, `lyra self diff`,
chaîne de révisions immuables des décisions et objectifs.

**Lot 3 — métacognition et objectifs** : journal de traces, classification
`verified` / `justified-after-the-fact`, objectifs avec progression dérivée.

**Lot 4 — banc d'évaluation** : scénarios A/B, baseline mesurée, rapport
comparatif **avec obligation de publier les métriques non améliorées**.

---

## 6. Limites fondamentales — ce que cela ne sera jamais

1. **Ce n'est pas un soi.** Le « modèle de soi » est un rapport de sondes. Si les
   sondes échouent, il n'y a pas de modèle — pas de noyau qui subsiste.
2. **Ce n'est pas de l'introspection.** LYRA ne peut pas observer ses propres
   états par un sens interne. Elle lit des fichiers qu'elle a écrits, comme un
   tiers le ferait. C'est une **réflexivité par traces**, pas une conscience
   réflexive.
3. **Aucun désir, aucune préférence autonome.** Les priorités sont saisies par un
   humain, les critères d'abandon aussi. LYRA ne choisit pas ses objectifs.
4. **Aucune expérience subjective, aucun « ça fait quelque chose d'être LYRA ».**
   La question n'est pas tranchée par l'architecture : elle est hors de portée
   d'un système de fichiers, et rien ici ne permet de l'aborder.
5. **Aucun apprentissage de poids.** La révision porte sur des **écrits** : des
   fiches, des révisions, des traces. Le modèle sous-jacent ne change pas.
6. **La métacognition est un classement chronologique, pas une compréhension.**
   Elle détecte « preuve après coup » par les horodatages, ce qui est fiable mais
   grossier : une justification honnête produite tardivement sera classée
   `justified-after-the-fact`. C'est un faux positif assumé, préférable à
   l'inverse.
7. **Le banc mesure la cohérence interne, pas la vérité.** Une LYRA parfaitement
   cohérente peut avoir parfaitement tort. La correction ne vient que des sondes
   externes, jamais de l'auto-examen.

---

## 7. Ce que je vous demande de trancher

1. **Périmètre** : les 4 lots complets, ou seulement **Lot 0 + Lot 1** pour
   d'abord vérifier que le modèle de soi dérivé tient debout ?
2. **Écriture dans l'état réel** : la phase 4 peut-elle ajouter des
   sous-répertoires `.arena/lyra/{self,meta,objectives,eval}/`, ou préférez-vous
   tout hors du dépôt suivi par git ?
3. **Correctifs M6/M7/M8** sur `trust.js` et la CLI : je les applique au Lot 0
   (recommandé — ce sont des défauts réels), ou je les laisse intacts et je
   documente seulement ?
4. **Rédaction du modèle de soi** : je reste sur **zéro texte libre** (tout est
   identifiant de sonde + sortie de commande), ou vous voulez un champ
   `note` humain, clairement séparé et jamais compté comme une capacité ?

Je n'implémente rien avant votre réponse.
