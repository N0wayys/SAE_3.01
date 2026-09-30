fetch("https://stats.mainnemare-n.workers.dev/")
    .then(r => r.json())
    .then(data => {
        // On récupère le tableau des groupes de données RUM
        const groupes = data.data.viewer.accounts[0].rumPageloadEventsAdaptiveGroups;

        // On calcule le total des visites et des événements sur la période
        let totalVisites = 0;
        let totalEvenements = 0;

        groupes.forEach(groupe => {
            totalVisites += groupe.sum.visits || 0;
            totalEvenements += groupe.count || 0;
        });

        // Affichage dans votre page HTML (assurez-vous d'avoir un élément avec l'id "stats")
        document.getElementById("stats").innerHTML = `
            <p>Visites (récentes) : <strong>${totalVisites}</strong></p>
            <p>Événements de chargement : <strong>${totalEvenements}</strong></p>
        `;
    })
    .catch((error) => {
        console.error(error);
        document.getElementById("stats").textContent = "Impossible de charger les stats.";
    });