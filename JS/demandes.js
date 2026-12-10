import { supabase, echapperHTML, urlSure, exigerAdmin, formaterDate } from './admin-common.js';

// Données des demandes affichées, et localisation validée pour chacune.
const demandesParId = new Map();
const localisations = new Map();

// ------------------------------------------------------------
// Géocodage : adresse / ville  ->  latitude + longitude
// Plusieurs services sont essayés à la suite : si l'un est en panne
// ou bloqué (réseau, bloqueur de pub...), le suivant prend le relais.
// Accepte aussi directement "49.8941, 2.2958".
// ------------------------------------------------------------
const DELAI_MAX_MS = 8000;

async function recupererJSON(url) {
    const controleur = new AbortController();
    const minuteur = setTimeout(() => controleur.abort(), DELAI_MAX_MS);
    try {
        const reponse = await fetch(url, { signal: controleur.signal });
        if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
        return await reponse.json();
    } finally {
        clearTimeout(minuteur);
    }
}

const SERVICES_GEOCODAGE = [
    {
        // API officielle des adresses françaises (gratuite, sans clé)
        nom: 'adresse.data.gouv.fr',
        async chercher(texte) {
            const url = new URL('https://api-adresse.data.gouv.fr/search/');
            url.search = new URLSearchParams({ q: texte, limit: '1' });
            const resultat = (await recupererJSON(url)).features?.[0];
            // Score trop faible : mauvaise correspondance, on laisse la main au service suivant.
            if (!resultat || (resultat.properties.score ?? 1) < 0.5) return null;
            const [longitude, latitude] = resultat.geometry.coordinates;
            return { latitude, longitude, label: resultat.properties.label || texte };
        }
    },
    {
        // OpenStreetMap (même service que la recherche de villes de la carte)
        nom: 'Photon',
        async chercher(texte) {
            const url = new URL('https://photon.komoot.io/api/');
            url.search = new URLSearchParams({
                q: texte, limit: '1', lang: 'fr', lat: '49.8941', lon: '2.2958'
            });
            const resultat = (await recupererJSON(url)).features?.[0];
            if (!resultat) return null;
            const [longitude, latitude] = resultat.geometry.coordinates;
            const p = resultat.properties;
            const label = [p.name, p.postcode, p.city && p.city !== p.name ? p.city : null]
                .filter(Boolean).join(', ');
            return { latitude, longitude, label: label || texte };
        }
    },
    {
        nom: 'Nominatim',
        async chercher(texte) {
            const url = new URL('https://nominatim.openstreetmap.org/search');
            url.search = new URLSearchParams({
                q: texte, format: 'jsonv2', limit: '1', 'accept-language': 'fr'
            });
            const resultat = (await recupererJSON(url))?.[0];
            if (!resultat) return null;
            return {
                latitude: Number(resultat.lat),
                longitude: Number(resultat.lon),
                label: String(resultat.display_name || texte).split(',').slice(0, 3).join(', ')
            };
        }
    }
];

async function geocoder(texte) {
    const coordonnees = texte.match(
        /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/
    );

    if (coordonnees) {
        const latitude = Number(coordonnees[1]);
        const longitude = Number(coordonnees[2]);
        if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) {
            return { latitude, longitude, label: `${latitude}, ${longitude}` };
        }
        return null;
    }

    let servicesEnPanne = 0;

    for (const service of SERVICES_GEOCODAGE) {
        try {
            const resultat = await service.chercher(texte);
            if (resultat) return resultat;
        } catch (erreur) {
            servicesEnPanne++;
            console.warn(`Géocodage « ${service.nom} » indisponible :`, erreur.message);
        }
    }

    // Aucun service n'a répondu (≠ lieu introuvable)
    if (servicesEnPanne === SERVICES_GEOCODAGE.length) {
        throw new Error(
            'aucun service de localisation n’est joignable (réseau ou bloqueur de contenu ?). ' +
            'Vous pouvez saisir directement « latitude, longitude ».'
        );
    }

    return null;
}

function afficherLocalisation(id, texte, ok = true) {
    const zone = document.getElementById(`locres-${id}`);
    if (!zone) return;
    zone.textContent = texte;
    zone.dataset.etat = ok ? 'ok' : 'erreur';
}

