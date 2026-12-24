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
  { cle: "assistancesFormation",      singulier: "Assistance de Formation",    pluriel: "Assistances de Formation",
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

// ---------- 6. Afficher les formations, groupées par type ----------
const trierParTrigramme = (liste) =>
  [...liste].sort((a, b) => a.trigramme.localeCompare(b.trigramme, "fr"));

// Un groupe = un titre (bulle de couleur + nom du type) et la liste de ses formations.
function creerGroupe(type, formations) {
  const groupe = document.createElement("section");
  groupe.className = "groupe-formations";
  // Variables CSS posées sur le groupe : le titre et les pastilles en héritent.
  groupe.style.setProperty("--c", "var(--" + type.couleur + ")");
  groupe.style.setProperty("--texte", "var(--" + type.texte + ")");

  const titre = document.createElement("h3");
  const bulle = document.createElement("span");
  bulle.className = "bulle bulle--feuille";
  bulle.setAttribute("aria-hidden", "true");   // le nom du type est écrit : la bulle est décor
  titre.append(bulle, type.libelle);
  groupe.appendChild(titre);

  const liste = document.createElement("ul");
  liste.className = "liste-formations";

  trierParTrigramme(formations).forEach((formation) => {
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

  groupe.appendChild(liste);
  return groupe;
}

function afficherFormations(formations, types) {
  const conteneur = document.getElementById("liste-formations");

  // Range chaque formation dans la liste de son type
  const parType = new Map(types.map((type) => [type.id, []]));
  const autres = [];
  formations.forEach((formation) => {
    (parType.get(formation.type) || autres).push(formation);
  });

  // Les groupes suivent l'ordre de types.json ; un type vide n'est pas affiché
  types.forEach((type) => {
    const liste = parType.get(type.id);
    if (liste.length > 0) conteneur.appendChild(creerGroupe(type, liste));
  });

  // Filet de sécurité : une formation au type inconnu reste visible, plutôt que de disparaître
  if (autres.length > 0) {
    conteneur.appendChild(
      creerGroupe({ libelle: "Autres", couleur: "vert-2", texte: "noir" }, autres));
  }
}

// ---------- 7. Charger les données ----------
async function chargerJSON(fichier) {
  try {
    const reponse = await fetch(fichier);
    if (!reponse.ok) throw new Error("HTTP " + reponse.status);
    return await reponse.json();
  } catch (e) {
    e.fichier = fichier;   // on retient le nom du fichier pour le message d'erreur
    throw e;
  }
}

async function initCarte() {
  const lieux = await chargerJSON("lieux.json");
  lieux.forEach(creerPoint);
}

async function initFormations() {
  // Les deux fichiers sont chargés en parallèle
  const [formations, types] = await Promise.all([
    chargerJSON("formations.json"),
    chargerJSON("types.json")
  ]);
  afficherFormations(formations, types);
}

async function init() {
  // allSettled : si le chargement de la liste échoue, la carte s'affiche quand même (et inversement).
  const resultats = await Promise.allSettled([initCarte(), initFormations()]);

  const echecs = new Set();
  resultats.forEach((resultat) => {
    if (resultat.status === "rejected") {
      echecs.add(resultat.reason.fichier || "un fichier de données");
      console.error(resultat.reason);
    }
  });

  if (echecs.size > 0) {
    erreur.hidden = false;
    erreur.textContent =
      "Impossible de charger : " + [...echecs].join(", ") + ". Ouvre la page via " +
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
