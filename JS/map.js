// Map
// Initialize the map and set its view to the specified coordinates and zoom level
const map = L.map('map').setView([49.872407, 2.263799], 16)

//L.maplibreGL({
//    style: 'https://data.lfmaps.fr/styles/liberty',
//}).addTo(map)

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Add a marker to the map at the specified coordinates with a popup
var polygon = L.polygon([
    [49.87290, 2.26300], // Nord-Ouest
    [49.87320, 2.26520], // Nord-Est
    [49.87220, 2.26600], // Est
    [49.86999, 2.26550], // Sud-Est
    [49.86999, 2.26380], // Sud
    [49.87030, 2.26270], // Sud-Ouest
    [49.87240, 2.26260]  // Ouest
]).addTo(map);

polygon.bindPopup("IUT d'Amiens - Salouël");


const supabaseClient = window.supabase.createClient(
    SUPABASE_URL = "https://yozuamzdotdtggsdqycq.supabase.co",
    SUPABASE_PUBLISHABLE_KEY = "sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw",
);

console.log("Client Supabase créé :", supabaseClient);

async function chargerCentres() {
    const { data, error } = await supabaseClient
        .schema("sae")
        .rpc("get_centres");

    if (error) {
        console.error("Erreur lors du chargement des centres :", error);
        return;
    }

    console.log("Centres récupérés :", data);

    data.forEach(centre => {
        console.log("Centre :", centre.nom_centre);
        console.log("Latitude :", centre.latitude);
        console.log("Longitude :", centre.longitude);

        if (centre.latitude == null || centre.longitude == null) {
            console.error("Coordonnées manquantes pour :", centre.nom_centre);
            return;
        }

        L.circleMarker([
            centre.latitude,
            centre.longitude
        ], {
            radius: 10
        })
        .addTo(map)
        .bindPopup(`
            <strong>${centre.nom_centre}</strong><br>
            ${centre.adresse}<br>
            Places restantes : ${centre.capacite_restante}
        `);
    });
/*
    if (data.length > 0) {
        const bounds = data
            .filter(centre => centre.latitude != null && centre.longitude != null)
            .map(centre => [
                centre.latitude,
                centre.longitude
            ]);

        if (bounds.length > 0) {
            map.fitBounds(bounds);
        }
    }
        */
}

chargerCentres();

