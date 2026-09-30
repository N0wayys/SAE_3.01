// Fonction pour récupérer le nombre réel d'utilisateurs depuis votre API Cloudflare
async function recupererUtilisateursActifs() {
  try {
    const reponse = await fetch("https://usercounter.mainnemare-n.workers.dev/api/ping");
    if (!reponse.ok) return;

    const data = await reponse.json();
    
    // Récupère la valeur active (par sécurité, on met 0 si c'est indéfini)
    const utilisateursActifs = data.active !== undefined ? data.active : 0;

    const valeurTexte = document.getElementById("valeur-utilisateurs");

    if (valeurTexte) {
      valeurTexte.textContent = utilisateursActifs;
    }
  } catch (erreur) {
    console.error("Erreur lors de la récupération des statistiques :", erreur);
  }
}

// Lancer une première fois au chargement de la page
recupererUtilisateursActifs();

// Répéter l'appel toutes les 10 secondes pour garder le temps réel
setInterval(recupererUtilisateursActifs, 10000);