async function verifierLocalisation(id) {
    const champ = document.getElementById(`loc-${id}`);
    const texte = champ.value.trim();
    if (!texte) {
        afficherLocalisation(id, 'Saisissez une adresse, une ville ou « latitude, longitude ».', false);
        return null;
    }

    afficherLocalisation(id, 'Recherche en cours…');
    try {
        const resultat = await geocoder(texte);
        if (!resultat) {
            localisations.delete(id);
            afficherLocalisation(id, 'Lieu introuvable. Précisez l’adresse.', false);
            return null;
        }
        localisations.set(id, resultat);
        afficherLocalisation(
            id,
            `📍 ${resultat.label} (${resultat.latitude.toFixed(4)}, ${resultat.longitude.toFixed(4)})`
        );
        return resultat;
    } catch (erreur) {
        console.error(erreur);
        afficherLocalisation(id, 'Erreur de géocodage : ' + erreur.message, false);
        return null;
    }
}

// ------------------------------------------------------------
// Affichage des demandes
// ------------------------------------------------------------
function construireCarte(demande) {
    const id = String(demande.id);
    const p = demande.payload ?? {};
    const isFeu = demande.type === 'feu';
    const champ = (v) => echapperHTML(v || 'N/A');

    const details = isFeu
        ? `
        <p><strong>Type d'alerte :</strong> ${champ(p.typeIncident)}</p>
        <p><strong>Niveau d'urgence :</strong> ${champ(p.niveauUrgence)}</p>
        <p><strong>Lieu indiqué :</strong> ${champ(p.lieuIncident)}</p>
        <p><strong>Description :</strong> ${champ(p.description)}</p>`
        : `
        <p><strong>Nom du refuge :</strong> ${champ(p.nomRefuge)}</p>
        <p><strong>Lieu :</strong> ${champ(p.lieuRefuge)}</p>
        <p><strong>Envergure :</strong> ${champ(p.envergureRefuge)}</p>
        <p><strong>Places disponibles :</strong> ${champ(p.placesRefuge)}</p>
        <p><strong>Description :</strong> ${champ(p.descriptionRefuge)}</p>`;

    const photo = urlSure(p.photoUrl);
    const photoHtml = photo
        ? `<div class="demande-photo"><img src="${echapperHTML(photo)}" alt="Photo justificative"></div>`
        : '';

    // Lieu proposé par défaut + position éventuellement transmise (GPS du signalement)
    const lieuInitial = isFeu ? (p.lieuIncident || '') : (p.lieuRefuge || '');
    const latitude = Number(p.latitude);
    const longitude = Number(p.longitude);
    let infoLoc = 'Cliquez sur « Vérifier » pour localiser la demande.';

    if (p.latitude != null && Number.isFinite(latitude) && Number.isFinite(longitude)) {
        localisations.set(id, {
            latitude, longitude,
            label: p.locationLabel || lieuInitial || 'Position transmise avec le signalement'
        });
        infoLoc = `📍 Position transmise : ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
    }

    const carte = document.createElement('div');
    carte.className = 'demande-card';
    carte.innerHTML = `
      <div class="demande-header">
        <span class="${isFeu ? 'demande-badge-feu' : 'demande-badge-refuge'}">
          ${isFeu ? 'Alerte Feu / Incident' : 'Déclaration Refuge'}
        </span>
        <span class="demande-date">Soumis le : ${echapperHTML(formaterDate(demande.created_at, true))}</span>
      </div>
      <div style="margin-top: 5px;">
        ${details}
        ${photoHtml}
      </div>

      <div class="demande-localisation">
        <label for="loc-${echapperHTML(id)}">Localisation sur la carte</label>
        <div class="demande-localisation-ligne">
          <input type="text" id="loc-${echapperHTML(id)}" value="${echapperHTML(lieuInitial)}"
                 placeholder="Adresse, ville ou « latitude, longitude »" autocomplete="off">
          <button type="button" class="btn-verifier-lieu" data-id="${echapperHTML(id)}">
            <i class="fa-solid fa-location-dot"></i> Vérifier
          </button>
        </div>
        <p class="demande-localisation-resultat" id="locres-${echapperHTML(id)}"
           aria-live="polite" data-etat="ok">${echapperHTML(infoLoc)}</p>
      </div>

      <div class="demande-actions">
        <button class="btn-accept" data-id="${echapperHTML(id)}" data-action="approved">
          <i class="fa-solid fa-check"></i> Accepter
        </button>
        <button class="btn-reject" data-id="${echapperHTML(id)}" data-action="rejected">
          <i class="fa-solid fa-xmark"></i> Refuser
        </button>
      </div>`;
    return carte;
}

function afficherMessageVide(container) {
    container.innerHTML = `<p style="color: #666; font-style: italic;">Aucune demande en attente pour le moment.</p>`;
}

// ------------------------------------------------------------
// Accepter / refuser
// ------------------------------------------------------------
async function gererDemande(id, nouveauStatut, container) {
    const demande = demandesParId.get(id);
    if (!demande) return;

    const misAJour = { status: nouveauStatut };

    if (nouveauStatut === 'approved') {
        // Il faut une position pour pouvoir afficher la demande sur la carte.
        let loc = localisations.get(id);
        if (!loc) loc = await verifierLocalisation(id);
        if (!loc) {
            alert('Impossible d’accepter : indiquez une localisation valide (bouton « Vérifier »).');
            return;
        }

        const quoi = demande.type === 'feu' ? 'ce feu' : 'ce refuge';
        if (!confirm(`Accepter ${quoi} ?\n\nIl sera affiché sur la carte ici :\n${loc.label}\n(${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)})`)) {
            return;
        }

        // Les coordonnées sont enregistrées dans la demande, la carte les lit de là.
        misAJour.payload = {
            ...demande.payload,
            latitude: loc.latitude,
            longitude: loc.longitude,
            locationLabel: loc.label,
            approvedAt: new Date().toISOString()
        };
    } else if (!confirm('Voulez-vous vraiment refuser cette demande ?')) {
        return;
    }

    const { data, error } = await supabase
        .schema('sae')
        .from('pending_submissions')
        .update(misAJour)
        .eq('id', demande.id)
        .eq('status', 'pending')
        .select();

    if (error) {
        alert('Erreur lors de la mise à jour : ' + error.message);
        console.error(error);
        return;
    }

    // Vérifier qu'une ligne a réellement été modifiée.
    if (!data || data.length === 0) {
        alert("Aucune demande n'a été modifiée. Vérifiez les permissions RLS et le statut actuel.");
        return;
    }

    // On retire la carte sans recharger la page.
    container.querySelector(`.demande-card [data-id="${CSS.escape(id)}"]`)?.closest('.demande-card')?.remove();
    demandesParId.delete(id);
    localisations.delete(id);
    if (!container.querySelector('.demande-card')) afficherMessageVide(container);

    alert(nouveauStatut === 'approved'
        ? 'Demande acceptée : elle apparaît maintenant sur la carte.'
        : 'Demande refusée.');
}

// ------------------------------------------------------------
// Démarrage
// ------------------------------------------------------------
document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('demandes-container');

    if (!(await exigerAdmin())) return;

    const { data: demandes, error } = await supabase
        .schema('sae')
        .from('pending_submissions')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

    if (error) {
        container.innerHTML = `<p style="color: red;">Erreur lors du chargement : ${echapperHTML(error.message)}</p>`;
        return;
    }

    if (!demandes || demandes.length === 0) {
        afficherMessageVide(container);
        return;
    }

    container.innerHTML = '';
    demandes.forEach((demande) => {
        demandesParId.set(String(demande.id), demande);
        container.appendChild(construireCarte(demande));
    });

    container.addEventListener('click', async (e) => {
        const bouton = e.target.closest('button');
        if (!bouton) return;
        const id = bouton.getAttribute('data-id');
        if (!id) return;

        if (bouton.classList.contains('btn-verifier-lieu')) {
            await verifierLocalisation(id);
            return;
        }
        const action = bouton.getAttribute('data-action');
        if (action) await gererDemande(id, action, container);
    });

    // Si l'admin modifie le lieu, l'ancienne position n'est plus valable.
    container.addEventListener('input', (e) => {
        if (!e.target.id?.startsWith('loc-')) return;
        const id = e.target.id.slice('loc-'.length);
        localisations.delete(id);
        afficherLocalisation(id, 'Lieu modifié : cliquez sur « Vérifier ».');
    });
});
