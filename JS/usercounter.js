// Fonction pour récupérer le nombre réel d'utilisateurs depuis votre API Cloudflare
async function recupererUtilisateursActifs() {
  try {
    // Remplacez cette URL par l'URL de votre Worker Cloudflare ou de votre backend
    const reponse = await fetch("https://usercounter.mainnemare-n.workers.dev/api/ping");
    if (!reponse.ok) return;

    const data = await reponse.json();
    const utilisateursActifs = data.active; // Le nombre renvoyé par le serveur

    const valeurTexte = document.getElementById("valeur-utilisateurs");

    if (valeurTexte) valeurTexte.textContent = utilisateursActifs;
  } catch (erreur) {
    console.error("Erreur lors de la récupération des statistiques :",erreur);
  }
}

// Lancer une première fois au chargement de la page
recupererUtilisateursActifs();

// Répéter l'appel toutes les 10 secondes pour garder le temps réel
setInterval(recupererUtilisateursActifs, 10000);