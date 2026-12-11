// ============================================================
// INITIALISATION DE LA CARTE
// ============================================================

// Création de la carte Leaflet
const map = L.map('map').setView([49.872407, 2.263799], 13);



// ============================================================
// FAVORIS (enregistrés dans le navigateur de l'utilisateur)
// ============================================================

const CLE_STOCKAGE_FAVORIS = "refugeFavoris";

function lireFavoris() {
    try {
        const brut = localStorage.getItem(CLE_STOCKAGE_FAVORIS);
        const liste = brut ? JSON.parse(brut) : [];
        return Array.isArray(liste) ? liste : [];
    } catch (erreur) {
        return [];
    }
}

function sauvegarderFavoris(liste) {
    try {
        localStorage.setItem(CLE_STOCKAGE_FAVORIS, JSON.stringify(liste));
    } catch (erreur) {
        console.warn("Impossible d'enregistrer les favoris :", erreur);
    }
}

function estFavori(cle) {
    return lireFavoris().includes(cle);
}

// Ajoute ou retire un favori. Retourne true si le centre vient d'être ajouté.
function basculerFavori(cle) {
    const liste = lireFavoris();
    const index = liste.indexOf(cle);

    if (index === -1) {
        liste.push(cle);
    } else {
        liste.splice(index, 1);
    }

    sauvegarderFavoris(liste);
    return index === -1;
}

// Identifiant stable d'un centre.
function cleCentre(centre) {
    if (centre.id != null) {
        return String(centre.id);
    }
    return `${centre.name}|${centre.latitude}|${centre.longitude}`;
}

// Met à jour l'apparence d'une étoile (☆ = pas favori, ★ = favori).
function mettreAJourBoutonFavori(bouton) {
    const actif = estFavori(bouton.dataset.cle);
    const action = actif ? "Retirer des favoris" : "Ajouter aux favoris";
    const nom = bouton.dataset.nom;

    bouton.textContent = actif ? "★" : "☆";
    bouton.classList.toggle("actif", actif);
    bouton.setAttribute("aria-pressed", String(actif));
    bouton.setAttribute("aria-label", nom ? `${action} : ${nom}` : action);
    bouton.title = action;
}

// Centres actuellement affichés sur la carte (avec leur identifiant "cle")
// et marqueurs associés, pour pouvoir y aller depuis la recherche.
let centresCharges = [];
const marqueursCentres = new Map();


// ============================================================
// RECHERCHE : FAVORIS, CENTRES ET VILLES
// ============================================================

const champRechercheVille = document.getElementById(
    "recherche-ville"
);

const suggestionsVilles = document.getElementById(
    "suggestions-villes"
);

let temporisationRecherche = null;

// Résultats de villes renvoyés par Photon pour la saisie en cours.
let villesSuggerees = [];


// Retire accents et majuscules pour comparer des textes.
function normaliserTexte(texte) {
    return String(texte ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
}

function formaterDistance(distance) {
    if (distance < 1000) {
        return `${Math.round(distance)} m`;
    }
    return `${(distance / 1000).toFixed(1)} km`;
}

// Distance en mètres entre l'utilisateur et un centre (null si position inconnue).
function distanceVersCentre(centre) {
    if (!positionUtilisateur) {
        return null;
    }
    return map.distance(
        positionUtilisateur,
        L.latLng(centre.latitude, centre.longitude)
    );
}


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

        // La saisie a changé pendant la requête : résultat obsolète.
        if (recherche !== champRechercheVille.value.trim()) {
            return;
        }

        villesSuggerees = donnees.features ?? [];
        rafraichirSuggestions();

    } catch (erreur) {

        console.error(
            "Erreur lors de la recherche des villes :",
            erreur
        );

        villesSuggerees = [];
        rafraichirSuggestions();

    }
}


// ------------------------------------------------------------
// ÉLÉMENTS D'AFFICHAGE
// ------------------------------------------------------------

function ajouterTitreSection(texte) {
    const titre = document.createElement("div");
    titre.className = "suggestions-titre";
    titre.textContent = texte;
    suggestionsVilles.appendChild(titre);
}

function creerBoutonEtoile(centre) {

    const bouton = document.createElement("button");

    bouton.type = "button";
    bouton.className = "btn-favori";
    bouton.dataset.cle = centre.cle;
    bouton.dataset.nom = centre.name ?? "";

    mettreAJourBoutonFavori(bouton);

    bouton.addEventListener("click", (evenement) => {

        // Évite de "cliquer" aussi sur la ligne (déplacement de la carte)
        // et de fermer la liste.
        evenement.stopPropagation();

        basculerFavori(centre.cle);
        rafraichirSuggestions();

    });

    return bouton;
}

