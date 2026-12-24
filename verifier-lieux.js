// Vérifie que lieux.json, types.json et formations.json sont valides et cohérents.
// Usage local :  node scripts/verifier-lieux.js
// Utilisé aussi par le workflow GitHub Actions avant chaque déploiement.
// Aucune dépendance : seulement les modules intégrés à Node.

const fs = require("fs");
const path = require("path");

const RACINE = path.join(__dirname, "..");
const erreurs = [];

function erreur(message) {
  erreurs.push(message);
}

// ---------- Règles de validation ----------
const TYPES_VALIDES = ["principal", "secondaire"];
const CLES_ROLES = [
  "responsablesFormation",
  "assistancesFormation",
  "formateursAccompagnateurs",
  "formateursMetiers"
];
const CLES_LIEU = ["id", "nom", "type", "x", "y", "adresse", ...CLES_ROLES];
const CLES_PERSONNE = ["prenom", "nom", "email"];
const FORMAT_ID = /^[a-z0-9-]+$/;
const FORMAT_EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;   // ASCII : pas d'accent dans une adresse

const estTexte = (v) => typeof v === "string" && v.trim() !== "";
const estPourcentage = (v) => typeof v === "number" && v >= 0 && v <= 100;

// ---------- 1. Les fichiers nécessaires existent (casse comprise) ----------
// existsSync ne suffit pas : sur Windows/macOS "cartepfm.png" serait accepté,
// mais GitHub (Linux) le refuserait. On compare donc les noms exacts.
const fichiersAttendus = ["index.html", "style.css", "script.js", "lieux.json", "formations.json", "types.json", "CartePFM.png"];
const fichiersPresents = fs.readdirSync(RACINE);
fichiersAttendus.forEach((nom) => {
  if (!fichiersPresents.includes(nom)) {
    erreur(`Fichier manquant (ou casse différente) : ${nom}`);
  }
});

// ---------- 2. Les JSON sont lisibles ----------
function lireJSON(nomFichier) {
  try {
    return JSON.parse(fs.readFileSync(path.join(RACINE, nomFichier), "utf-8"));
  } catch (e) {
    if (e.code === "ENOENT") {
      console.error(`✗ ${nomFichier} est introuvable (vérifie le nom et les majuscules).`);
      process.exit(1);
    }
    console.error(`✗ ${nomFichier} n'est pas un JSON valide : ${e.message}`);
    console.error("  (cherche une virgule en trop ou manquante, ou un guillemet oublié)");
    process.exit(1);
  }
}

const lieux = lireJSON("lieux.json");
const formations = lireJSON("formations.json");
const types = lireJSON("types.json");

if (!Array.isArray(lieux) || lieux.length === 0) {
  console.error("✗ lieux.json doit contenir une liste [ ... ] d'au moins un lieu.");
  process.exit(1);
}
if (!Array.isArray(types) || types.length === 0) {
  console.error("✗ types.json doit contenir une liste [ ... ] d'au moins un type.");
  process.exit(1);
}
if (!Array.isArray(formations) || formations.length === 0) {
  console.error("✗ formations.json doit contenir une liste [ ... ] d'au moins une formation.");
  process.exit(1);
}

// ---------- 3. Chaque lieu est correct ----------
const idsVus = new Set();

