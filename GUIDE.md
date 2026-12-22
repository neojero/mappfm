# Carte interactive Grand Est – Guide pas à pas

## 1. Objectif

Afficher une image fixe de la région Grand Est. Au clic sur un point, une modale affiche :

- l'adresse du lieu ;
- le(s) Responsable(s) de Formation ;
- le(s) Assistant(e)s de Formation ;
- les Formateurs accompagnateurs ;
- les Formateurs métiers.

Pour chaque personne : **prénom, nom, email** (cliquable).

## 2. Structure du projet

```
carte-grand-est/
├── index.html                 ← la page (structure)
├── style.css                  ← l'apparence
├── script.js                  ← le comportement
├── lieux.json                 ← les données (17 lieux, personnes fictives)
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
| Zone tactile de 40 px | `.point` |
| Focus visible au clavier | `.point:focus-visible` |
| Gestion d'erreur si le JSON ne charge pas | `init()` |

## 8. Déploiement sur GitHub Pages (CI/CD)

### 8.1 Les deux notions

- **CI** (*Intégration continue*) : à chaque modification, des **contrôles automatiques** tournent. Ici, `verifier-lieux.js` valide `lieux.json`.
- **CD** (*Déploiement continu*) : si les contrôles passent, le site est **publié automatiquement**. Ici, sur GitHub Pages.

Résultat : tu modifies `lieux.json`, tu fais un push, et une à deux minutes plus tard le site est à jour. Si tu as fait une faute, **rien n'est publié** et le site précédent reste intact.

### 8.2 Mise en place (une seule fois)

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

### 8.3 Lire le workflow `deploy.yml`

| Bloc | Rôle |
|---|---|
| `on:` | Quand lancer : push sur `main`, Pull Request, ou bouton manuel |
| `permissions: contents: read` | Droits minimaux par défaut (**moindre privilège**) |
| `concurrency` | Un seul déploiement à la fois |
| job `build` | Récupère le code, **vérifie le JSON**, prépare `_site/` |
| job `deploy` | Publie `_site/`. Seul job avec les droits `pages: write` et `id-token: write` |
| `needs: build` | Le déploiement n'a lieu **que si** `build` a réussi |
| `if: github.event_name != 'pull_request'` | Une Pull Request est vérifiée, jamais publiée |

Le dossier `_site/` ne contient que les 5 fichiers du site. Les scripts, le README et `outil-reperage.html` ne sont **pas** publiés.

### 8.4 Le script de vérification

Lance-le **avant chaque commit** :

```bash
node scripts/verifier-lieux.js
```

Il détecte :

- un JSON cassé (virgule en trop ou manquante) ;
- une clé mal orthographiée (`formateurMetiers` au lieu de `formateursMetiers`) ;
- une liste de rôle absente ;
- un `id` en double, un `x` ou `y` hors de 0-100 ;
- un email absent ou invalide (**sans accent**, ex. `anais.michel@…` et non `anaïs.michel@…`), un prénom ou un nom vide ;
- un fichier du site manquant, **y compris une différence de majuscules** (`cartepfm.png` fonctionne sur Windows ou macOS, mais **pas sur GitHub**).

### 8.5 Si le déploiement échoue

| Symptôme | Cause probable |
|---|---|
| Étape « Vérifier lieux.json » en rouge | Lis le message : il indique le lieu et le champ fautifs |
| `Get Pages site failed` ou erreur 404 au déploiement | Pages n'est pas réglé sur **GitHub Actions** (étape 3) |
| Site en ligne mais carte sans points | `lieux.json` introuvable : vérifie le nom et la casse |
| Image absente | `CartePFM.png` : casse différente entre le fichier et `index.html` |
| Ancienne version affichée | Vide le cache (Ctrl+Maj+R), puis vérifie l'onglet *Actions* |

### 8.6 Sécurité et données

- Un site Pages gratuit est **public**, ainsi que le dépôt : toute adresse email saisie est lisible par tous et récupérable par des robots.
- Les données actuelles sont **fictives**. **Avant d'y mettre de vraies personnes, vérifie leur accord** (RGPD) et envisage une adresse générique par site (`formation.metz@…`) plutôt qu'un email nominatif.
- Ne mets **jamais** de mot de passe ou de clé d'API dans le dépôt.

## 9. Exercices pour progresser

1. Ajouter un lieu fictif (par exemple Sarreguemines) avec l'outil de repérage et 2 assistantes.
2. Vider la liste `formateursMetiers` d'un lieu et vérifier que le bloc disparaît.
3. Appliquer un style différent selon `type` (principal / secondaire) avec une classe CSS.
4. Ajouter un nouveau rôle dans `ROLES` (par exemple « Référent handicap ») et un champ dans le JSON.
5. Trier les personnes par nom avec `personnes.sort(...)` avant l'affichage.
6. Casser volontairement `lieux.json` (virgule en trop), lancer le script, puis pousser sur une branche et ouvrir une Pull Request : observe le workflow échouer sans rien publier.
7. Ajouter une règle au script (par exemple : un lieu doit avoir au moins un responsable de formation).

## 10. Étapes suivantes possibles

- Convertir l'image en WebP pour l'alléger.
- Ajouter une liste des lieux à côté de la carte.
- Remplacer les personnes fictives par les vraies données (voir 8.6 pour le RGPD).
- Activer **Dependabot** (`.github/dependabot.yml`) pour recevoir automatiquement des propositions de mise à jour des actions GitHub utilisées.
- Protéger la branche `main` (*Settings → Branches*) pour imposer le passage par une Pull Request validée.
