// ============================================================
// INITIALISATION DE LA CARTE
// ============================================================

// Création de la carte Leaflet
const map = L.map('map').setView([49.872407, 2.263799], 13);

// Position de l'utilisateur.
// Elle sera renseignée lorsque la géolocalisation sera trouvée.
let positionUtilisateur = null;


// Groupe contenant tous les marqueurs des centres.
// Cela permet de les supprimer facilement puis de les recréer
// lorsque la position de l'utilisateur est connue.
const centresLayer = L.layerGroup().addTo(map);


// ============================================================
// FOND DE CARTE
// ============================================================

// Fond de carte LFMaps avec MapLibre GL
L.maplibreGL({
    style: 'https://data.lfmaps.fr/styles/liberty',
}).addTo(map);


// ============================================================
// POLYGONE DE TEST
// ============================================================

// Polygone de test représentant l'IUT d'Amiens - Salouël.
// À supprimer lorsque les véritables zones d'événements
// seront récupérées depuis Supabase.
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


// ============================================================
// CONNEXION À SUPABASE
// ============================================================

// Création du client Supabase.
// La clé utilisée est la clé publique (publishable).
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL = "https://yozuamzdotdtggsdqycq.supabase.co",
    SUPABASE_PUBLISHABLE_KEY = "sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw",
);

console.log("Client Supabase créé :", supabaseClient);


// ============================================================
// CHARGEMENT DES CENTRES D'HÉBERGEMENT
// ============================================================

async function chargerCentres() {

    // Récupération des centres depuis Supabase
    const { data, error } = await supabaseClient
        .schema("sae")
        .rpc("get_centres");

    // Gestion des erreurs
    if (error) {
        console.error(
            "Erreur lors du chargement des centres :",
            error
        );
        return;
    }

    console.log("Centres récupérés :", data);


    // --------------------------------------------------------
    // NETTOYAGE DES ANCIENS MARQUEURS
    // --------------------------------------------------------

    // Si cette fonction est appelée une deuxième fois,
    // par exemple après la géolocalisation de l'utilisateur,
    // on supprime les anciens marqueurs avant de les recréer.
    centresLayer.clearLayers();


    // --------------------------------------------------------
    // PARCOURS DES CENTRES
    // --------------------------------------------------------

    data.forEach(centre => {

        console.log("Centre :", centre.nom_centre);
        console.log("Latitude :", centre.latitude);
        console.log("Longitude :", centre.longitude);


        // Vérification des coordonnées
        if (
            centre.latitude == null ||
            centre.longitude == null
        ) {
            console.error(
                "Coordonnées manquantes pour :",
                centre.nom_centre
            );
            return;
        }


        // ----------------------------------------------------
        // COULEUR DU CENTRE
        // ----------------------------------------------------

        let couleur;

        // Centre complet
        if (centre.capacite_restante <= 0) {
            couleur = "red";
        }

        // 20 % ou moins de places disponibles
        else if (
            centre.capacite_restante <=
            centre.capacite_maximale * 0.2
        ) {
            couleur = "orange";
        }

        // Plus de 20 % de places disponibles
        else {
            couleur = "green";
        }


        // ----------------------------------------------------
        // CALCUL DE LA DISTANCE
        // ----------------------------------------------------

        let distanceTexte = "Distance indisponible";

        // Si la position de l'utilisateur est connue,
        // on calcule la distance jusqu'au centre.
        if (positionUtilisateur) {

            const distance = map.distance(
                positionUtilisateur,
                L.latLng(
                    centre.latitude,
                    centre.longitude
                )
            );

            // Moins d'un kilomètre : affichage en mètres
            if (distance < 1000) {
                distanceTexte = `${Math.round(distance)} m`;
            }

            // À partir d'un kilomètre : affichage en kilomètres
            else {
                distanceTexte =
                    `${(distance / 1000).toFixed(1)} km`;
            }
        }


        // ----------------------------------------------------
        // POPUP DU CENTRE
        // ----------------------------------------------------

        const popupCentre = `
            <div class="popup-centre-contenu">

                <div class="popup-centre-titre">
                    🏠 ${centre.nom_centre}
                </div>

                <div class="popup-centre-adresse">
                    📍 ${centre.adresse}
                </div>

                <div class="popup-centre-infos">

                    <div class="popup-info">
                        <span>📏 Distance</span>
                        <strong>${distanceTexte}</strong>
                    </div>

                    <div class="popup-info">
                        <span>Places disponibles</span>
                        <strong>
                            ${centre.capacite_restante}
                            /
                            ${centre.capacite_maximale}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>État</span>
                        <strong>${centre.etat}</strong>
                    </div>

                    <div class="popup-info">
                        <span>♿ PMR</span>
                        <strong>
                            ${centre.accessibilite_pmr ? "Oui" : "Non"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🐶 Animaux</span>
                        <strong>
                            ${centre.acceuil_animaux ? "Oui" : "Non"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🚿 Sanitaires</span>
                        <strong>
                            ${centre.sanitaires ? "Oui" : "Non"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🍽️ Restauration</span>
                        <strong>
                            ${centre.restauration ? "Oui" : "Non"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🕐 Actualisation</span>
                        <strong>
                            ${new Date(
                                centre.derniere_actualisation
                            ).toLocaleString('fr-FR')}
                        </strong>
                    </div>

                </div>

            </div>
        `;


        // ----------------------------------------------------
        // ICÔNE DU CENTRE
        // ----------------------------------------------------

        // On utilise un emoji 🏠 pour représenter le centre.
        // La couleur dépend du nombre de places disponibles.
        const iconeCentre = L.divIcon({
            className: '',
            html: `
                <div
                    class="icone-centre"
                    style="color: ${couleur};"
                >
                    🏠
                </div>
            `,
            iconSize: [35, 35],
            iconAnchor: [17, 17]
        });


        // ----------------------------------------------------
        // MARQUEUR DU CENTRE
        // ----------------------------------------------------

        const marqueurCentre = L.marker([
            centre.latitude,
            centre.longitude
        ], {
            icon: iconeCentre
        })
        .bindPopup(popupCentre, {
            className: 'popup-centre'
        });


        // Ajout du marqueur dans le groupe des centres
        centresLayer.addLayer(marqueurCentre);

    });
}


