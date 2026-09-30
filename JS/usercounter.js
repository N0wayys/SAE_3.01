// Fonction pour mettre à jour le style du cercle (votre code d'origine)
function mettreAJourCercle(idCercle, valeur, maximum) {
  const cercle = document.getElementById(idCercle);
  if (!cercle) return;

  const progression = Math.min(Math.max(valeur / maximum, 0), 1);
  const angle = progression * 360;

  cercle.style.background = `
    conic-gradient(
      #8b4de8 0deg ${angle}deg,
      #d0d0d0 ${angle}deg 360deg
    )
  `;
}

// Fonction pour récupérer le nombre réel d'utilisateurs depuis votre API Cloudflare
async function recupererUtilisateursActifs() {
  try {
    // Remplacez cette URL par l'URL de votre Worker Cloudflare ou de votre backend
    const reponse = await fetch("https://usercounter.mainnemare-n.workers.dev/api/ping");
    if (!reponse.ok) return;

    const data = await reponse.json();
    const utilisateursActifs = data.active; // Le nombre renvoyé par le serveur
    const maxUtilisateurs = 10; // Votre maximum actuel

    // Mise à jour du DOM
    const cercleUtilisateurs = document.getElementById("progression-utilisateurs");
    const valeurTexte = document.getElementById("valeur-utilisateurs");

    if (cercleUtilisateurs && valeurTexte) {
      // Met à jour le texte (ex: "3/10")
      valeurTexte.textContent = `${utilisateursActifs}/${maxUtilisateurs}`;
      
      // Met à jour le design du cercle
      mettreAJourCercle("progression-utilisateurs", utilisateursActifs, maxUtilisateurs);
    }
  } catch (erreur) {
    console.error("Erreur lors de la récupération des statistiques :",erreur);
  }
}

// Lancer une première fois au chargement de la page
recupererUtilisateursActifs();

// Répéter l'appel toutes les 10 secondes pour garder le temps réel
setInterval(recupererUtilisateursActifs, 10000);