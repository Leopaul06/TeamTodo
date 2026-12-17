// 1. Récupérer les données sauvegardées de manière sécurisée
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

// 2. Récupérer les éléments HTML
const formulaire = document.getElementById("formulaire");
const champTitre = document.getElementById("titre");
const champDateDepart = document.getElementById("dateDepart");
const champDate = document.getElementById("echeance");
const champMembre = document.getElementById("membre");
const champPriorite = document.getElementById("priorite");
const filtre = document.getElementById("filter");
const recherche = document.getElementById("recherche");

// 3. Supprimer une seule fois les anciens membres préenregistrés
if (localStorage.getItem("membresInitialisesV2") !== "oui") {
  localStorage.removeItem("membres");
  localStorage.setItem("membresInitialisesV2", "oui");
}

// 4. Liste des membres personnalisés
let membres = chargerDonnees("membres", []);
if (!Array.isArray(membres)) membres = [];

membres = membres.filter(m => typeof m === "string");

function afficherMembres() {
  const membreSelectionne = champMembre.value;
  const membreFiltre = filtre.value;

  // Création sécurisée des options
  champMembre.replaceChildren();

  const optionVide = document.createElement("option");
  optionVide.value = "";
  optionVide.textContent = "Sélectionner un membre";
  optionVide.disabled = true;
  optionVide.hidden = true;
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

  localStorage.setItem("membres", JSON.stringify(membres));
}

afficherMembres();

// 5. Ajouter un membre
const formulaireMembre = document.getElementById("formulaire-membre");
const nouveauMembre = document.getElementById("nouveau-membre");

formulaireMembre.addEventListener("submit", function (evenement) {
  evenement.preventDefault();

  const nom = nouveauMembre.value.trim();

  if (nom === "") return;

  if (membres.some(m => m.toLowerCase() === nom.toLowerCase())) {
    alert("Ce membre existe déjà !");
    return;
  }

  membres.push(nom);

  afficherMembres();
  champMembre.value = nom;
  nouveauMembre.value = "";
});