// ============================================================
// CHARGEMENT DES INCENDIES
// ============================================================

async function chargerIncendies() {

    // Récupération des incendies depuis Supabase
    const { data, error } = await supabaseClient
        .schema("sae")
        .rpc("get_incendies");

    // Gestion des erreurs
    if (error) {
        console.error(
            "Erreur lors du chargement des incendies :",
            error
        );
        return;
    }

    console.log("Incendies récupérés :", data);


    // Parcours des incendies
    data.forEach(incendie => {

        console.log("Incendie :", incendie.id);
        console.log("Latitude :", incendie.latitude);
        console.log("Longitude :", incendie.longitude);
        console.log("Gravité :", incendie.niveau_gravite);
        console.log("Statut :", incendie.statut_incendie);
        console.log("Commune :", incendie.nom_commune);


        // Vérification des coordonnées
        if (
            incendie.latitude == null ||
            incendie.longitude == null
        ) {
            console.error(
                "Coordonnées manquantes pour l'incendie :",
                incendie.id
            );
            return;
        }


        // ----------------------------------------------------
        // GRAVITÉ DE L'INCENDIE
        // ----------------------------------------------------

        let couleur;
        let rayon;

        switch (incendie.niveau_gravite.toLowerCase()) {

            case "faible":
                couleur = "green";
                rayon = 500;
                break;

            case "moyen":
                couleur = "orange";
                rayon = 1000;
                break;

            case "élevé":
                couleur = "red";
                rayon = 2000;
                break;

            case "critique":
                couleur = "darkred";
                rayon = 3000;
                break;

            default:
                couleur = "gray";
                rayon = 500;
        }


        // ----------------------------------------------------
        // POPUP DE L'INCENDIE
        // ----------------------------------------------------

        const popupIncendie = `
            <div class="popup-incendie-contenu">

                <div class="popup-incendie-titre">
                    🔥 Incendie n°${incendie.id}
                </div>

                <div class="popup-incendie-commune">
                    📍 ${incendie.nom_commune}
                </div>

                <div class="popup-incendie-infos">

                    <div class="popup-info">
                        <span>Gravité</span>
                        <strong
                            class="gravite-${incendie.niveau_gravite.toLowerCase()}"
                        >
                            ${incendie.niveau_gravite}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>Statut</span>
                        <strong>
                            ${incendie.statut_incendie}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>Début</span>
                        <strong>
                            ${new Date(
                                incendie.date_depart_incendie
                            ).toLocaleString('fr-FR')}
                        </strong>
                    </div>

                    ${
                        incendie.date_fin_incendie
                        ? `
                            <div class="popup-info">
                                <span>Fin</span>
                                <strong>
                                    ${new Date(
                                        incendie.date_fin_incendie
                                    ).toLocaleString('fr-FR')}
                                </strong>
                            </div>
                        `
                        : ''
                    }

                </div>

            </div>
        `;


        // ----------------------------------------------------
        // ZONE DE L'INCENDIE
        // ----------------------------------------------------

        // Le cercle reste présent pour représenter
        // la zone approximative de l'incendie.
        L.circle([
            incendie.latitude,
            incendie.longitude
        ], {
            radius: rayon,
            color: couleur,
            fillColor: couleur,
            fillOpacity: 0.25,
            weight: 2
        })
        .addTo(map)
        .bindPopup(popupIncendie, {
            className: 'popup-incendie'
        });


        // ----------------------------------------------------
        // ICÔNE DE L'INCENDIE
        // ----------------------------------------------------

        // Le 🔥 permet de repérer immédiatement l'incendie
        // sur la carte.
        const iconeIncendie = L.divIcon({
            className: '',
            html: `
                <div
                    class="icone-incendie"
                    style="color: ${couleur};"
                >
                    🔥
                </div>
            `,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });


        // ----------------------------------------------------
        // MARQUEUR CENTRAL DE L'INCENDIE
        // ----------------------------------------------------

        L.marker([
            incendie.latitude,
            incendie.longitude
        ], {
            icon: iconeIncendie
        })
        .addTo(map)
        .bindPopup(popupIncendie, {
            className: 'popup-incendie'
        });

    });
}