function ajouterLigneCentre(centre) {

    const ligne = document.createElement("div");
    ligne.className = "suggestion-centre";

    const texte = document.createElement("div");
    texte.className = "suggestion-texte";

    const nom = document.createElement("strong");
    nom.textContent = `🏠 ${centre.name ?? "Centre sans nom"}`;

    const distance = distanceVersCentre(centre);

    const details = document.createElement("span");
    details.textContent = [
        centre.address,
        distance !== null ? `à ${formaterDistance(distance)}` : null
    ].filter(Boolean).join(" · ");

    texte.appendChild(nom);
    texte.appendChild(details);

    ligne.appendChild(texte);
    ligne.appendChild(creerBoutonEtoile(centre));

    ligne.addEventListener("click", () => allerVersCentre(centre));

    suggestionsVilles.appendChild(ligne);
}

// Centre la carte sur un centre et ouvre sa fenêtre d'informations.
function allerVersCentre(centre) {

    const marqueur = marqueursCentres.get(centre.cle);

    champRechercheVille.value = centre.name ?? "";
    suggestionsVilles.innerHTML = "";
    villesSuggerees = [];

    if (marqueur) {
        map.once("moveend", () => marqueur.openPopup());
    }

    map.flyTo(
        [centre.latitude, centre.longitude],
        16,
        {
            animate: true,
            duration: 1.5
        }
    );
}


// ------------------------------------------------------------
// VILLES : SUPPRESSION DES DOUBLONS ET AFFICHAGE
// ------------------------------------------------------------

function filtrerVillesUniques(resultats) {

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
        const cle = `${normaliserTexte(nom)}-${departement.toLowerCase()}`;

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

    return [...villesUniques.values()];
}

function ajouterLigneVille(resultat) {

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
        villesSuggerees = [];

    });

    suggestionsVilles.appendChild(suggestion);
}


// ------------------------------------------------------------
// LISTE COMPLÈTE : FAVORIS > CENTRES > VILLES
// ------------------------------------------------------------

function rafraichirSuggestions() {

    suggestionsVilles.innerHTML = "";

    const requete = normaliserTexte(champRechercheVille.value);
    const favoris = lireFavoris();

    const correspond = (centre) =>
        requete === "" ||
        normaliserTexte(`${centre.name} ${centre.address ?? ""}`)
            .includes(requete);

    // Favoris : les plus proches d'abord si la position est connue,
    // sinon par ordre alphabétique.
    const centresFavoris = centresCharges
        .filter(c => favoris.includes(c.cle) && correspond(c))
        .sort((a, b) => {
            const da = distanceVersCentre(a);
            const db = distanceVersCentre(b);
            if (da !== null && db !== null) {
                return da - db;
            }
            return String(a.name).localeCompare(String(b.name), "fr");
        });

    // Autres centres : seulement quand l'utilisateur tape quelque chose.
    const autresCentres = requete === ""
        ? []
        : centresCharges
            .filter(c => !favoris.includes(c.cle) && correspond(c))
            .slice(0, 5);

    if (centresFavoris.length > 0) {
        ajouterTitreSection("★ Mes favoris");
        centresFavoris.forEach(ajouterLigneCentre);
    }

    if (autresCentres.length > 0) {
        ajouterTitreSection("Centres");
        autresCentres.forEach(ajouterLigneCentre);
    }

    const villes = filtrerVillesUniques(villesSuggerees);

    if (villes.length > 0) {
        if (suggestionsVilles.childElementCount > 0) {
            ajouterTitreSection("Villes");
        }
        villes.forEach(ajouterLigneVille);
    }
}


// ------------------------------------------------------------
// DÉTECTION DE LA SAISIE
// ------------------------------------------------------------

champRechercheVille.addEventListener("input", () => {

    const recherche = champRechercheVille.value.trim();

    clearTimeout(temporisationRecherche);

    villesSuggerees = [];

    // Favoris et centres : réponse immédiate, sans réseau.
    rafraichirSuggestions();

    // Villes : il faut au moins 3 caractères.
    if (recherche.length < 3) {
        return;
    }

    // Attend 300 ms après la dernière frappe.
    temporisationRecherche = setTimeout(() => {

        rechercherVilles(recherche);

    }, 300);

});

// Champ vide + clic : on propose directement les favoris.
champRechercheVille.addEventListener("focus", rafraichirSuggestions);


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


// ------------------------------------------------------------
// ÉTOILE DANS LA FENÊTRE D'INFORMATIONS D'UN CENTRE
// ------------------------------------------------------------