// 6. Statuts automatiques selon les dates
function actualiserStatutsAutomatiquement() {
  const aujourdHui = new Date();
  aujourdHui.setHours(0, 0, 0, 0);

  taches.forEach(tache => {
    if (tache.statutManuel) return;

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

// 7. Formater les dates en français
function formaterDate(date) {
  if (!date) return "Non définie";

  const morceaux = String(date).split("-");

  if (morceaux.length !== 3) return String(date);

  return `${morceaux[2]}/${morceaux[1]}/${morceaux[0]}`;
}

// 8. Ajouter une tâche
formulaire.addEventListener("submit", function (evenement) {
  evenement.preventDefault();

  if (!membres.includes(champMembre.value)) {
    alert("Ajoute d'abord un membre à l'équipe !");
    return;
  }

  const titre = champTitre.value.trim();

  if (titre === "") return;

  const nouvelleTache = {
    id: Date.now(),
    titre: titre,
    membre: champMembre.value,
    priorite: champPriorite.value,
    dateDepart: champDateDepart.value,
    echeance: champDate.value,
    statut: "afaire",
    statutManuel: false
  };

  taches.push(nouvelleTache);

  formulaire.reset();
  afficher();
});

// 9. Créer un élément avec du texte sécurisé
function creerElement(balise, classe, texte) {
  const element = document.createElement(balise);

  if (classe) {
    element.className = classe;
  }

  // textContent affiche le texte sans exécuter de code HTML ou JavaScript
  element.textContent = texte;

  return element;
}

// 10. Afficher les tâches
function afficher() {
  actualiserStatutsAutomatiquement();

  const statuts = ["afaire", "encours", "termine", "retard"];

  localStorage.setItem("taches", JSON.stringify(taches));

  const texte = recherche.value.toLowerCase();

  for (const statut of statuts) {
    const liste = document.getElementById("liste-" + statut);

    if (!liste) continue;

    liste.replaceChildren();

    const tachesDeLaColonne = taches.filter(t => {
      const titre = String(t.titre || "");

      return t.statut === statut &&
        (filtre.value === "" || t.membre === filtre.value) &&
        titre.toLowerCase().includes(texte);
    });

    // Trier par priorité
    const ordre = {
      Haute: 0,
      Normale: 1,
      Moyenne: 1,
      Basse: 2
    };

    tachesDeLaColonne.sort(
      (a, b) => (ordre[a.priorite] ?? 3) - (ordre[b.priorite] ?? 3)
    );

    for (const tache of tachesDeLaColonne) {
      const li = document.createElement("li");

      li.draggable = true;
      li.dataset.id = String(tache.id);

      // Classes de priorité autorisées uniquement
      li.classList.add("tache");

      if (["Haute", "Moyenne", "Normale", "Basse"].includes(tache.priorite)) {
        li.classList.add(tache.priorite);
      }

      if (statut === "retard") {
        li.classList.add("retard");
      }

      // Début du glisser-déposer
      li.addEventListener("dragstart", function (e) {
        tacheEnCoursDeplacement = tache.id;
        li.classList.add("en-glissement");

        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(tache.id));
      });

      // Fin du glisser-déposer
      li.addEventListener("dragend", function () {
        li.classList.remove("en-glissement");
        tacheEnCoursDeplacement = null;
      });

      const dateEcheance = formaterDate(tache.echeance || tache.date);
      const dateDepartFormatee = formaterDate(tache.dateDepart);

      // Titre : création sécurisée
      const titre = creerElement(
        "strong",
        statut === "termine" ? "titre-termine" : "",
        String(tache.titre || "")
      );
      li.appendChild(titre);

      // Membre
      li.appendChild(creerElement(
        "div",
        "membre",
        "👤 " + String(tache.membre || "")
      ));

      // Priorité
      li.appendChild(creerElement(
        "div",
        "priorite",
        "❗ Priorité : " + String(tache.priorite || "")
      ));

      // Date de départ
      li.appendChild(creerElement(
        "div",
        "date",
        "🚀 Date de départ : " + dateDepartFormatee
      ));

      // Date limite
      li.appendChild(creerElement(
        "div",
        "date",
        "📅 Date limite : " + dateEcheance +
        (statut === "retard" ? " ⏰ EN RETARD" : "")
      ));

      // Boutons d'action
      const actions = document.createElement("div");
      actions.className = "actions";

      if (statut !== "termine") {
        const boutonTerminer = creerElement(
          "button",
          "",
          "🏁 Terminer"
        );

        boutonTerminer.type = "button";
        boutonTerminer.addEventListener("click", function () {
          terminerTache(tache.id);
        });

        actions.appendChild(boutonTerminer);
      }

      const boutonSupprimer = creerElement(
        "button",
        "supprimer",
        "🗑️"
      );

      boutonSupprimer.type = "button";
      boutonSupprimer.addEventListener("click", function () {
        supprimer(tache.id);
      });

      actions.appendChild(boutonSupprimer);

      const boutonModifier = creerElement(
        "button",
        "",
        "✏️"
      );

      boutonModifier.type = "button";
      boutonModifier.addEventListener("click", function () {
        modifierlenomdestaches(tache.id);
      });

      actions.appendChild(boutonModifier);

      li.appendChild(actions);
      liste.appendChild(li);
    }

    const compteur = document.getElementById("compteur-" + statut);

    if (compteur) {
      compteur.textContent = tachesDeLaColonne.length;
    }
  }

  // Barre de progression
  const total = taches.length;
  const terminees = taches.filter(t => t.statut === "termine").length;

  const progression = total === 0
    ? 0
    : Math.round((terminees / total) * 100);

  const avancement = document.getElementById("avancement");
  const pourcentage = document.getElementById("pourcentage");

  if (avancement) avancement.value = progression;

  if (pourcentage) {
    pourcentage.textContent = progression + " % terminé";
  }

  localStorage.setItem("taches", JSON.stringify(taches));
}

// 11. Terminer une tâche
function terminerTache(id) {
  const tache = taches.find(t => t.id === id);
  if (!tache) return;

  tache.statut = "termine";
  tache.statutManuel = true;

  afficher();
}

// 12. Supprimer une tâche
function supprimer(id) {
  if (confirm("Supprimer cette tâche ?")) {
    taches = taches.filter(t => t.id !== id);
    afficher();
  }
}

// 13. Supprimer toutes les tâches
function supprimerTouteslestaches() {
  if (confirm("Supprimer toutes les tâches ?")) {
    taches = [];
    afficher();
  }
}

// 14. Modifier le nom d'une tâche
function modifierlenomdestaches(id) {
  const tache = taches.find(t => t.id === id);
  if (!tache) return;

  const nouveauNom = prompt(
    "Entrez le nouveau nom de la tâche :",
    String(tache.titre || "")
  );

  if (nouveauNom === null || nouveauNom.trim() === "") return;

  tache.titre = nouveauNom.trim();
  afficher();
}

// 15. Glisser-déposer entre les colonnes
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

    const id = Number(
      e.dataTransfer.getData("text/plain")
    ) || tacheEnCoursDeplacement;

    const tache = taches.find(t => String(t.id) === String(id));

    if (!tache) return;

    tache.statut = statut;
    tache.statutManuel = true;

    tacheEnCoursDeplacement = null;

    afficher();
  });
});

// 16. Mode sombre
const boutonModeSombre = document.getElementById("mode-sombre");

boutonModeSombre.addEventListener("click", function () {
  document.body.classList.toggle("sombre");

  if (document.body.classList.contains("sombre")) {
    boutonModeSombre.textContent = "☀️ Mode clair";
  } else {
    boutonModeSombre.textContent = "🌙 Mode sombre";
  }
});

// 17. Filtrer par membre
filtre.addEventListener("change", afficher);

// 18. Rechercher une tâche
recherche.addEventListener("input", afficher);

// 19. Exporter les tâches
document.getElementById("exporter").addEventListener("click", function () {
  const blob = new Blob(
    [JSON.stringify(taches, null, 2)],
    { type: "application/json" }
  );

  const lien = document.createElement("a");
  const url = URL.createObjectURL(blob);

  lien.href = url;
  lien.download = "taches.json";
  lien.click();

  URL.revokeObjectURL(url);
});

// 20. Affichage initial
afficher();