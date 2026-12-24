// ---------- 1. Éléments HTML dont on a besoin ----------
const carte      = document.getElementById("carte");
const modale     = document.getElementById("modale");
const conteneurRoles = document.getElementById("modale-roles");
const erreur     = document.getElementById("message-erreur");

// ---------- 2. Les rôles à afficher ----------
// "cle" = nom du champ dans lieux.json. L'ordre ici = l'ordre dans la modale.
// "forme", "couleur" et "rotation" décrivent la bulle (charte Afpa) placée
// devant le titre. Pour ajouter un rôle : une ligne ici + le champ dans le JSON.
const ROLES = [
  { cle: "responsablesFormation",     singulier: "Responsable de Formation",   pluriel: "Responsables de Formation",
    forme: "feuille", couleur: "vert-5", rotation: 0 },
  { cle: "assistantesFormation",      singulier: "Assistante de Formation",    pluriel: "Assistantes de Formation",
    forme: "arche",   couleur: "vert-6", rotation: 0 },
  { cle: "formateursAccompagnateurs", singulier: "Formateur accompagnateur",   pluriel: "Formateurs accompagnateurs",
    forme: "carre",   couleur: "vert-2", rotation: 0 },
  { cle: "formateursMetiers",         singulier: "Formateur métier",           pluriel: "Formateurs métiers",
    forme: "feuille", couleur: "vert-1", rotation: 180 }
];

// ---------- 2bis. Créer une bulle décorative ----------
// Les couleurs sont des variables CSS (voir style.css) : on n'écrit jamais
// de code couleur dans le JavaScript.
function creerBulle(role) {
  const bulle = document.createElement("span");
  bulle.className = "bulle bulle--" + role.forme;
  bulle.style.setProperty("--c", "var(--" + role.couleur + ")");
  bulle.style.setProperty("--rot", role.rotation + "deg");
  bulle.setAttribute("aria-hidden", "true");   // purement décoratif
  return bulle;
}

// ---------- 3. Construire un bloc de rôle (titre + liste de personnes) ----------
function creerBlocRole(role, personnes) {
  const bloc = document.createElement("section");

  const titre = document.createElement("h3");
  titre.appendChild(creerBulle(role));
  // Singulier s'il y a une seule personne, pluriel sinon
  titre.append(personnes.length > 1 ? role.pluriel : role.singulier);
  bloc.appendChild(titre);

  const liste = document.createElement("ul");
  liste.className = "liste-personnes";

  personnes.forEach((personne) => {
    const ligne = document.createElement("li");

    const nom = document.createElement("span");
    nom.className = "personne-nom";
    nom.textContent = personne.prenom + " " + personne.nom;
    ligne.appendChild(nom);

    const lien = document.createElement("a");
    lien.href = "mailto:" + personne.email;
    lien.textContent = personne.email;   // textContent : jamais de HTML injecté
    ligne.appendChild(lien);

    liste.appendChild(ligne);
  });

  bloc.appendChild(liste);
  return bloc;
}

// ---------- 4. Remplir et ouvrir la modale ----------
function ouvrirModale(lieu) {
  document.getElementById("modale-titre").textContent   = lieu.nom;
  document.getElementById("modale-adresse").textContent = lieu.adresse;

  // On vide les rôles du lieu précédent
  conteneurRoles.replaceChildren();

  ROLES.forEach((role) => {
    const personnes = lieu[role.cle];
    // Rôle absent ou liste vide : on n'affiche rien
    if (!personnes || personnes.length === 0) return;
    conteneurRoles.appendChild(creerBlocRole(role, personnes));
  });

  modale.showModal();
}

// ---------- 5. Créer un bouton par lieu ----------
function creerPoint(lieu) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "point";
  bouton.style.left = lieu.x + "%";
  bouton.style.top  = lieu.y + "%";
  bouton.setAttribute("aria-label", "Voir les informations de " + lieu.nom);
  bouton.addEventListener("click", () => ouvrirModale(lieu));
  carte.appendChild(bouton);
}

// ---------- 6. Afficher la liste des formations ----------
function afficherFormations(formations) {
  const liste = document.getElementById("liste-formations");

  // On trie une COPIE ([...formations]) : on ne modifie pas les données d'origine.
  const triees = [...formations].sort((a, b) =>
    a.trigramme.localeCompare(b.trigramme, "fr"));

  triees.forEach((formation) => {
    const ligne = document.createElement("li");

    const trigramme = document.createElement("span");
    trigramme.className = "trigramme";
    trigramme.textContent = formation.trigramme;

    const nom = document.createElement("span");
    nom.className = "formation-nom";
    nom.textContent = formation.nom;

    ligne.append(trigramme, nom);
    liste.appendChild(ligne);
  });
}

// ---------- 7. Charger les données ----------
async function chargerJSON(fichier) {
  const reponse = await fetch(fichier);
  if (!reponse.ok) throw new Error(fichier + " : HTTP " + reponse.status);
  return reponse.json();
}

async function initCarte() {
  const lieux = await chargerJSON("lieux.json");
  lieux.forEach(creerPoint);
}

async function initFormations() {
  afficherFormations(await chargerJSON("formations.json"));
}

async function init() {
  // allSettled : les deux chargements se font en parallèle, et si l'un échoue
  // l'autre s'affiche quand même (la carte reste utilisable sans la liste).
  const fichiers = ["lieux.json", "formations.json"];
  const resultats = await Promise.allSettled([initCarte(), initFormations()]);

  const echecs = [];
  resultats.forEach((resultat, i) => {
    if (resultat.status === "rejected") {
      echecs.push(fichiers[i]);
      console.error(resultat.reason);
    }
  });

  if (echecs.length > 0) {
    erreur.hidden = false;
    erreur.textContent =
      "Impossible de charger : " + echecs.join(", ") + ". Ouvre la page via " +
      "un serveur local (voir le guide), pas en double-cliquant sur le fichier.";
  }
}

// ---------- 8. Fermeture de la modale ----------
document.getElementById("modale-fermer")
        .addEventListener("click", () => modale.close());

// Clic sur le fond assombri = fermeture
modale.addEventListener("click", (e) => {
  if (e.target === modale) modale.close();
});

init();
