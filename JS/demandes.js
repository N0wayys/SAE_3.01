import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient('https://yozuamzdotdtggsdqycq.supabase.co', 'sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw')

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('demandes-container');

  // 1. Récupérer les demandes avec le statut 'pending' dans le schéma 'sae'
  const { data: demandes, error } = await supabase
    .schema('sae')
    .from('pending_submissions')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    container.innerHTML = `<p style="color: red;">Erreur lors du chargement : ${error.message}</p>`;
    return;
  }

  if (!demandes || demandes.length === 0) {
    container.innerHTML = `<p style="color: #666; font-style: italic;">Aucune demande en attente pour le moment (ou accès restreint par les politiques RLS).</p>`;
    return;
  }

  container.innerHTML = ''; // Vider le texte de chargement

  // 2. Afficher chaque demande sous forme de carte
  demandes.forEach((demande) => {
    const card = document.createElement('div');
    card.className = 'demande-card';
    
    const isFeu = demande.type === 'feu';
    const badgeClass = isFeu ? 'demande-badge-feu' : 'demande-badge-refuge';
    const typeLabel = isFeu ? 'Alerte Feu / Incident' : 'Déclaration Refuge';

    let detailsHtml = '';
    if (isFeu) {
      detailsHtml = `
        <p><strong>Type d'alerte :</strong> ${demande.payload.typeIncident || 'N/A'}</p>
        <p><strong>Niveau d'urgence :</strong> ${demande.payload.niveauUrgence || 'N/A'}</p>
        <p><strong>Description :</strong> ${demande.payload.description || 'N/A'}</p>
      `;
    } else {
      detailsHtml = `
        <p><strong>Nom du refuge :</strong> ${demande.payload.nomRefuge || 'N/A'}</p>
        <p><strong>Lieu :</strong> ${demande.payload.lieuRefuge || 'N/A'}</p>
        <p><strong>Envergure :</strong> ${demande.payload.envergureRefuge || 'N/A'}</p>
        <p><strong>Places disponibles :</strong> ${demande.payload.placesRefuge || 'N/A'}</p>
        <p><strong>Description :</strong> ${demande.payload.descriptionRefuge || 'N/A'}</p>
      `;
    }

    let photoHtml = '';
    if (demande.payload.photoUrl) {
      photoHtml = `<div class="demande-photo"><img src="${demande.payload.photoUrl}" alt="Photo justificative"></div>`;
    }

    card.innerHTML = `
      <div class="demande-header">
        <span class="${badgeClass}">${typeLabel}</span>
        <span class="demande-date">Soumis le : ${new Date(demande.created_at).toLocaleString()}</span>
      </div>
      <div style="margin-top: 5px;">
        ${detailsHtml}
        ${photoHtml}
      </div>
      <div class="demande-actions">
        <button class="btn-accept" data-id="${demande.id}" data-action="approved">
          <i class="fa-solid fa-check"></i> Accepter
        </button>
        <button class="btn-reject" data-id="${demande.id}" data-action="rejected">
          <i class="fa-solid fa-xmark"></i> Refuser
        </button>
      </div>
    `;

    container.appendChild(card);
  });

  // Gestion des clics sur les boutons Accepter/Refuser
  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const id = btn.getAttribute('data-id');
    const action = btn.getAttribute('data-action');
    if (!id || !action) return;

    await gererDemande(id, action);
  });
});

// 3. Fonction pour Accepter ou Refuser une demande

async function gererDemande(id, nouveauStatut) {

    const actionTexte =
        nouveauStatut === 'approved' ? 'accepter' : 'refuser';

    if (!confirm(`Voulez-vous vraiment ${actionTexte} cette demande ?`)) {
        return;
    }

    const { data, error } = await supabase
        .schema('sae')
        .from('pending_submissions')
        .update({ status: nouveauStatut })
        .eq('id', id)
        .eq('status', 'pending')
        .select();

    if (error) {
        alert("Erreur lors de la mise à jour : " + error.message);
        console.error(error);
        return;
    }

    // Vérifier qu'une ligne a réellement été modifiée.
    if (!data || data.length === 0) {
        alert(
            "Aucune demande n'a été modifiée. Vérifiez les permissions RLS et le statut actuel."
        );
        console.warn("Aucune ligne modifiée pour la demande :", id);
        return;
    }

    alert(
        `La demande a été ${nouveauStatut === 'approved'
            ? 'acceptée avec succès !'
            : 'refusée avec succès !'}`
    );

    window.location.reload();
}
