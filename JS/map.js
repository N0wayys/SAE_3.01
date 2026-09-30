// Map
// Initialize the map and set its view to the specified coordinates and zoom level
const map = L.map('map').setView([49.872407, 2.263799], 16)
L.maplibreGL({
    style: 'https://data.lfmaps.fr/styles/liberty',
}).addTo(map)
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