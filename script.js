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

// B7 : membres enregistrés
const membresParDefaut = [];

let membres = JSON.parse(localStorage.getItem("membres"));

if (!Array.isArray(membres)) {
  membres = [...membresParDefaut];
}

// Ajouter les anciens membres des tâches si nécessaire
taches.forEach(tache => {
  if (tache.membre && !membres.includes(tache.membre)) {
    membres.push(tache.membre);
  }
});

localStorage.setItem("membres", JSON.stringify(membres));

// 3. Afficher les membres dans les listes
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

// 4. Ajouter un membre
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

  alert("Membre ajouté !");
});

// 5. Ajouter une tâche
formulaire.addEventListener("submit", function (evenement) {
  evenement.preventDefault();

  const nouvelleTache = {
    id: Date.now(),
    titre: champTitre.value.trim(),
    membre: champMembre.value,
    priorite: champPriorite.value,
    dateDepart: champDateDepart.value,
    echeance: champDate.value,
    statut: "afaire"
  };

  taches.push(nouvelleTache);

  formulaire.reset();

  afficher();
});

// 6. Afficher les tâches
function afficher() {
  const statuts = ["afaire", "encours", "termine"];

  localStorage.setItem("taches", JSON.stringify(taches));

  // B5 : récupérer le texte recherché
  const texte = recherche.value.toLowerCase();

  for (const statut of statuts) {
    const liste = document.getElementById("liste-" + statut);
    liste.innerHTML = "";

    // Filtrer par statut, membre et recherche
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

    // Afficher chaque tâche
    for (const tache of tachesDeLaColonne) {
      const li = document.createElement("li");

      li.setAttribute("draggable", "true");
      li.dataset.id = tache.id;
      li.className = "tache " + tache.priorite;

      const dateEcheance = tache.echeance || tache.date;

      const enRetard =
        dateEcheance &&
        new Date(dateEcheance + "T23:59:59") < new Date() &&
        statut !== "termine";

      if (enRetard) {
        li.classList.add("retard");
      }

      // B8 : glisser-déposer
      li.addEventListener("dragstart", function (e) {
        tacheEnCoursDeplacement = tache.id;
        li.classList.add("en-glissement");

        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("id", String(tache.id));
      });

      li.addEventListener("dragend", function () {
        li.classList.remove("en-glissement");
        tacheEnCoursDeplacement = null;
      });

      li.innerHTML = `
        <strong class="${statut === 'termine' ? 'titre-termine' : ''}">
          ${tache.titre}
        </strong>

        <div class="membre">👤 ${tache.membre}</div>

        <div class="priorite">
          ❗ Priorité : ${tache.priorite}
        </div>

        <div class="date">
          🚀 Date de départ : ${tache.dateDepart || "Non définie"}
        </div>

        <div class="date">
          📅 Date limite : ${dateEcheance || "Non définie"}
          ${enRetard ? " ⏰ EN RETARD" : ""}
        </div>

        <div class="actions">
          ${statut !== "afaire"
            ? `<button onclick="deplacer(${tache.id}, -1)">⬅️</button>`
            : ""}

          ${statut !== "termine"
            ? `<button onclick="deplacer(${tache.id}, 1)">➡️</button>`
            : ""}

          <button class="supprimer"
            onclick="supprimer(${tache.id})">🗑️</button>

          <button type="button"
            onclick="modifierlenomdestaches(${tache.id})">✏️</button>
        </div>
      `;

      liste.appendChild(li);
    }

    // Compteur
    document.getElementById("compteur-" + statut).textContent =
      tachesDeLaColonne.length;
  }

  // B6 : calculer la progression du projet
  const total = taches.length;
  const terminees = taches.filter(t => t.statut === "termine").length;

  const progression = total === 0
    ? 0
    : Math.round((terminees / total) * 100);

  document.getElementById("avancement").value = progression;
  document.getElementById("pourcentage").textContent =
    progression + " % terminé";
}

// 7. Déplacer une tâche avec les boutons
function deplacer(id, direction) {
  const statuts = ["afaire", "encours", "termine"];

  const tache = taches.find(t => t.id === id);
  if (!tache) return;

  const position = statuts.indexOf(tache.statut);

  if (
    position + direction >= 0 &&
    position + direction < statuts.length
  ) {
    tache.statut = statuts[position + direction];
  }

  afficher();
}

// 8. Supprimer une tâche
function supprimer(id) {
  if (confirm("Supprimer cette tâche ?")) {
    taches = taches.filter(t => t.id !== id);
    afficher();
  }
}

// 9. Supprimer toutes les tâches
function supprimerTouteslestaches() {
  if (confirm("Supprimer toutes les tâches ?")) {
    taches = [];
    afficher();
  }
}

// 10. Modifier le nom d'une tâche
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

// 11. B8 : glisser-déposer entre les colonnes
const statuts = ["afaire", "encours", "termine"];

statuts.forEach(statut => {
  const liste = document.getElementById("liste-" + statut);

  liste.addEventListener("dragover", function (e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  });

  liste.addEventListener("drop", function (e) {
    e.preventDefault();

    const id = Number(e.dataTransfer.getData("id"));
    const idTache = id || tacheEnCoursDeplacement;

    const tache = taches.find(t => t.id === idTache);

    if (tache) {
      tache.statut = statut;
      afficher();
    }

    tacheEnCoursDeplacement = null;
  });
});

// 12. Mode sombre
const boutonModeSombre = document.getElementById("mode-sombre");

boutonModeSombre.addEventListener("click", function () {
  document.body.classList.toggle("sombre");

  if (document.body.classList.contains("sombre")) {
    boutonModeSombre.textContent = "☀️ Mode clair";
  } else {
    boutonModeSombre.textContent = "🌙 Mode sombre";
  }
});

// 13. Filtrer par membre
filtre.addEventListener("change", afficher);

// B5 : rechercher à chaque saisie
recherche.addEventListener("input", afficher);

// B9 : exporter les tâches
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

// 14. Affichage initial
afficher();