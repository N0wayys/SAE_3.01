fetch("https://stats.mainnemare-n.workers.dev/")
  .then(r => r.json())
  .then(data => {
    // 1. Affichez les données dans la console pour explorer la structure exacte !
    console.log("Données brutes de l'API:", data);

    const groupes = data.data.viewer.accounts[0].rumPageloadEventsAdaptiveGroups;

    // Variables pour les totaux (Visits, Page views)
    let totalVisites = 0;
    let totalPageViews = 0;

    // Variables pour calculer les moyennes (Load time, LCP, INP, CLS)
    let sumLoadTime = 0;
    let sumLCP = 0;
    let sumINP = 0;
    let sumCLS = 0;
    let validGroupsCount = 0;

    groupes.forEach(groupe => {
      // Calcul des totaux
      totalVisites += groupe.sum.visits || 0;
      totalPageViews += groupe.count || 0; // count correspond généralement aux Page views

      // Récupération des métriques de performance (vérifiez les noms exacts dans votre console)
      // Souvent, Cloudflare les place dans 'groupe.avg'
      if (groupe.avg) {
        sumLoadTime += groupe.avg.pageLoadTime || groupe.avg.sampleInterval || 0;
        sumLCP += groupe.avg.largestContentfulPaint || 0;
        // Selon l'ancienneté de l'API, INP peut s'appeler interactionToNextPaint ou firstInputDelay
        sumINP += groupe.avg.interactionToNextPaint || groupe.avg.firstInputDelay || 0; 
        sumCLS += groupe.avg.cumulativeLayoutShift || 0;
        validGroupsCount++;
      }
    });

    // Calcul des moyennes (pour éviter la division par zéro)
    const avgLoadTime = validGroupsCount ? Math.round(sumLoadTime / validGroupsCount) : 0;
    const avgLCP = validGroupsCount ? Math.round(sumLCP / validGroupsCount) : 0;
    const avgINP = validGroupsCount ? Math.round(sumINP / validGroupsCount) : 0;
    const avgCLS = validGroupsCount ? (sumCLS / validGroupsCount).toFixed(3) : 0;

    // Affichage dans votre page HTML
    document.getElementById("stats").innerHTML = `
      <div style="font-family: sans-serif; background: #111; color: #fff; padding: 20px; border-radius: 8px; width: max-content;">
        <p><strong>Page views :</strong> ${totalPageViews}</p>
        <p><strong>Visits :</strong> ${totalVisites}</p>
        <hr style="border-color: #333; margin: 15px 0;">
        <p><strong>Page load time :</strong> ${avgLoadTime}ms</p>
        <p><strong>LCP :</strong> ${avgLCP}ms</p>
        <p><strong>INP :</strong> ${avgINP}ms</p>
        <p><strong>CLS :</strong> ${avgCLS}</p>
      </div>
    `;
  })
  .catch((error) => {
    console.error("Erreur de récupération des statistiques :", error);
    document.getElementById("stats").textContent = "Impossible de charger les stats.";
  });