lieux.forEach((lieu, i) => {
  const nomLieu = (lieu && lieu.nom) || `n°${i + 1}`;
  const ou = `Lieu « ${nomLieu} »`;

  if (typeof lieu !== "object" || lieu === null || Array.isArray(lieu)) {
    erreur(`Lieu n°${i + 1} : doit être un objet { ... }`);
    return;
  }

  // Clés inconnues = très souvent une faute de frappe (ex. formateurMetiers)
  Object.keys(lieu).forEach((cle) => {
    if (!CLES_LIEU.includes(cle)) {
      erreur(`${ou} : clé inconnue « ${cle} » (faute de frappe ?)`);
    }
  });

  // Identifiant
  if (!estTexte(lieu.id) || !FORMAT_ID.test(lieu.id)) {
    erreur(`${ou} : « id » obligatoire, en minuscules sans accent ni espace (a-z, 0-9, -)`);
  } else if (idsVus.has(lieu.id)) {
    erreur(`${ou} : « id » en double (« ${lieu.id} »)`);
  } else {
    idsVus.add(lieu.id);
  }

  if (!estTexte(lieu.nom))     erreur(`${ou} : « nom » obligatoire`);
  if (!estTexte(lieu.adresse)) erreur(`${ou} : « adresse » obligatoire`);

  if (!TYPES_VALIDES.includes(lieu.type)) {
    erreur(`${ou} : « type » doit valoir ${TYPES_VALIDES.join(" ou ")}`);
  }

  if (!estPourcentage(lieu.x)) erreur(`${ou} : « x » doit être un nombre entre 0 et 100`);
  if (!estPourcentage(lieu.y)) erreur(`${ou} : « y » doit être un nombre entre 0 et 100`);

  // Les 4 rôles : présents, en liste, personnes complètes
  CLES_ROLES.forEach((role) => {
    const liste = lieu[role];

    if (!Array.isArray(liste)) {
      erreur(`${ou} : « ${role} » doit être une liste [ ... ] (même vide)`);
      return;
    }

    liste.forEach((personne, j) => {
      const qui = `${ou}, ${role}[${j}]`;

      if (typeof personne !== "object" || personne === null) {
        erreur(`${qui} : doit être un objet { prenom, nom, email }`);
        return;
      }

      Object.keys(personne).forEach((cle) => {
        if (!CLES_PERSONNE.includes(cle)) {
          erreur(`${qui} : clé inconnue « ${cle} »`);
        }
      });

      if (!estTexte(personne.prenom)) erreur(`${qui} : « prenom » obligatoire`);
      if (!estTexte(personne.nom))    erreur(`${qui} : « nom » obligatoire`);
      if (!estTexte(personne.email) || !FORMAT_EMAIL.test(personne.email)) {
        erreur(`${qui} : « email » absent ou invalide`);
      }
    });
  });
});

// ---------- 3ter. Chaque type de métier est correct ----------
// On lit les couleurs DANS style.css : le contrôle se base donc sur la vraie charte,
// pas sur une copie qui pourrait diverger.
const css = fs.readFileSync(path.join(RACINE, "style.css"), "utf-8");
const couleursCSS = {};
for (const m of css.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)) {
  couleursCSS[m[1]] = m[2];
}

// Contraste WCAG entre deux couleurs hexadécimales (21 = noir sur blanc ; minimum visé : 4,5)
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(hexA, hexB) {
  const [clair, fonce] = [luminance(hexA), luminance(hexB)].sort((x, y) => y - x);
  return (clair + 0.05) / (fonce + 0.05);
}

const CLES_TYPE = ["id", "libelle", "couleur", "texte"];
const TEXTES_VALIDES = ["noir", "blanc"];
const idsTypes = new Set();
const libellesVus = new Set();

