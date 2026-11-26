// ============================================================
// INITIALISATION DE LA CARTE
// ============================================================

// Création de la carte Leaflet
const map = L.map('map').setView([49.872407, 2.263799], 13);



// ============================================================
// RECHERCHE ET SUGGESTIONS DE VILLES
// ============================================================

const champRechercheVille = document.getElementById(
    "recherche-ville"
);

const suggestionsVilles = document.getElementById(
    "suggestions-villes"
);

let temporisationRecherche = null;


// ------------------------------------------------------------
// RECHERCHE DES VILLES
// ------------------------------------------------------------

async function rechercherVilles(recherche) {

    try {

        const url = new URL(
            "https://photon.komoot.io/api/"
        );

        url.search = new URLSearchParams({
            q: recherche,
            limit: "6",
            lang: "fr",
            lat: "49.8941",
            lon: "2.2958"
        });

        const reponse = await fetch(url);

        if (!reponse.ok) {
            throw new Error("Erreur de recherche");
        }

        const donnees = await reponse.json();

        afficherSuggestions(donnees.features);

    } catch (erreur) {

        console.error(
            "Erreur lors de la recherche des villes :",
            erreur
        );

        suggestionsVilles.innerHTML = "";

    }
}


// ------------------------------------------------------------
// AFFICHAGE DES SUGGESTIONS
// ------------------------------------------------------------


function afficherSuggestions(resultats) {

    suggestionsVilles.innerHTML = "";

    // --------------------------------------------------------
    // SUPPRESSION DES DOUBLONS
    // --------------------------------------------------------

    const villesUniques = new Map();

    resultats.forEach(resultat => {

        const proprietes = resultat.properties;

        // On privilégie les villes et communes.
        const type = proprietes.type;

        if (
            type !== "city" &&
            type !== "town" &&
            type !== "village" &&
            type !== "municipality"
        ) {
            return;
        }

        const nom = proprietes.name ?? "Ville inconnue";
        const codePostal = proprietes.postcode ?? "";
        const departement = proprietes.state ?? "";

        // Normalisation du nom pour éviter les différences
        // liées aux majuscules ou aux accents.
        const nomNormalise = nom
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toLowerCase();

        // Une ville est identifiée par son nom et son département.
        const cle = `${nomNormalise}-${departement.toLowerCase()}`;

        const resultatExistant = villesUniques.get(cle);

        // On conserve le résultat possédant le code postal
        // lorsqu'un doublon est détecté.
        if (
            !resultatExistant ||
            (
                !resultatExistant.properties.postcode &&
                codePostal
            )
        ) {
            villesUniques.set(cle, resultat);
        }

    });


    // --------------------------------------------------------
    // AFFICHAGE DES SUGGESTIONS UNIQUES
    // --------------------------------------------------------

    villesUniques.forEach(resultat => {

        const proprietes = resultat.properties;

        const nom = proprietes.name ?? "Ville inconnue";
        const codePostal = proprietes.postcode ?? "";
        const departement = proprietes.state ?? "";

        const suggestion = document.createElement("div");

        suggestion.className = "suggestion-ville";

        const nomVille = document.createElement("strong");
        nomVille.textContent = nom;

        const informations = document.createElement("span");

        informations.textContent = [
            codePostal,
            departement
        ].filter(Boolean).join(" - ");

        suggestion.appendChild(nomVille);
        suggestion.appendChild(informations);

        // Déplacement vers la ville sélectionnée.
        suggestion.addEventListener("click", () => {

            const [longitude, latitude] =
                resultat.geometry.coordinates;

            map.flyTo(
                [latitude, longitude],
                13,
                {
                    animate: true,
                    duration: 1.5
                }
            );

            champRechercheVille.value =
                `${nom} ${codePostal}`.trim();

            suggestionsVilles.innerHTML = "";

        });

        suggestionsVilles.appendChild(suggestion);

    });

}



// ------------------------------------------------------------
// DÉTECTION DE LA SAISIE
// ------------------------------------------------------------

champRechercheVille.addEventListener("input", () => {

    const recherche = champRechercheVille.value.trim();

    clearTimeout(temporisationRecherche);

    suggestionsVilles.innerHTML = "";

    // Il faut au moins 3 caractères.
    if (recherche.length < 3) {
        return;
    }

    // Attend 300 ms après la dernière frappe.
    temporisationRecherche = setTimeout(() => {

        rechercherVilles(recherche);

    }, 300);

});


// ------------------------------------------------------------
// FERMETURE DES SUGGESTIONS
// ------------------------------------------------------------

document.addEventListener("click", (e) => {

    if (
        !champRechercheVille.contains(e.target) &&
        !suggestionsVilles.contains(e.target)
    ) {
        suggestionsVilles.innerHTML = "";
    }

});


