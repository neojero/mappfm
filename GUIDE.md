# Carte interactive Grand Est – Guide pas à pas

## 1. Objectif

Afficher une image fixe de la région Grand Est. Au clic sur un point, une modale affiche :

- l'adresse du lieu ;
- le(s) Responsable(s) de Formation ;
- le(s) Assistant(e)s de Formation ;
- les Formateurs accompagnateurs ;
- les Formateurs métiers.

Pour chaque personne : **prénom, nom, email** (cliquable).

À droite de la carte, une colonne liste les **formations proposées** : le trigramme (3 lettres) suivi du nom complet, **regroupées par type de métier** (tertiaire, informatique, commerce vente, insertion formation, tourisme, pôle tech), chaque type ayant sa couleur de la charte.

## 2. Structure du projet

```
carte-grand-est/
├── index.html                 ← la page (structure)
├── style.css                  ← l'apparence
├── script.js                  ← le comportement
├── lieux.json                 ← les données des lieux (17 lieux, personnes fictives)
├── formations.json            ← la liste des formations (16 exemples fictifs)
├── types.json                 ← les types de métiers : nom, couleur, ordre d'affichage
├── CartePFM.png               ← l'image de fond
├── outil-reperage.html        ← outil pour relever les coordonnées (non publié)
├── scripts/
│   └── verifier-lieux.js      ← contrôle automatique de lieux.json
├── .github/workflows/
│   └── deploy.yml             ← pipeline CI/CD vers GitHub Pages
├── .gitignore
└── README.md
```

**Principe à retenir : séparer structure (HTML), apparence (CSS), comportement (JS) et données (JSON).** Pour ajouter un lieu ou une personne, on ne touche qu'au JSON.

## 3. Lancer le projet

Le navigateur bloque `fetch()` sur les fichiers ouverts en double-clic (`file://`). Il faut un serveur local :

- **VS Code** : extension *Live Server*, puis « Go Live ».
- **Ou Python** (dans le dossier du projet) : `python3 -m http.server 8000`, puis ouvrir `http://localhost:8000`.

## 4. Le format des données

Chaque lieu contient **4 listes**, une par rôle. Une liste peut contenir 1 ou plusieurs personnes (c'est le cas de l'assistance de formation), ou être vide.

```json
{
  "id": "metz",
  "nom": "Metz",
  "type": "principal",
  "x": 60.9,
  "y": 35.1,
  "adresse": "3 rue Exemple, 57000 Metz",
  "responsablesFormation": [
    { "prenom": "Claire", "nom": "LEFEBVRE", "email": "claire.lefebvre@exemple.fr" }
  ],
  "assistancesFormation": [
    { "prenom": "Anaïs", "nom": "MICHEL", "email": "anais.michel@exemple.fr" }
  ],
  "formateursAccompagnateurs": [
    { "prenom": "Louis", "nom": "GARCIA", "email": "louis.garcia@exemple.fr" },
    { "prenom": "Emma", "nom": "DAVID", "email": "emma.david@exemple.fr" }
  ],
  "formateursMetiers": []
}
```

**Pourquoi des listes partout, même pour une seule personne ?** Le code est le même pour tous les lieux : si Metz a demain deux responsables, on ajoute une ligne dans le JSON et rien d'autre.

**Pourquoi prénom et nom séparés ?** On pourra trier par nom ou changer l'affichage (« Prénom NOM » ou « NOM Prénom ») sans retoucher les données.

**Règles JSON à ne pas oublier :**

- une virgule entre chaque élément, **jamais après le dernier** ;
- guillemets doubles uniquement ;
- les clés doivent être écrites exactement comme dans les autres lieux (`responsablesFormation`, etc.).

## 5. Comment ça marche

### 5.1 Les coordonnées en pourcentages
`x` (depuis la gauche) et `y` (depuis le haut), en % de la taille de l'image. Si l'image est réduite sur mobile, les points restent au bon endroit.

### 5.2 Le positionnement CSS
- `.carte { position: relative }` : le conteneur sert de repère.
- `.point { position: absolute }` : chaque bouton se place par rapport à ce repère.
- `transform: translate(-50%, -50%)` : centre le bouton sur le point.

### 5.3 Le JavaScript

