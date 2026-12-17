// 1. Charger les données sauvegardées
function chargerDonnees(cle, valeurParDefaut) {
  try {
    const donnees = JSON.parse(localStorage.getItem(cle));
    return donnees ?? valeurParDefaut;
  } catch {
    return valeurParDefaut;
  }
}

let taches = chargerDonnees("taches", []);
if (!Array.isArray(taches)) taches = [];

let tacheEnCoursDeplacement = null;
let tacheEnModification = null;
let sousTachesEdition = [];

// Préparer les anciennes tâches pour les nouvelles fonctionnalités
taches.forEach(tache => {
  if (!Array.isArray(tache.sousTaches)) {
    tache.sousTaches = [];
  }
});

// 2. Récupérer les éléments HTML
const formulaire = document.getElementById("formulaire");
const champTitre = document.getElementById("titre");
const champDateDepart = document.getElementById("dateDepart");
const champDate = document.getElementById("echeance");
const champMembre = document.getElementById("membre");
const champPriorite = document.getElementById("priorite");
const filtre = document.getElementById("filter");
const recherche = document.getElementById("recherche");

const formulaireMembre = document.getElementById("formulaire-membre");
const nouveauMembre = document.getElementById("nouveau-membre");
const listeMembres = document.getElementById("liste-membres");

const dialog = document.getElementById("dialog-modification");
const formulaireModification = document.getElementById("formulaire-modification");
const editTitre = document.getElementById("edit-titre");
const editMembre = document.getElementById("edit-membre");
const editPriorite = document.getElementById("edit-priorite");
const editDateDepart = document.getElementById("edit-dateDepart");
const editEcheance = document.getElementById("edit-echeance");
const listeSousTachesDialog = document.getElementById("liste-sous-taches-dialog");
const nouvelleSousTache = document.getElementById("nouvelle-sous-tache");

// 3. Supprimer une seule fois les anciens membres préenregistrés
if (localStorage.getItem("membresInitialisesV2") !== "oui") {
  localStorage.removeItem("membres");
  localStorage.setItem("membresInitialisesV2", "oui");
}

let membres = chargerDonnees("membres", []);
if (!Array.isArray(membres)) membres = [];
membres = membres.filter(m => typeof m === "string");

// 4. Sauvegarder les données
function sauvegarder() {
  localStorage.setItem("taches", JSON.stringify(taches));
  localStorage.setItem("membres", JSON.stringify(membres));
}

// 5. Créer un élément HTML de manière sécurisée
function creerElement(balise, classe, texte) {
  const element = document.createElement(balise);

  if (classe) {
    element.className = classe;
  }

  element.textContent = texte;
  return element;
}

// 6. Afficher les membres dans les listes
function afficherMembres() {
  const membreSelectionne = champMembre.value;
  const membreFiltre = filtre.value;

  champMembre.replaceChildren();

  const optionVide = document.createElement("option");
  optionVide.value = "";
  optionVide.textContent = "Sélectionner un membre";
  optionVide.disabled = true;
  optionVide.selected = true;
  champMembre.appendChild(optionVide);

  filtre.replaceChildren();

  const optionTous = document.createElement("option");
  optionTous.value = "";
  optionTous.textContent = "Tous les membres";
  filtre.appendChild(optionTous);

  membres.forEach(membre => {
    const option = document.createElement("option");
    option.value = membre;
    option.textContent = membre;
    champMembre.appendChild(option);

    const optionFiltre = document.createElement("option");
    optionFiltre.value = membre;
    optionFiltre.textContent = membre;
    filtre.appendChild(optionFiltre);
  });

  if (membres.includes(membreSelectionne)) {
    champMembre.value = membreSelectionne;
  }

  if (membres.includes(membreFiltre)) {
    filtre.value = membreFiltre;
  }

  // Afficher les membres avec leur bouton de suppression
  listeMembres.replaceChildren();

  membres.forEach(membre => {
    const ligne = document.createElement("div");
    ligne.className = "membre-item";

    ligne.appendChild(creerElement("span", "", "👤 " + membre));

    const bouton = creerElement("button", "", "Supprimer");
    bouton.type = "button";
    bouton.addEventListener("click", () => supprimerMembre(membre));

    ligne.appendChild(bouton);
    listeMembres.appendChild(ligne);
  });

  sauvegarder();
}

// 7. Ajouter un membre
formulaireMembre.addEventListener("submit", function (evenement) {
  evenement.preventDefault();

  const nom = nouveauMembre.value.trim();

  if (!nom) return;

  if (membres.some(m => m.toLowerCase() === nom.toLowerCase())) {
    alert("Ce membre existe déjà !");
    return;
  }

  membres.push(nom);

  afficherMembres();
  champMembre.value = nom;
  nouveauMembre.value = "";
});

