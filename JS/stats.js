fetch("https://stats.mainnemare-n.workers.dev/")
  .then(r => r.json())
  .then(data => {
    const groupes = data.data.viewer.accounts[0].rumPageloadEventsAdaptiveGroups;

    let totalVisites = 0;
    let totalPageViews = 0;

    groupes.forEach(groupe => {
      totalVisites += groupe.sum.visits || 0;
      totalPageViews += groupe.count || 0;
    });

    document.getElementById("stats").innerHTML = `
      <div style="font-family: sans-serif; background: #111; color: #fff; padding: 20px; border-radius: 8px; width: max-content;">
        <p><strong>Page vues :</strong> ${totalPageViews}</p>
        <p><strong>Visite sur le site :</strong> ${totalVisites}</p>
      </div>
    `;
  })
  .catch((error) => {
    console.error("Erreur de récupération des statistiques :", error);
    document.getElementById("stats").textContent = "Impossible de charger les stats.";
  });