types.forEach((type, i) => {
  const ou = `Type n°${i + 1}` + (type && type.id ? ` (${type.id})` : "");

  if (typeof type !== "object" || type === null || Array.isArray(type)) {
    erreur(`${ou} : doit être un objet { id, libelle, couleur, texte }`);
    return;
  }

  Object.keys(type).forEach((cle) => {
    if (!CLES_TYPE.includes(cle)) erreur(`${ou} : clé inconnue « ${cle} » (faute de frappe ?)`);
  });

  if (!estTexte(type.id) || !FORMAT_ID.test(type.id)) {
    erreur(`${ou} : « id » obligatoire, en minuscules sans accent ni espace (a-z, 0-9, -)`);
  } else if (idsTypes.has(type.id)) {
    erreur(`${ou} : « id » en double`);
  } else {
    idsTypes.add(type.id);
  }

  if (!estTexte(type.libelle)) {
    erreur(`${ou} : « libelle » obligatoire`);
  } else if (libellesVus.has(type.libelle.trim().toLowerCase())) {
    erreur(`${ou} : « libelle » en double (« ${type.libelle} »)`);
  } else {
    libellesVus.add(type.libelle.trim().toLowerCase());
  }

  const couleurOk = estTexte(type.couleur) && couleursCSS[type.couleur];
  if (!couleurOk) {
    erreur(`${ou} : « couleur » (« ${type.couleur} ») n'est pas déclarée dans style.css (il faut une ligne --${type.couleur}: #xxxxxx;)`);
  }

  const texteOk = TEXTES_VALIDES.includes(type.texte);
  if (!texteOk) {
    erreur(`${ou} : « texte » doit valoir ${TEXTES_VALIDES.join(" ou ")}`);
  }

  if (couleurOk && texteOk) {
    const ratio = contraste(couleursCSS[type.couleur], couleursCSS[type.texte]);
    if (ratio < 4.5) {
      erreur(`${ou} : texte ${type.texte} illisible sur « ${type.couleur} » (contraste ${ratio.toFixed(1)}, minimum 4,5)`);
    }
  }
});

// ---------- 3bis. Chaque formation est correcte ----------
const CLES_FORMATION = ["trigramme", "nom", "type"];
const FORMAT_TRIGRAMME = /^[A-Z]{3}$/;
const trigrammesVus = new Set();
const nomsVus = new Set();
const formationsParType = {};

formations.forEach((formation, i) => {
  const ou = `Formation n°${i + 1}` + (formation && formation.trigramme ? ` (${formation.trigramme})` : "");

  if (typeof formation !== "object" || formation === null || Array.isArray(formation)) {
    erreur(`${ou} : doit être un objet { trigramme, nom }`);
    return;
  }

  Object.keys(formation).forEach((cle) => {
    if (!CLES_FORMATION.includes(cle)) {
      erreur(`${ou} : clé inconnue « ${cle} » (faute de frappe ?)`);
    }
  });

  if (typeof formation.trigramme !== "string" || !FORMAT_TRIGRAMME.test(formation.trigramme)) {
    erreur(`${ou} : « trigramme » doit être exactement 3 lettres majuscules sans accent (ex. DWM)`);
  } else if (trigrammesVus.has(formation.trigramme)) {
    erreur(`${ou} : trigramme en double`);
  } else {
    trigrammesVus.add(formation.trigramme);
  }

  if (!estTexte(formation.nom)) {
    erreur(`${ou} : « nom » obligatoire`);
  } else if (nomsVus.has(formation.nom.trim().toLowerCase())) {
    erreur(`${ou} : nom en double (« ${formation.nom} »)`);
  } else {
    nomsVus.add(formation.nom.trim().toLowerCase());
  }

  if (!estTexte(formation.type)) {
    erreur(`${ou} : « type » obligatoire`);
  } else if (!idsTypes.has(formation.type)) {
    erreur(`${ou} : type inconnu « ${formation.type} » (types connus : ${[...idsTypes].join(", ")})`);
  } else {
    formationsParType[formation.type] = (formationsParType[formation.type] || 0) + 1;
  }
});

// ---------- 4. Résultat ----------
if (erreurs.length > 0) {
  console.error(`✗ ${erreurs.length} problème(s) dans les données :\n`);
  erreurs.forEach((e) => console.error("  - " + e));
  process.exit(1);   // code ≠ 0 : c'est ce qui fait échouer le workflow
}

console.log(`✓ Données valides : ${lieux.length} lieu(x), ${formations.length} formation(s) et ${types.length} type(s) vérifié(s).`);

// Information (pas une erreur) : un type sans formation n'est simplement pas affiché
types.forEach((type) => {
  if (!formationsParType[type.id]) {
    console.log(`ℹ Le type « ${type.libelle} » n'a aucune formation : il ne sera pas affiché.`);
  }
});