// ============================================================
// GÉOLOCALISATION DE L'UTILISATEUR
// ============================================================

// Demande au navigateur la position de l'utilisateur.
map.locate({
    setView: false,
    enableHighAccuracy: true
});


// ------------------------------------------------------------
// POSITION TROUVÉE
// ------------------------------------------------------------

map.on('locationfound', function (e) {

    // Sauvegarde de la position.
    positionUtilisateur = e.latlng;

    console.log(
        "Position de l'utilisateur :",
        positionUtilisateur
    );


    // --------------------------------------------------------
    // MARQUEUR DE POSITION
    // --------------------------------------------------------

    const marqueurUtilisateur = L.marker(e.latlng, {
        icon: L.divIcon({
            className: '',
            html: '<div class="position-utilisateur"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        })
    }).addTo(map);

    marqueurUtilisateur.bindPopup("Vous êtes ici");


    // --------------------------------------------------------
    // MISE À JOUR DES CENTRES
    // --------------------------------------------------------

    // On recharge les centres maintenant que nous connaissons
    // la position de l'utilisateur.
    //
    // chargerCentres() commence par vider centresLayer,
    // donc aucun doublon ne sera créé.
    chargerCentres();

});


// ------------------------------------------------------------
// ERREUR DE GÉOLOCALISATION
// ------------------------------------------------------------

map.on('locationerror', function (e) {

    console.log(
        "Position de l'utilisateur indisponible :",
        e.message
    );

});


// ============================================================
// CHARGEMENT INITIAL DES DONNÉES
// ============================================================

// Les données sont chargées dès l'ouverture de la carte.
chargerIncendies();
chargerCentres();