// 8. Supprimer un membre
function supprimerMembre(nom) {
  const nombreTaches = taches.filter(t => t.membre === nom).length;

  let message = "Supprimer le membre « " + nom + " » ?";

  if (nombreTaches > 0) {
    message += "\n\nAttention : ce membre possède encore " +
      nombreTaches + " tâche(s).\n" +
      "Si tu continues, ces tâches ne seront pas supprimées, " +
      "mais elles seront attribuées à « Sans membre ».";
  }

  if (!confirm(message)) return;

  // Conserver les tâches mais retirer leur ancien membre
  taches.forEach(tache => {
    if (tache.membre === nom) {
      tache.membre = "";
    }
  });

  membres = membres.filter(m => m !== nom);

  sauvegarder();
  afficherMembres();
  afficher();
}

// 9. Actualiser automatiquement les statuts selon les dates
function actualiserStatutsAutomatiquement() {
  const aujourdHui = new Date();
  aujourdHui.setHours(0, 0, 0, 0);

  taches.forEach(tache => {
    if (tache.statutManuel || tache.statut === "termine") return;

    const dateDepart = tache.dateDepart;
    const dateEcheance = tache.echeance || tache.date;

    if (!dateDepart || !dateEcheance) return;

    const debut = new Date(dateDepart + "T00:00:00");
    const fin = new Date(dateEcheance + "T00:00:00");

    if (isNaN(debut.getTime()) || isNaN(fin.getTime())) return;

    if (aujourdHui < debut) {
      tache.statut = "afaire";
    } else if (aujourdHui > fin) {
      tache.statut = "retard";
    } else {
      tache.statut = "encours";
    }
  });
}

// 10. Formater les dates
function formaterDate(date) {
  if (!date) return "Non définie";

  const morceaux = String(date).split("-");

  if (morceaux.length !== 3) return String(date);

  return morceaux[2] + "/" + morceaux[1] + "/" + morceaux[0];
}

// 11. Ajouter une tâche
formulaire.addEventListener("submit", function (evenement) {
  evenement.preventDefault();

  if (!membres.includes(champMembre.value)) {
    alert("Ajoute d'abord un membre à l'équipe !");
    return;
  }

  const titre = champTitre.value.trim();
  if (!titre) return;

  if (champDate.value < champDateDepart.value) {
    alert("La date limite doit être après la date de départ.");
    return;
  }

  const nouvelleTache = {
    id: Date.now(),
    titre: titre,
    membre: champMembre.value,
    priorite: champPriorite.value,
    dateDepart: champDateDepart.value,
    echeance: champDate.value,
    statut: "afaire",
    statutManuel: false,
    sousTaches: []
  };

  taches.push(nouvelleTache);

  formulaire.reset();
  afficher();
});

// 12. Afficher les sous-tâches d'une carte
function afficherSousTachesCarte(tache, carte) {
  if (!Array.isArray(tache.sousTaches) || tache.sousTaches.length === 0) {
    return;
  }

  const bloc = document.createElement("div");
  bloc.className = "sous-taches";

  const terminees = tache.sousTaches.filter(s => s.terminee).length;

  bloc.appendChild(creerElement(
    "p",
    "",
    "Sous-tâches : " + terminees + "/" + tache.sousTaches.length
  ));

  tache.sousTaches.forEach(sousTache => {
    const ligne = document.createElement("label");
    ligne.className = "sous-tache";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(sousTache.terminee);

    const texte = creerElement(
      "span",
      sousTache.terminee ? "sous-tache-terminee" : "",
      String(sousTache.texte || "")
    );

    checkbox.addEventListener("change", function () {
      sousTache.terminee = checkbox.checked;
      sauvegarder();
      afficher();
    });

    ligne.appendChild(checkbox);
    ligne.appendChild(texte);
    bloc.appendChild(ligne);
  });

  carte.appendChild(bloc);
}

