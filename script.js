// ---------- 1. Éléments HTML dont on a besoin ----------
const carte      = document.getElementById("carte");
const modale     = document.getElementById("modale");
const conteneurRoles = document.getElementById("modale-roles");
const erreur     = document.getElementById("message-erreur");

// ---------- 2. Les rôles à afficher ----------
// "cle" = nom du champ dans lieux.json. L'ordre ici = l'ordre dans la modale.
// Pour ajouter un rôle : une ligne ici + le champ dans le JSON. Rien d'autre.
const ROLES = [
  { cle: "responsablesFormation",     singulier: "Responsable de Formation",   pluriel: "Responsables de Formation" },
  { cle: "assistantesFormation",      singulier: "Assistante de Formation",    pluriel: "Assistantes de Formation" },
  { cle: "formateursMetiers",         singulier: "Formateur métier",           pluriel: "Formateurs métiers" },
  { cle: "formateursAccompagnateurs", singulier: "Formateur accompagnateur",   pluriel: "Formateurs accompagnateurs" }
];

// ---------- 3. Construire un bloc de rôle (titre + liste de personnes) ----------
function creerBlocRole(role, personnes) {
  const bloc = document.createElement("section");

  const titre = document.createElement("h3");
  // Singulier s'il y a une seule personne, pluriel sinon
  titre.textContent = personnes.length > 1 ? role.pluriel : role.singulier;
  bloc.appendChild(titre);

  const liste = document.createElement("ul");
  liste.className = "liste-personnes";

  personnes.forEach((personne) => {
    const ligne = document.createElement("li");
    ligne.append(personne.prenom + " " + personne.nom + " – ");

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

// ---------- 6. Charger le JSON puis tout afficher ----------
async function init() {
  try {
    const reponse = await fetch("lieux.json");
    if (!reponse.ok) throw new Error("HTTP " + reponse.status);
    const lieux = await reponse.json();
    lieux.forEach(creerPoint);
  } catch (e) {
    erreur.hidden = false;
    erreur.textContent =
      "Impossible de charger lieux.json. Ouvre la page via un serveur local " +
      "(voir le guide), pas en double-cliquant sur le fichier.";
    console.error(e);
  }
}

// ---------- 7. Fermeture de la modale ----------
document.getElementById("modale-fermer")
        .addEventListener("click", () => modale.close());

// Clic sur le fond assombri = fermeture
modale.addEventListener("click", (e) => {
  if (e.target === modale) modale.close();
});

init();