map.on("popupopen", (evenement) => {

    const element = evenement.popup.getElement();
    const bouton = element
        ? element.querySelector(".btn-favori")
        : null;

    if (!bouton) {
        return;
    }

    mettreAJourBoutonFavori(bouton);

    bouton.addEventListener("click", (e) => {

        e.stopPropagation();

        basculerFavori(bouton.dataset.cle);
        mettreAJourBoutonFavori(bouton);

        // Si la liste de recherche est ouverte, on la met à jour.
        if (suggestionsVilles.childElementCount > 0) {
            rafraichirSuggestions();
        }

    });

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
// DEMANDES VALIDÉES PAR UN ADMINISTRATEUR
// ============================================================
// Quand un admin accepte une demande (page Demandes), elle reste
// enregistrée dans Supabase avec le statut "approved" et ses
// coordonnées. On la transforme ici pour qu'elle s'affiche comme
// un centre ou un incendie normal. Si la fonction SQL n'est pas
// installée, la carte fonctionne comme avant.

let promesseSoumissions = null;

function recupererSoumissionsApprouvees() {

    if (!promesseSoumissions) {

        promesseSoumissions = (async () => {

            const { data, error } = await supabaseClient
                .schema("sae")
                .rpc("get_approved_submissions");

            if (error) {
                console.warn(
                    "Demandes validées indisponibles :",
                    error.message
                );
                return [];
            }

            return Array.isArray(data) ? data : [];

        })();
    }

    return promesseSoumissions;
}

function coordonneesDeSoumission(soumission) {
    const payload = soumission.payload ?? {};
    return {
        latitude: Number(payload.latitude),
        longitude: Number(payload.longitude)
    };
}

function convertirSoumissionEnCentre(soumission) {

    const payload = soumission.payload ?? {};
    const places = Number(payload.placesRefuge);
    const capaciteConnue = Number.isFinite(places) && places >= 0;

    return {
        id: `sub-${soumission.id}`,
        name: payload.nomRefuge || "Refuge sans nom",
        address: payload.locationLabel || payload.lieuRefuge || null,
        ...coordonneesDeSoumission(soumission),
        max_capacity: capaciteConnue ? places : null,
        available_capacity: capaciteConnue ? places : null,
        status: "Validé",
        // Informations non demandées dans le formulaire : "non renseigné"
        is_wheelchair_accessible: null,
        accepts_pets: null,
        has_restrooms: null,
        has_food_service: null,
        updated_at: payload.approvedAt || soumission.created_at
    };
}

// Ramène le niveau d'urgence saisi vers ceux que la carte sait colorer.
function normaliserGravite(valeur) {

    const texte = normaliserTexte(valeur);

    if (/(critique|critical|extreme|tres (eleve|grave))/.test(texte)) return "critique";
    if (/(eleve|haut|high|fort|grave|important)/.test(texte)) return "élevé";
    if (/(moyen|modere|moderate|medium)/.test(texte)) return "moyen";
    if (/(faible|bas|low|leger|mineur)/.test(texte)) return "faible";

    return valeur ?? "";
}

function convertirSoumissionEnIncendie(soumission) {

    const payload = soumission.payload ?? {};

    return {
        id: String(soumission.id).slice(0, 8),
        ...coordonneesDeSoumission(soumission),
        severity: normaliserGravite(payload.niveauUrgence),
        status: "Signalement validé",
        municipality_name:
            payload.locationLabel ||
            payload.lieuIncident ||
            "Commune inconnue",
        started_at: soumission.created_at,
        ended_at: null,
        radius_meters: null
    };
}

// "Oui" / "Non" / "Non renseigné" (quand l'information n'existe pas)
function ouiNon(valeur) {
    if (valeur === true) return "Oui";
    if (valeur === false) return "Non";
    return "Non renseigné";
}


// ============================================================
// CHARGEMENT DES CENTRES D'HÉBERGEMENT
// ============================================================

async function chargerCentres() {

    // Récupération des centres depuis Supabase
    const { data, error } = await supabaseClient
        .schema("sae")
        .rpc("get_shelters");

    // Gestion des erreurs : on continue quand même avec les demandes validées
    if (error) {
        console.error(
            "Erreur lors du chargement des centres :",
            error
        );
    }

    console.log("Centres récupérés :", data);

    // Refuges proposés par les utilisateurs et validés par un admin
    const soumissions = await recupererSoumissionsApprouvees();
    const centresApprouves = soumissions
        .filter(s => s.type === "refuge")
        .map(convertirSoumissionEnCentre);

    const tousLesCentres = [...(error ? [] : (data ?? [])), ...centresApprouves];


    // --------------------------------------------------------
    // NETTOYAGE DES ANCIENS MARQUEURS
    // --------------------------------------------------------

    // Si cette fonction est appelée une deuxième fois,
    // par exemple après la géolocalisation de l'utilisateur,
    // on supprime les anciens marqueurs avant de les recréer.
    centresLayer.clearLayers();
    marqueursCentres.clear();
    centresCharges = [];


    // --------------------------------------------------------
    // PARCOURS DES CENTRES
    // --------------------------------------------------------

    tousLesCentres.forEach(centre => {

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


        // Identifiant stable du centre (sert aux favoris)
        const cle = cleCentre(centre);
        centresCharges.push({ ...centre, cle });


        // ----------------------------------------------------
        // COULEUR DU CENTRE
        // ----------------------------------------------------

        let couleur;

        // Capacité inconnue (refuge validé sans nombre de places)
        if (centre.max_capacity == null || centre.available_capacity == null) {
            couleur = "gray";
        }

        // Centre complet
        else if (centre.available_capacity <= 0) {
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
                    🏠 ${echapperHTML(centre.name)}
                    <button
                        type="button"
                        class="btn-favori"
                        data-cle="${echapperHTML(cle)}"
                        data-nom="${echapperHTML(centre.name)}"
                        aria-pressed="false"
                    >☆</button>
                </div>

                <div class="popup-centre-adresse">
                    📍 ${echapperHTML(centre.address ?? "Adresse indisponible")}
                </div>

                <div class="popup-centre-infos">

                    <div class="popup-info">
                        <span>📏 Distance</span>
                        <strong>${distanceTexte}</strong>
                    </div>

                    <div class="popup-info">
                        <span>Places disponibles</span>
                        <strong>
                            ${centre.available_capacity ?? "?"}
                            /
                            ${centre.max_capacity ?? "?"}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>État</span>
                        <strong>${echapperHTML(centre.status ?? "Inconnu")}</strong>
                    </div>

                    <div class="popup-info">
                        <span>♿ PMR</span>
                        <strong>
                            ${ouiNon(centre.is_wheelchair_accessible)}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🐶 Animaux</span>
                        <strong>
                            ${ouiNon(centre.accepts_pets)}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🚿 Sanitaires</span>
                        <strong>
                            ${ouiNon(centre.has_restrooms)}
                        </strong>
                    </div>

                    <div class="popup-info">
                        <span>🍽️ Restauration</span>
                        <strong>
                            ${ouiNon(centre.has_food_service)}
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
        marqueursCentres.set(cle, marqueurCentre);

    });

    // Les favoris / centres de la recherche sont à jour
    if (suggestionsVilles.childElementCount > 0) {
        rafraichirSuggestions();
    }
}
// ============================================================
// CHARGEMENT DES INCENDIES
// ============================================================

async function chargerIncendies() {

    // Récupération des incendies depuis Supabase
    const { data, error } = await supabaseClient
        .schema("sae")
        .rpc("get_fires");

    // Gestion des erreurs : on continue quand même avec les signalements validés
    if (error) {
        console.error(
            "Erreur lors du chargement des incendies :",
            error
        );
    }

    console.log("Incendies récupérés :", data);

    // Signalements de feu validés par un admin
    const soumissions = await recupererSoumissionsApprouvees();
    const incendiesApprouves = soumissions
        .filter(s => s.type === "feu")
        .map(convertirSoumissionEnIncendie);

    const tousLesIncendies = [...(error ? [] : (data ?? [])), ...incendiesApprouves];


    // --------------------------------------------------------
    // NETTOYAGE DES ANCIENS MARQUEURS ET DES ZONES
    // --------------------------------------------------------

    // On supprime les anciens éléments avant de les recréer.
    incendiesLayer.clearLayers();


    // --------------------------------------------------------
    // PARCOURS DES INCENDIES
    // --------------------------------------------------------

    tousLesIncendies.forEach(incendie => {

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
        let libelleGravite = incendie.severity ?? "Inconnue";

        const gravite = String(
            incendie.severity ?? ""
        ).trim().toLowerCase();

        switch (gravite) {

            case "faible":
            case "low":
                couleur = "green";
                rayon = 500;
                libelleGravite = "Faible";
                break;

            case "moyen":
            case "moderate":
                couleur = "orange";
                rayon = 1000;
                libelleGravite = "Moyen";
                break;

            case "élevé":
            case "eleve":
            case "high":
                couleur = "red";
                rayon = 2000;
                libelleGravite = "Élevé";
                break;

            case "critique":
            case "critical":
                couleur = "darkred";
                rayon = 3000;
                libelleGravite = "Critique";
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
            libelleGravite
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

        // Centre la carte sur la position de l'utilisateur avec une transition fluide
        map.flyTo(e.latlng, 13, {
            animate: true,
            duration: 1.5
        });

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