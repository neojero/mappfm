// Vérifie que lieux.json est valide et cohérent.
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
const fichiersAttendus = ["index.html", "style.css", "script.js", "lieux.json", "CartePFM.png"];
const fichiersPresents = fs.readdirSync(RACINE);
fichiersAttendus.forEach((nom) => {
  if (!fichiersPresents.includes(nom)) {
    erreur(`Fichier manquant (ou casse différente) : ${nom}`);
  }
});

// ---------- 2. Le JSON est lisible ----------
let lieux;
try {
  lieux = JSON.parse(fs.readFileSync(path.join(RACINE, "lieux.json"), "utf-8"));
} catch (e) {
  console.error("✗ lieux.json n'est pas un JSON valide : " + e.message);
  console.error("  (cherche une virgule en trop ou manquante, ou un guillemet oublié)");
  process.exit(1);
}

if (!Array.isArray(lieux) || lieux.length === 0) {
  console.error("✗ lieux.json doit contenir une liste [ ... ] d'au moins un lieu.");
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

// ---------- 4. Résultat ----------
if (erreurs.length > 0) {
  console.error(`✗ ${erreurs.length} problème(s) dans lieux.json :\n`);
  erreurs.forEach((e) => console.error("  - " + e));
  process.exit(1);   // code ≠ 0 : c'est ce qui fait échouer le workflow
}

console.log(`✓ lieux.json valide : ${lieux.length} lieu(x) vérifié(s).`);