1. `fetch("lieux.json")` charge les données.
2. `creerPoint(lieu)` crée un `<button>` par lieu.
3. Au clic, `ouvrirModale(lieu)` remplit l'adresse puis parcourt le tableau `ROLES`.
4. Pour chaque rôle non vide, `creerBlocRole()` fabrique un titre et une liste de personnes.
5. `modale.showModal()` affiche la modale (Échap la ferme nativement).

### 5.4 Le tableau `ROLES` (la partie à retenir)

```js
const ROLES = [
  { cle: "responsablesFormation", singulier: "Responsable de Formation", pluriel: "Responsables de Formation" },
  ...
];
```

C'est le principe **DRY** (*Don't Repeat Yourself*) : au lieu d'écrire 4 fois le même code, on décrit les rôles dans un tableau et **une seule fonction** s'occupe de tous. Ajouter un rôle = ajouter une ligne ici et un champ dans le JSON.

Le titre passe au pluriel automatiquement quand la liste contient plus d'une personne.

## 6. Ajouter un lieu

1. Ouvrir `outil-reperage.html` (via le serveur local).
2. Cliquer au centre de la feuille du lieu, puis copier `x` et `y`.
3. Copier un lieu existant dans `lieux.json`, changer `id`, `nom`, coordonnées, adresse et personnes.

> Les coordonnées des 17 lieux ont été **mesurées automatiquement** sur l'image (détection des feuilles par leur couleur) puis contrôlées visuellement. Elles sont précises à environ 0,1 %. Si tu remplaces `CartePFM.png` par une autre image, il faudra les relever à nouveau avec l'outil de repérage.

## 6bis. Les 17 lieux et leur type

| Type | Lieux |
|---|---|
| `principal` (feuille vert foncé) | Charleville, Reims, Verdun, Thionville, Metz, Saint-Avold, Nancy, Strasbourg, Saint-Dizier, Troyes, Colmar, Remiremont, Mulhouse |
| `secondaire` (feuille vert clair) | Rethel, Pompey, Saint-Dié, Épinal |

> **Hypothèse à confirmer** : j'ai appelé `principal` / `secondaire` les deux styles de feuilles, faute de connaître leur vrai sens. Ce champ n'est pas encore utilisé à l'affichage : si les noms ne conviennent pas, une simple recherche-remplacement dans `lieux.json` et dans `verifier-lieux.js` (`TYPES_VALIDES`) suffit.

## 6ter. La liste des formations et la mise en page 80 % / 20 %

### Les données : `formations.json`

```json
[
  { "trigramme": "DWM", "nom": "Développeur web et web mobile", "type": "informatique" },
  { "trigramme": "SAD", "nom": "Secrétaire assistant médico-social", "type": "tertiaire" }
]
```

- Le **trigramme** : exactement 3 lettres majuscules sans accent, **unique**.
- Le **nom** : texte complet, non vide, unique.
- Le **type** : l'`id` d'un type défini dans `types.json` (voir ci-dessous).
- L'ordre dans le fichier n'a pas d'importance : le site **trie par trigramme** dans chaque groupe.
- Les 16 formations actuelles sont des **exemples fictifs** à remplacer.

### Les types de métiers : `types.json`

```json
[
  { "id": "tertiaire",    "libelle": "Tertiaire",    "couleur": "framboise", "texte": "blanc" },
  { "id": "informatique", "libelle": "Informatique", "couleur": "terre",     "texte": "noir"  }
]
```

| Champ | Rôle |
|---|---|
| `id` | Identifiant utilisé par `formations.json` (minuscules, sans accent, tirets) |
| `libelle` | Nom affiché dans le titre du groupe |
| `couleur` | **Nom d'une variable CSS** de la charte (`framboise` pour `--framboise`), jamais un code couleur |
| `texte` | Couleur du texte dans la pastille : `noir` ou `blanc` |

**L'ordre de `types.json` est l'ordre d'affichage.** Un type sans formation n'est pas affiché.

