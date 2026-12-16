// 1. Récupérer les tâches
let taches = JSON.parse(localStorage.getItem("taches")) || [];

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
let membres = JSON.parse(localStorage.getItem("membres")) || [];

function afficherMembres() {
  const membreSelectionne = champMembre.value;
  const membreFiltre = filtre.value;

  champMembre.innerHTML = `
    <option value="" disabled selected hidden>
      Sélectionner un membre
    </option>
  `;

  filtre.innerHTML = `
    <option value="">Tous les membres</option>
  `;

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

    // Ne pas modifier les tâches déplacées manuellement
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

  const morceaux = date.split("-");

  if (morceaux.length !== 3) return date;

  return `${morceaux[2]}/${morceaux[1]}/${morceaux[0]}`;
}

// 8. Ajouter une tâche
formulaire.addEventListener("submit", function (evenement) {
  evenement.preventDefault();

  if (!membres.includes(champMembre.value)) {
    alert("Ajoute d'abord un membre à l'équipe !");
    return;
  }

  const nouvelleTache = {
    id: Date.now(),
    titre: champTitre.value.trim(),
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

// 9. Afficher les tâches
function afficher() {

  actualiserStatutsAutomatiquement();

  const statuts = ["afaire", "encours", "termine", "retard"];

  localStorage.setItem("taches", JSON.stringify(taches));

  const texte = recherche.value.toLowerCase();

  for (const statut of statuts) {
    const liste = document.getElementById("liste-" + statut);
    liste.innerHTML = "";

    const tachesDeLaColonne = taches.filter(t => {
      return t.statut === statut &&
        (filtre.value === "" || t.membre === filtre.value) &&
        t.titre.toLowerCase().includes(texte);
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

      li.setAttribute("draggable", "true");
      li.dataset.id = tache.id;
      li.className = "tache " + tache.priorite;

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

      li.innerHTML = `
        <strong class="${statut === 'termine' ? 'titre-termine' : ''}">
          ${tache.titre}
        </strong>

        <div class="membre">👤 ${tache.membre}</div>

        <div class="priorite">
          ❗ Priorité : ${tache.priorite}
        </div>

        <div class="date">
          🚀 Date de départ : ${dateDepartFormatee}
        </div>

        <div class="date">
          📅 Date limite : ${dateEcheance}
          ${statut === "retard" ? " ⏰ EN RETARD" : ""}
        </div>

        <div class="actions">
          ${statut !== "termine"
            ? `<button onclick="terminerTache(${tache.id})">🏁 Terminer</button>`
            : ""}

          <button class="supprimer"
            onclick="supprimer(${tache.id})">🗑️</button>

          <button type="button"
            onclick="modifierlenomdestaches(${tache.id})">✏️</button>
        </div>
      `;

      liste.appendChild(li);
    }

    document.getElementById("compteur-" + statut).textContent =
      tachesDeLaColonne.length;
  }

  // Barre de progression
  const total = taches.length;
  const terminees = taches.filter(t => t.statut === "termine").length;

  const progression = total === 0
    ? 0
    : Math.round((terminees / total) * 100);

  document.getElementById("avancement").value = progression;
  document.getElementById("pourcentage").textContent =
    progression + " % terminé";

  localStorage.setItem("taches", JSON.stringify(taches));
}

// 10. Terminer une tâche
function terminerTache(id) {
  const tache = taches.find(t => t.id === id);
  if (!tache) return;

  tache.statut = "termine";
  tache.statutManuel = true;

  afficher();
}

// 11. Supprimer une tâche
function supprimer(id) {
  if (confirm("Supprimer cette tâche ?")) {
    taches = taches.filter(t => t.id !== id);
    afficher();
  }
}

// 12. Supprimer toutes les tâches
function supprimerTouteslestaches() {
  if (confirm("Supprimer toutes les tâches ?")) {
    taches = [];
    afficher();
  }
}

// 13. Modifier le nom d'une tâche
function modifierlenomdestaches(id) {
  const tache = taches.find(t => t.id === id);
  if (!tache) return;

  const nouveauNom = prompt(
    "Entrez le nouveau nom de la tâche :",
    tache.titre
  );

  if (nouveauNom === null || nouveauNom.trim() === "") return;

  tache.titre = nouveauNom.trim();
  afficher();
}

// 14. Glisser-déposer entre les colonnes
const statuts = ["afaire", "encours", "termine", "retard"];

statuts.forEach(statut => {
  const liste = document.getElementById("liste-" + statut);

  liste.addEventListener("dragover", function (e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  });

  liste.addEventListener("drop", function (e) {
    e.preventDefault();

    const id = Number(
      e.dataTransfer.getData("text/plain")
    ) || tacheEnCoursDeplacement;

    const tache = taches.find(t => t.id === id);

    if (!tache) return;

    tache.statut = statut;
    tache.statutManuel = true;

    tacheEnCoursDeplacement = null;

    afficher();
  });
});

// 15. Mode sombre
const boutonModeSombre = document.getElementById("mode-sombre");

boutonModeSombre.addEventListener("click", function () {
  document.body.classList.toggle("sombre");

  if (document.body.classList.contains("sombre")) {
    boutonModeSombre.textContent = "☀️ Mode clair";
  } else {
    boutonModeSombre.textContent = "🌙 Mode sombre";
  }
});

// 16. Filtrer par membre
filtre.addEventListener("change", afficher);

// 17. Rechercher une tâche
recherche.addEventListener("input", afficher);

// 18. Exporter les tâches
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

// 19. Affichage initial
afficher();