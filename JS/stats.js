
    fetch("https://stats.mainnemare-n.workers.dev/") // ton URL de Worker
    .then(r => r.json())
    .then(data => {
        const jours = data.data.viewer.zones[0].httpRequests1dGroups;

        const total = (f) => jours.reduce((s, j) => s + f(j), 0);
        const requetes = total(j => j.sum.requests);
        const visiteurs = total(j => j.uniq.uniques);
        const cache = total(j => j.sum.cachedRequests);
        const octets = total(j => j.sum.bytes);

        document.getElementById("stats").innerHTML = `
        <p>Requêtes (7 jours) : <strong>${requetes}</strong></p>
        <p>Visiteurs uniques (somme quotidienne) : <strong>${visiteurs}</strong></p>
        <p>Requêtes en cache : <strong>${cache}</strong></p>
        <p>Bande passante : <strong>${(octets / 1e6).toFixed(1)} Mo</strong></p>
        `;
    })
    .catch(() => {
        document.getElementById("stats").textContent = "Impossible de charger les stats.";
    });