| Type | Couleur de la charte | Texte | Contraste |
|---|---|---|---|
| Tertiaire | Framboise écrasée `#ac145a` (la charte n'a pas de violet) | **blanc** | 7,0 |
| Informatique | Terre battue `#e35205` | noir | 5,5 |
| Commerce vente | Vert 1 `#86bc25` | noir | 9,2 |
| Insertion formation | Bleu azur `#407ec9` | noir | 5,0 |
| Tourisme | Vert 5 `#149b9d` | noir | 6,2 |
| Pôle tech | Jaune d'œuf `#ffcd00` | noir | 14,0 |

**Pourquoi un fichier séparé ?** Les types sont décrits **une seule fois**. Chaque formation y renvoie par son `id` : renommer « Pôle tech » en « Pôle technique » se fait en une ligne, sans toucher aux formations (principe DRY, comme pour `ROLES`).

**Pourquoi du texte blanc sur la framboise ?** Le noir n'y atteint que 3,0 de contraste (minimum 4,5). C'est la seule entorse à la règle « textes en noir » de la charte, et le script de vérification interdit de choisir une combinaison illisible.

**Pourquoi des titres de groupe et pas seulement des couleurs ?** Une information ne doit pas passer par la couleur seule (WCAG 1.4.1) : environ 1 homme sur 12 confond le rouge et le vert, et l'orange (informatique) comme le vert clair (commerce vente) font justement partie des couleurs confondues. Le nom du type, écrit, lève toute ambiguïté.

**Ajouter un type** : (1) si besoin, déclarer la couleur dans `:root` de `style.css`, (2) ajouter une ligne dans `types.json`, (3) lancer `node scripts/verifier-lieux.js`.

### Les deux colonnes avec CSS Grid

```css
.contenu {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 1fr);
  gap: clamp(0.5rem, 2vw, 1.5rem);
}
```

- **`4fr` et `1fr`** : l'unité `fr` répartit l'espace en « parts ». 4 parts + 1 part = 5 parts, donc 80 % / 20 %. Mesuré dans un navigateur : **80,0 % / 20,0 % à toutes les largeurs**, de 320 à 1920 px.
- **`minmax(0, …)`** : sans cela, un long mot pourrait élargir la colonne et casser le 80/20. Avec `0` comme minimum, les proportions restent exactes.
- **`clamp(0.5rem, 2vw, 1.5rem)`** : l'espace entre les colonnes diminue avec l'écran (de 1,5 rem à 0,5 rem) pour en laisser le plus possible au contenu.
- **Aucun seuil d'écran** : les deux colonnes sont côte à côte en permanence, y compris sur téléphone.

### Ce que cela implique sur petit écran

Garder un 80/20 strict sur un téléphone a un prix, que j'ai mesuré :

| Largeur | Colonne de la liste | Largeur de la carte | Formations visibles sans défiler |
|---|---|---|---|
| 390 px | 70 px | 280 px | 1 sur 9 |
| 768 px | 144 px | 577 px | 8 sur 9 |
| 1280 px | 245 px | 979 px | 9 sur 9 |

- La liste a **la hauteur de la carte** (voir ci-dessous). Plus la carte rétrécit, moins il reste de place pour la liste : elle défile davantage.
- Sous 360 px, la colonne de 20 % est trop étroite pour un confort de lecture (un texte peut déborder à 320 px).

### Les trois niveaux d'adaptation de la liste

La liste s'adapte à **la largeur de sa colonne** (*container query*) et non à celle de l'écran :

| Largeur de la colonne | Disposition |
|---|---|
| plus de 15 rem (environ 240 px) | trigramme et nom **côte à côte** |
| de 9 à 15 rem | trigramme **au-dessus** du nom, qui utilise toute la largeur |
| moins de 9 rem (environ 144 px) | texte réduit, bulle du titre masquée, **coupure des mots avec trait d'union** (`hyphens: auto`) |

### Deux techniques à retenir

**1. La liste fait la hauteur de la carte et défile dans sa colonne.** Une liste de 40 formations ne doit pas allonger toute la page. Le contenu de la colonne est donc en `position: absolute; inset: 0` : il ne peut plus agrandir la ligne, c'est la carte qui impose la hauteur. La liste reçoit `overflow-y: auto`, et `min-height: 0` (indispensable en flexbox pour que le défilement fonctionne). L'attribut `tabindex="0"` permet de la faire défiler au clavier.

**2. La liste s'adapte à SA largeur, pas à celle de l'écran** (*container query*) :

```css
.formations { container-type: inline-size; }

@container (max-width: 15rem) {
  .liste-formations li { flex-direction: column; }   /* trigramme au-dessus du nom */
}
```

Sans cela, à 1000 px, la colonne ne fait que 190 px : côte à côte, les mots étaient coupés au milieu (« développeu/r »).

### Le JavaScript

- `chargerJSON(fichier)` est réutilisée pour les trois fichiers (principe DRY). En cas d'échec, elle ajoute le **nom du fichier** à l'erreur, pour que le message affiché désigne le bon coupable.
- `creerGroupe(type, formations)` construit un groupe : un titre (bulle + nom du type) et sa liste. Il pose deux variables CSS sur le groupe, `--c` (couleur) et `--texte`, dont héritent le titre et les pastilles. **Le JavaScript ne connaît aucun code couleur** : il écrit seulement `var(--framboise)`.
- Un `Map` range chaque formation dans la liste de son type. Une formation au type inconnu n'est pas perdue : elle apparaît dans un groupe « Autres » (filet de sécurité, le script de vérification la signalerait avant).
- `Promise.allSettled` charge `lieux.json` et `formations.json` **en parallèle**. Si l'un échoue, l'autre s'affiche quand même : sans `formations.json`, la carte reste utilisable (testé).
- `[...formations].sort(...)` trie une **copie** : on ne modifie jamais les données d'origine.
- `localeCompare(…, "fr")` trie selon les règles de la langue.

## 7. Bonnes pratiques appliquées

| Pratique | Où |
|---|---|
| Données séparées du code | `lieux.json` |
| Une seule fonction pour tous les rôles (DRY) | `ROLES` + `creerBlocRole()` |
| `<button>` natif (clavier, lecteurs d'écran) | `creerPoint()` |
| `aria-label` sur chaque point | `creerPoint()` |
| `textContent` plutôt que `innerHTML` (anti-XSS) | `creerBlocRole()` |
| Emails cliquables (`mailto:`) | `creerBlocRole()` |
| Rôle vide : rien n'est affiché | `ouvrirModale()` |
| Modale qui défile si elle est longue | `dialog { overflow-y: auto }` |
| Zone tactile de 22 à 40 px, proportionnelle à la carte | `.point` |
| Focus visible au clavier (halo cobalt) | `.point:focus-visible` |
| Gestion d'erreur si un JSON ne charge pas (l'autre s'affiche) | `init()` |
| Mise en page à deux colonnes (`fr`, `clamp`, container query) | `.contenu`, `@container` |
| Liste défilable accessible au clavier | `tabindex="0"` |

## 8. Charte graphique Afpa

Source : *La charte Afpa en un coup d'œil* (Direction de la Communication, mars 2024). Tout le style est dans `style.css`.

### 8.1 Les variables CSS : une couleur, une seule définition

En tête de `style.css`, la palette est déclarée **une fois** :

```css
:root {
  --vert-1: #86bc25;   /* Pantone 368 */
  --cobalt: #004c97;
}
.bouton-fermer:hover { background: var(--vert-1); }
```

Partout ailleurs, on écrit `var(--vert-1)` et jamais `#86bc25`. Si la charte évolue, on change **une ligne** et tout le site suit. Le JavaScript respecte la même règle : il ne manipule que des *noms* de variables (`"vert-5"`), jamais des codes couleur.

| Variable | Valeur | Rôle sur le site |
|---|---|---|
| `--vert-1` à `--vert-6` | palette primaire | Bulles, cartouche, survol du bouton « Fermer » |
| `--noir` | `#000000` | **Textes uniquement** |
| `--blanc` | `#ffffff` | Fonds de page et de modale |
| `--jaune` | `#ffcd00` | Bulle du cartouche (sur fond vert) |
| `--framboise` | `#ac145a` | Message d'erreur |
| `--cobalt` | `#004c97` | Focus clavier et survol des points |

### 8.2 Les polices

- **Rockwell** pour les titres (`h1`, `h2`, `h3`), **Avenir** pour les textes.
- Ce sont des polices **commerciales** : elles ne sont pas fournies avec le site et ne doivent pas être ajoutées au dépôt sans licence web. Le navigateur utilise donc la première police **installée** de la liste (`--police-titre`, `--police-texte`), sinon une police de secours (Georgia ou sans-serif du système). Sur un poste Afpa où elles sont installées, elles s'afficheront.
- Je n'ai volontairement **pas** chargé de police depuis un service externe type Google Fonts : cela transmet l'adresse IP du visiteur à un tiers, ce qui pose problème au regard du RGPD.
- Si Afpa fournit les fichiers et la licence web, on les ajoutera avec `@font-face`.

### 8.3 Les bulles : un carré dont un coin reste droit

Une bulle est un simple `<span>` avec un `border-radius`. Un coin à `0` reste droit, les autres sont arrondis :

```css
.bulle--feuille { border-radius: 50% 50% 50% 0; }  /* haut-gauche, haut-droit, bas-droit, bas-gauche */
.bulle--arche   { border-radius: 50% 50% 0 0; }
.bulle--carre   { border-radius: 32% 32% 32% 0; }
.bulle--quart   { border-radius: 100% 0 0 0; }
```

Les quatre formes de base de la charte sont ainsi reproduites **sans aucune image**. La **rotation par pas de 90°** se fait avec une variable : `--rot: 90deg`. Taille, couleur et rotation se règlent de la même façon (`--t`, `--c`, `--rot`) :

```html
<span class="bulle bulle--arche" style="--c: var(--vert-1); --t: 2.4rem; --rot: 90deg;"></span>
```

Les bulles sont **décoratives** : elles portent `aria-hidden="true"`, les lecteurs d'écran les ignorent.

### 8.4 Les règles de la charte et leur application

| Règle de la charte | Application |
|---|---|
| Sur fond blanc, bulle verte primaire obligatoire | Page et modale en blanc, bulles vertes uniquement |
| Palette complémentaire seulement sur fond d'une couleur primaire | La bulle jaune n'existe que dans le cartouche vert de la modale |
| Composition à 3 bulles : au moins une de taille différente | En-tête de la page (3 tailles) |
| Fond noir interdit, bulle noire interdite | Aucun noir en fond ni en bulle ; le voile derrière la modale est vert clair |
| Rockwell pour les titres, Avenir pour les textes | `--police-titre`, `--police-texte` |

### 8.5 Accessibilité : ce que la charte ne dit pas

La charte est conçue pour l'imprimé. Pour un site, j'ai ajouté ces garde-fous, **mesurés** :

| Élément | Contraste | Seuil |
|---|---|---|
| Texte noir sur blanc | 21,0 | 4,5 |
| Titre noir sur le cartouche vert-2 | 11,9 | 4,5 |
| Message d'erreur framboise sur blanc | 7,0 | 4,5 |
| Halo cobalt sur le vert de la carte | 6,8 | 3,0 |
| *(à éviter)* texte vert-1 sur blanc | **2,3** | 4,5 |

**Conséquence : les verts ne servent jamais de couleur de texte**, seulement de formes. Le halo de survol et de focus est cobalt (une couleur de la palette complémentaire), car un halo vert serait invisible sur la carte verte.

Autres points : focus clavier toujours visible, animation d'ouverture désactivée si l'utilisateur a demandé « réduire les animations », cartouche de la modale fixe pendant le défilement.

### 8.6 La taille des zones cliquables

La zone de chaque point vaut **5 % de la largeur de la carte, entre 22 et 40 px** (`clamp(22px, 5%, 40px)`). Sur un téléphone, la carte rétrécit : avec des zones fixes de 40 px, 11 paires de points voisins se chevauchaient (Metz et Thionville de 17 px). Avec cette règle, les chevauchements disparaissent presque entièrement sur petit écran (voir la limite ci-dessous).

> **Limite restante** : la carte occupe 80 % de la largeur, donc sur un téléphone elle est petite (280 px à 390 px d'écran). Les zones se touchent alors encore, de 3 à 5 px pour Metz/Thionville et Nancy/Pompey (mesuré à 390 px, aucun chevauchement dès 480 px). Une solution robuste : rendre **la colonne de la carte défilable horizontalement** sur petit écran, avec une carte de largeur minimale, la liste restant visible à droite.

### 8.7 Ce qui n'est pas fait

- **Pas de logo Afpa** : la charte « d'un coup d'œil » n'en donne pas les règles d'usage.
- Les bulles sont fidèles à l'esprit de la charte, mais **ne sont pas des gabarits officiels** : le Guide graphique complet donnerait les proportions exactes.
- Avant de publier ce site avec l'identité Afpa sur un dépôt public, vérifier que cet usage est autorisé.

## 9. Déploiement sur GitHub Pages (CI/CD)

### 9.1 Les deux notions

- **CI** (*Intégration continue*) : à chaque modification, des **contrôles automatiques** tournent. Ici, `verifier-lieux.js` valide `lieux.json`.
- **CD** (*Déploiement continu*) : si les contrôles passent, le site est **publié automatiquement**. Ici, sur GitHub Pages.

Résultat : tu modifies `lieux.json`, tu fais un push, et une à deux minutes plus tard le site est à jour. Si tu as fait une faute, **rien n'est publié** et le site précédent reste intact.

### 9.2 Mise en place (une seule fois)

1. **Créer le dépôt** sur GitHub (public pour Pages gratuit). Ne coche pas « Add a README » : on a déjà le nôtre.
2. **Envoyer le code** depuis le dossier du projet :

   ```bash
   git init -b main
   git add .
   git commit -m "Première version de la carte"
   git remote add origin https://github.com/TON-COMPTE/NOM-DU-DEPOT.git
   git push -u origin main
   ```

3. **Activer Pages** dans l'interface GitHub : *Settings → Pages → Build and deployment → Source : **GitHub Actions***. C'est cette étape, impossible à faire dans le code, qui autorise le workflow à publier. Sans elle, le déploiement échoue.
4. **Suivre l'exécution** dans l'onglet *Actions*. Une coche verte signifie que le site est en ligne.
5. **Ouvrir le site** : `https://TON-COMPTE.github.io/NOM-DU-DEPOT/` (l'adresse exacte s'affiche aussi dans le job `deploy`).

### 9.3 Lire le workflow `deploy.yml`

| Bloc | Rôle |
|---|---|
| `on:` | Quand lancer : push sur `main`, Pull Request, ou bouton manuel |
| `permissions: contents: read` | Droits minimaux par défaut (**moindre privilège**) |
| `concurrency` | Un seul déploiement à la fois |
| job `build` | Récupère le code, **vérifie le JSON**, prépare `_site/` |
| job `deploy` | Publie `_site/`. Seul job avec les droits `pages: write` et `id-token: write` |
| `needs: build` | Le déploiement n'a lieu **que si** `build` a réussi |
| `if: github.event_name != 'pull_request'` | Une Pull Request est vérifiée, jamais publiée |

Le dossier `_site/` ne contient que les 7 fichiers du site (`index.html`, `style.css`, `script.js`, `lieux.json`, `formations.json`, `types.json`, `CartePFM.png`). Les scripts, le README et `outil-reperage.html` ne sont **pas** publiés.

> **À retenir** : la liste est écrite dans la commande `cp` du workflow. Tout **nouveau fichier** nécessaire au site (une police, un logo, un nouveau JSON…) doit y être ajouté, sinon il fonctionne en local mais **manque en ligne**.

### 9.4 Le script de vérification

Lance-le **avant chaque commit** :

```bash
node scripts/verifier-lieux.js
```

Il détecte :

- un JSON cassé (virgule en trop ou manquante) ou un fichier de données introuvable ;
- une clé mal orthographiée (`formateurMetiers` au lieu de `formateursMetiers`) ;
- une liste de rôle absente ;
- un `id` en double, un `x` ou `y` hors de 0-100 ;
- un email absent ou invalide (**sans accent**, ex. `anais.michel@…` et non `anaïs.michel@…`), un prénom ou un nom vide ;
- dans `formations.json` : un trigramme qui n'a pas exactement 3 majuscules sans accent, un trigramme ou un nom en double, un nom vide, une clé mal orthographiée, un `type` absent ou **inconnu** (« informatik » au lieu de « informatique ») ;
- dans `types.json` : un `id` ou un libellé en double, une `couleur` **non déclarée dans `style.css`**, et un texte **illisible** sur sa couleur (contraste inférieur à 4,5). Le script lit les couleurs directement dans `style.css` : il contrôle donc la vraie charte ;
- un fichier du site manquant, **y compris une différence de majuscules** (`cartepfm.png` fonctionne sur Windows ou macOS, mais **pas sur GitHub**).

### 9.5 Si le déploiement échoue

| Symptôme | Cause probable |
|---|---|
| Étape « Vérifier lieux.json » en rouge | Lis le message : il indique le lieu et le champ fautifs |
| `Get Pages site failed` ou erreur 404 au déploiement | Pages n'est pas réglé sur **GitHub Actions** (étape 3) |
| Site en ligne mais carte sans points | `lieux.json` introuvable : vérifie le nom et la casse |
| Image absente | `CartePFM.png` : casse différente entre le fichier et `index.html` |
| Site en ligne mais liste des formations vide | `formations.json` ou `types.json` absent de la commande `cp` du workflow |
| Ancienne version affichée | Vide le cache (Ctrl+Maj+R), puis vérifie l'onglet *Actions* |

### 9.6 Sécurité et données

- Un site Pages gratuit est **public**, ainsi que le dépôt : toute adresse email saisie est lisible par tous et récupérable par des robots.
- Les données actuelles sont **fictives**. **Avant d'y mettre de vraies personnes, vérifie leur accord** (RGPD) et envisage une adresse générique par site (`formation.metz@…`) plutôt qu'un email nominatif.
- Ne mets **jamais** de mot de passe ou de clé d'API dans le dépôt.

## 10. Exercices pour progresser

1. Ajouter un lieu fictif (par exemple Sarreguemines) avec l'outil de repérage et 2 assistantes.
2. Vider la liste `formateursMetiers` d'un lieu et vérifier que le bloc disparaît.
3. Appliquer un style différent selon `type` (principal / secondaire) avec une classe CSS.
4. Ajouter un nouveau rôle dans `ROLES` (par exemple « Référent handicap ») et un champ dans le JSON.
5. Trier les personnes par nom avec `personnes.sort(...)` avant l'affichage.
6. Casser volontairement `lieux.json` (virgule en trop), lancer le script, puis pousser sur une branche et ouvrir une Pull Request : observe le workflow échouer sans rien publier.
7. Ajouter une règle au script (par exemple : un lieu doit avoir au moins un responsable de formation).
8. Changer la couleur de la bulle « Assistance de Formation » en modifiant **une seule valeur** dans `ROLES` (`couleur: "vert-1"`).
9. Créer une nouvelle composition de 2 bulles dans l'en-tête en jouant sur `--rot`, `--t` et `--c`.
10. Passer une couleur de la palette complémentaire (par exemple `--framboise`) sur la bulle du cartouche et vérifier le contraste du texte.
11. Ajouter 30 formations à `formations.json` et observer la liste défiler dans sa colonne.
12. Ajouter un 7e type « Santé » dans `types.json` (par exemple en `vert-6`) et une formation de ce type, puis lancer le script de vérification. Retire ensuite le type et relance : que dit le script de cette formation ?
13. Choisir volontairement le texte `noir` sur la framboise dans `types.json` et lire le message d'erreur du script.
14. Changer le rapport des colonnes de 80/20 à 70/30 en modifiant **deux chiffres** dans `grid-template-columns`, et observer les trois niveaux d'adaptation de la liste.

## 11. Étapes suivantes possibles

- **Relier les formations aux lieux** (niveau B) : ajouter `"formations": ["DWM", "CDA"]` à chaque lieu, les afficher dans la modale, puis permettre de cliquer sur une formation pour mettre en évidence les sites qui la proposent. Le script de vérification contrôlerait que chaque trigramme cité existe dans `formations.json`.
- Rendre la colonne de la carte défilable horizontalement sur petit écran (voir 8.6) : cartes lisibles et zones sans chevauchement, la liste restant à droite.
- Ajouter les vraies polices Rockwell et Avenir si Afpa fournit la licence web.
- Convertir l'image en WebP pour l'alléger.
- Ajouter une liste des lieux à côté de la carte.
- Remplacer les personnes fictives par les vraies données (voir 9.6 pour le RGPD).
- Activer **Dependabot** (`.github/dependabot.yml`) pour recevoir automatiquement des propositions de mise à jour des actions GitHub utilisées.
- Protéger la branche `main` (*Settings → Branches*) pour imposer le passage par une Pull Request validée.