// 13. Afficher toutes les tâches
function afficher() {
  actualiserStatutsAutomatiquement();
  sauvegarder();

  const statuts = ["afaire", "encours", "termine", "retard"];
  const texteRecherche = recherche.value.toLowerCase();

  for (const statut of statuts) {
    const liste = document.getElementById("liste-" + statut);
    if (!liste) continue;

    liste.replaceChildren();

    const tachesDeLaColonne = taches.filter(tache => {
      const titre = String(tache.titre || "");

      return tache.statut === statut &&
        (filtre.value === "" || tache.membre === filtre.value) &&
        titre.toLowerCase().includes(texteRecherche);
    });

    const ordre = {
      Haute: 0,
      Moyenne: 1,
      Basse: 2
    };

    tachesDeLaColonne.sort(
      (a, b) => (ordre[a.priorite] ?? 3) - (ordre[b.priorite] ?? 3)
    );

    tachesDeLaColonne.forEach(tache => {
      const carte = document.createElement("li");
      carte.className = "tache";
      carte.draggable = true;
      carte.dataset.id = String(tache.id);

      if (["Haute", "Moyenne", "Basse"].includes(tache.priorite)) {
        carte.classList.add(tache.priorite);
      }

      if (statut === "retard") {
        carte.classList.add("retard");
      }

      carte.addEventListener("dragstart", function (e) {
        tacheEnCoursDeplacement = tache.id;
        carte.classList.add("en-glissement");
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(tache.id));
      });

      carte.addEventListener("dragend", function () {
        carte.classList.remove("en-glissement");
        tacheEnCoursDeplacement = null;
      });

      carte.appendChild(creerElement(
        "strong",
        statut === "termine" ? "titre-termine" : "",
        String(tache.titre || "")
      ));

      carte.appendChild(creerElement(
        "div",
        "membre",
        "👤 " + (tache.membre || "Sans membre")
      ));

      carte.appendChild(creerElement(
        "div",
        "priorite",
        "❗ Priorité : " + String(tache.priorite || "")
      ));

      carte.appendChild(creerElement(
        "div",
        "date",
        "🚀 Date de départ : " + formaterDate(tache.dateDepart)
      ));

      carte.appendChild(creerElement(
        "div",
        "date",
        "📅 Date limite : " +
          formaterDate(tache.echeance || tache.date) +
          (statut === "retard" ? " ⏰ EN RETARD" : "")
      ));

      afficherSousTachesCarte(tache, carte);

      const actions = document.createElement("div");
      actions.className = "actions";

      if (statut !== "termine") {
        const boutonTerminer = creerElement("button", "", "🏁 Terminer");
        boutonTerminer.type = "button";
        boutonTerminer.addEventListener("click", () => terminerTache(tache.id));
        actions.appendChild(boutonTerminer);
      }

      const boutonModifier = creerElement("button", "", "✏️ Modifier");
      boutonModifier.type = "button";
      boutonModifier.addEventListener("click", () => ouvrirModification(tache.id));
      actions.appendChild(boutonModifier);

      const boutonSupprimer = creerElement("button", "supprimer", "🗑️");
      boutonSupprimer.type = "button";
      boutonSupprimer.addEventListener("click", () => supprimer(tache.id));
      actions.appendChild(boutonSupprimer);

      carte.appendChild(actions);
      liste.appendChild(carte);
    });

    const compteur = document.getElementById("compteur-" + statut);
    if (compteur) compteur.textContent = tachesDeLaColonne.length;
  }

  // Barre de progression
  const total = taches.length;
  const terminees = taches.filter(t => t.statut === "termine").length;
  const progression = total === 0 ? 0 : Math.round(terminees / total * 100);

  const avancement = document.getElementById("avancement");
  const pourcentage = document.getElementById("pourcentage");

  if (avancement) avancement.value = progression;
  if (pourcentage) pourcentage.textContent = progression + " % terminé";

  sauvegarder();
}

// 14. Terminer une tâche
function terminerTache(id) {
  const tache = taches.find(t => t.id === id);
  if (!tache) return;

  tache.statut = "termine";
  tache.statutManuel = true;
  afficher();
}

// 15. Supprimer une tâche
function supprimer(id) {
  if (!confirm("Supprimer cette tâche ?")) return;

  taches = taches.filter(t => t.id !== id);
  afficher();
}

// 16. Supprimer toutes les tâches
document.getElementById("supprimer-toutes").addEventListener("click", function () {
  if (!confirm("Supprimer toutes les tâches ?")) return;

  taches = [];
  afficher();
});

// 17. Ouvrir la fenêtre de modification
function ouvrirModification(id) {
  const tache = taches.find(t => t.id === id);
  if (!tache) return;

  tacheEnModification = id;

  editTitre.value = tache.titre || "";
  editDateDepart.value = tache.dateDepart || "";
  editEcheance.value = tache.echeance || tache.date || "";
  editPriorite.value = tache.priorite || "Moyenne";

  editMembre.replaceChildren();

  membres.forEach(membre => {
    const option = document.createElement("option");
    option.value = membre;
    option.textContent = membre;
    editMembre.appendChild(option);
  });

  if (membres.includes(tache.membre)) {
    editMembre.value = tache.membre;
  }

  sousTachesEdition = (tache.sousTaches || []).map(s => ({
    id: s.id,
    texte: s.texte,
    terminee: Boolean(s.terminee)
  }));

  afficherSousTachesDialog();
  dialog.showModal();
}