// Position de l'utilisateur.
// Elle sera renseignée lorsque la géolocalisation sera trouvée.
let positionUtilisateur = null;

// Marqueur représentant la position de l'utilisateur.
let marqueurUtilisateur = null;


// Groupe contenant tous les marqueurs des centres.
// Cela permet de les supprimer facilement puis de les recréer
// lorsque la position de l'utilisateur est connue.
const centresLayer = L.layerGroup().addTo(map);
// Groupe contenant les marqueurs et les zones des incendies.
const incendiesLayer = L.layerGroup().addTo(map);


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
const SUPABASE_URL = "https://yozuamzdotdtggsdqycq.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Client Supabase créé :", supabaseClient);

// ============================================================
// SÉCURISATION DU HTML
// ============================================================

function echapperHTML(texte) {

    return String(texte ?? "").replace(/[&<>"']/g, caractere => {

        const caracteresHTML = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return caracteresHTML[caractere];
    });
}

// ============================================================
// CHARGEMENT DES CENTRES D'HÉBERGEMENT
// ============================================================

async function chargerCentres() {

    // Récupération des centres depuis Supabase
    const { data, error } = await supabaseClient
        .schema("sae")
        .rpc("get_shelters");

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

        console.log("Centre :", centre.name);
        console.log("Latitude :", centre.latitude);
        console.log("Longitude :", centre.longitude);


        // Vérification des coordonnées
        if (
            centre.latitude == null ||
            centre.longitude == null
        ) {
            console.error(
                "Coordonnées manquantes pour :",
                centre.name
            );
            return;
        }


        // ----------------------------------------------------
        // COULEUR DU CENTRE
        // ----------------------------------------------------

        let couleur;

        // Centre complet
        if (centre.available_capacity <= 0) {
            couleur = "red";
        }

        // 20 % ou moins de places disponibles
        else if (
            centre.available_capacity <=
            centre.max_capacity * 0.2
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
                    🏠 ${centre.name}
                </div>

                <div class="popup-centre-adresse">
                    📍 ${centre.address ?? "Adresse indisponible"}
                </div>

                <div class="popup-centre-infos">

                    <div class="popup-info">
                        <span>📏 Distance</span>
                        <strong>${distanceTexte}</strong>
                    </div>

                    <div class="popup-info">
                        <span>Places disponibles</span>
                        <strong>
                            ${centre.available_capacity ?? 0}
                            /
                            ${centre.max_capacity ?? 0}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>État</span>
                        <strong>${centre.status ?? "Inconnu"}</strong>
                    </div>

                    <div class="popup-info">
                        <span>♿ PMR</span>
                        <strong>
                            ${centre.is_wheelchair_accessible ? "Oui" : "Non"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🐶 Animaux</span>
                        <strong>
                            ${centre.accepts_pets ? "Oui" : "Non"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🚿 Sanitaires</span>
                        <strong>
                            ${centre.has_restrooms ? "Oui" : "Non"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🍽️ Restauration</span>
                        <strong>
                            ${centre.has_food_service ? "Oui" : "Non"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🕐 Actualisation</span>
                        <strong>
                            ${
                                centre.updated_at
                                    ? new Date(
                                        centre.updated_at
                                    ).toLocaleString("fr-FR")
                                    : "Non renseignée"
                            }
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
            className: "",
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
            className: "popup-centre"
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
        .rpc("get_fires");

    // Gestion des erreurs
    if (error) {
        console.error(
            "Erreur lors du chargement des incendies :",
            error
        );
        return;
    }

    console.log("Incendies récupérés :", data);


    // --------------------------------------------------------
    // NETTOYAGE DES ANCIENS MARQUEURS ET DES ZONES
    // --------------------------------------------------------

    // On supprime les anciens éléments avant de les recréer.
    incendiesLayer.clearLayers();


    // --------------------------------------------------------
    // PARCOURS DES INCENDIES
    // --------------------------------------------------------

    data.forEach(incendie => {

        console.log("Incendie :", incendie.id);
        console.log("Latitude :", incendie.latitude);
        console.log("Longitude :", incendie.longitude);
        console.log("Gravité :", incendie.severity);
        console.log("Statut :", incendie.status);
        console.log("Commune :", incendie.municipality_name);


        // Vérification des coordonnées
        if (
            incendie.latitude == null ||
            incendie.longitude == null ||
            !Number.isFinite(Number(incendie.latitude)) ||
            !Number.isFinite(Number(incendie.longitude)) ||
            Math.abs(Number(incendie.latitude)) > 90 ||
            Math.abs(Number(incendie.longitude)) > 180
        ) {
            console.error(
                "Coordonnées invalides pour l'incendie :",
                incendie.id
            );
            return;
        }


        // ----------------------------------------------------
        // GRAVITÉ DE L'INCENDIE
        // ----------------------------------------------------

        let couleur;
        let rayon;

        const gravite = String(
            incendie.severity ?? ""
        ).trim().toLowerCase();

        switch (gravite) {

            case "faible":
                couleur = "green";
                rayon = 500;
                break;

            case "moyen":
                couleur = "orange";
                rayon = 1000;
                break;

            case "élevé":
            case "eleve":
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


        // Si un rayon est renseigné dans Supabase,
        // il remplace le rayon défini selon la gravité.
        const rayonPersonnalise = Number(incendie.radius_meters);

        if (
            incendie.radius_meters != null &&
            Number.isFinite(rayonPersonnalise) &&
            rayonPersonnalise > 0
        ) {
            rayon = rayonPersonnalise;
        }


        // ----------------------------------------------------
        // PRÉPARATION DES DONNÉES POUR LE POPUP
        // ----------------------------------------------------

        // Les données textuelles sont échappées avant
        // leur insertion dans le HTML.
        const idSecurise = echapperHTML(incendie.id);

        const communeSecurisee = echapperHTML(
            incendie.municipality_name ?? "Commune inconnue"
        );

        const graviteSecurisee = echapperHTML(
            incendie.severity ?? "Inconnue"
        );

        const statutSecurise = echapperHTML(
            incendie.status ?? "Inconnu"
        );


        // Préparation de la date de début
        let dateDebut = "Non renseigné";

        if (incendie.started_at) {

            const date = new Date(incendie.started_at);

            if (!Number.isNaN(date.getTime())) {
                dateDebut = date.toLocaleString("fr-FR");
            }
        }


        // Préparation de la date de fin
        let dateFin = "";

        if (incendie.ended_at) {

            const date = new Date(incendie.ended_at);

            if (!Number.isNaN(date.getTime())) {
                dateFin = date.toLocaleString("fr-FR");
            }
        }


        // ----------------------------------------------------
        // POPUP DE L'INCENDIE
        // ----------------------------------------------------

        const popupIncendie = `
            <div class="popup-incendie-contenu">

                <div class="popup-incendie-titre">
                    🔥 Incendie n°${idSecurise}
                </div>

                <div class="popup-incendie-commune">
                    📍 ${communeSecurisee}
                </div>

                <div class="popup-incendie-infos">

                    <div class="popup-info">
                        <span>Gravité</span>
                        <strong class="gravite-${echapperHTML(gravite)}">
                            ${graviteSecurisee}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>Statut</span>
                        <strong>${statutSecurise}</strong>
                    </div>

                    <div class="popup-info">
                        <span>Début</span>
                        <strong>${echapperHTML(dateDebut)}</strong>
                    </div>

                    ${
                        dateFin
                        ? `
                            <div class="popup-info">
                                <span>Fin</span>
                                <strong>${echapperHTML(dateFin)}</strong>
                            </div>
                        `
                        : ""
                    }

                </div>

            </div>
        `;


        // ----------------------------------------------------
        // ZONE DE L'INCENDIE
        // ----------------------------------------------------

        const zoneIncendie = L.circle([
            Number(incendie.latitude),
            Number(incendie.longitude)
        ], {
            radius: rayon,
            color: couleur,
            fillColor: couleur,
            fillOpacity: 0.25,
            weight: 2
        })
        .bindPopup(popupIncendie, {
            className: "popup-incendie"
        });

        // Ajout dans le groupe dédié aux incendies
        incendiesLayer.addLayer(zoneIncendie);


        // ----------------------------------------------------
        // ICÔNE DE L'INCENDIE
        // ----------------------------------------------------

        const iconeIncendie = L.divIcon({
            className: "",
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

        const marqueurIncendie = L.marker([
            Number(incendie.latitude),
            Number(incendie.longitude)
        ], {
            icon: iconeIncendie
        })
        .bindPopup(popupIncendie, {
            className: "popup-incendie"
        });

        // Ajout dans le même groupe
        incendiesLayer.addLayer(marqueurIncendie);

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

    // Création du marqueur s'il n'existe pas encore.
    if (marqueurUtilisateur === null) {

        marqueurUtilisateur = L.marker(e.latlng, {
            icon: L.divIcon({
                className: '',
                html: '<div class="position-utilisateur"></div>',
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            })
        }).addTo(map);

        marqueurUtilisateur.bindPopup("Vous êtes ici");

    } else {

        // Mise à jour de la position du marqueur existant.
        marqueurUtilisateur.setLatLng(e.latlng);

    }


    // --------------------------------------------------------
    // MISE À JOUR DES CENTRES
    // --------------------------------------------------------

    // On recharge les centres pour recalculer les distances.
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