// 18. Afficher les sous-tâches dans la fenêtre
function afficherSousTachesDialog() {
  listeSousTachesDialog.replaceChildren();

  sousTachesEdition.forEach(sousTache => {
    const ligne = document.createElement("div");
    ligne.className = "sous-tache-dialog";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = sousTache.terminee;

    checkbox.addEventListener("change", function () {
      sousTache.terminee = checkbox.checked;
    });

    const texte = creerElement("span", "", sousTache.texte);

    const boutonSupprimer = creerElement("button", "", "Supprimer");
    boutonSupprimer.type = "button";
    boutonSupprimer.addEventListener("click", function () {
      sousTachesEdition = sousTachesEdition.filter(s => s.id !== sousTache.id);
      afficherSousTachesDialog();
    });

    ligne.appendChild(checkbox);
    ligne.appendChild(texte);
    ligne.appendChild(boutonSupprimer);

    listeSousTachesDialog.appendChild(ligne);
  });
}

// 19. Ajouter une sous-tâche dans la fenêtre
document.getElementById("ajouter-sous-tache").addEventListener("click", function () {
  const texte = nouvelleSousTache.value.trim();

  if (!texte) return;

  sousTachesEdition.push({
    id: Date.now() + Math.random(),
    texte: texte,
    terminee: false
  });

  nouvelleSousTache.value = "";
  afficherSousTachesDialog();
});

nouvelleSousTache.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    document.getElementById("ajouter-sous-tache").click();
  }
});

// 20. Enregistrer les modifications
formulaireModification.addEventListener("submit", function (evenement) {
  evenement.preventDefault();

  const tache = taches.find(t => t.id === tacheEnModification);
  if (!tache) return;

  if (!membres.includes(editMembre.value)) {
    alert("Choisis un membre existant.");
    return;
  }

  if (editEcheance.value < editDateDepart.value) {
    alert("La date limite doit être après la date de départ.");
    return;
  }

  tache.titre = editTitre.value.trim();
  tache.membre = editMembre.value;
  tache.priorite = editPriorite.value;
  tache.dateDepart = editDateDepart.value;
  tache.echeance = editEcheance.value;
  tache.sousTaches = sousTachesEdition;

  // Recalculer le statut selon les nouvelles dates
  tache.statutManuel = false;

  tacheEnModification = null;
  dialog.close();
  afficher();
});

// 21. Fermer la fenêtre sans enregistrer
document.getElementById("fermer-dialog").addEventListener("click", function () {
  tacheEnModification = null;
  dialog.close();
});

// 22. Glisser-déposer entre les colonnes
const statuts = ["afaire", "encours", "termine", "retard"];

statuts.forEach(statut => {
  const liste = document.getElementById("liste-" + statut);
  if (!liste) return;

  liste.addEventListener("dragover", function (e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  });

  liste.addEventListener("drop", function (e) {
    e.preventDefault();

    const id = Number(e.dataTransfer.getData("text/plain")) ||
      tacheEnCoursDeplacement;

    const tache = taches.find(t => String(t.id) === String(id));
    if (!tache) return;

    tache.statut = statut;
    tache.statutManuel = true;
    tacheEnCoursDeplacement = null;

    afficher();
  });
});

// 23. Mode sombre
// Mode sombre enregistré sur toutes les pages
const boutonModeSombre = document.getElementById("mode-sombre");

// Récupérer le choix enregistré
if (localStorage.getItem("modeSombre") === "oui") {
  document.body.classList.add("sombre");
}

function actualiserBoutonSombre() {
  if (!boutonModeSombre) return;

  boutonModeSombre.textContent =
    document.body.classList.contains("sombre")
      ? "☀️ Mode clair"
      : "🌙 Mode sombre";
}

actualiserBoutonSombre();

if (boutonModeSombre) {
  boutonModeSombre.addEventListener("click", function () {
    document.body.classList.toggle("sombre");

    localStorage.setItem(
      "modeSombre",
      document.body.classList.contains("sombre") ? "oui" : "non"
    );

    actualiserBoutonSombre();
  });
}

// 24. Filtrer et rechercher
filtre.addEventListener("change", afficher);
recherche.addEventListener("input", afficher);

// 25. Exporter les tâches
document.getElementById("exporter").addEventListener("click", function () {
  const blob = new Blob(
    [JSON.stringify(taches, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");

  lien.href = url;
  lien.download = "taches.json";
  lien.click();

  URL.revokeObjectURL(url);
});

// 26. Premier affichage
afficherMembres();
afficher();