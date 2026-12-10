// ============================================================
// Outils communs aux pages d'administration
// (Demandes, Stats du serveur, Utilisateurs)
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const supabase = createClient(
    'https://yozuamzdotdtggsdqycq.supabase.co',
    'sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw'
);

// Limites du plan GRATUIT de Supabase (jauges de quota). À modifier si le plan change.
export const LIMITES = {
    baseDeDonnees: 500 * 1024 * 1024,   // 500 Mo
    stockage: 1024 * 1024 * 1024,       // 1 Go
    utilisateursActifs: 50000           // 50 000 utilisateurs actifs / mois
};

// Au-delà de ce pourcentage d'une limite, une alerte s'affiche.
export const SEUIL_ALERTE = 0.8;

// Échappe le texte avant de l'insérer dans du HTML.
// INDISPENSABLE : les demandes sont écrites par des utilisateurs.
export function echapperHTML(texte) {
    return String(texte ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

// N'accepte que les liens https (évite les "javascript:" dans une image).
export function urlSure(url) {
    return typeof url === 'string' && /^https:\/\//i.test(url) ? url : null;
}

// Vérifie que la personne connectée est administrateur.
// Sinon : redirection. Retourne l'utilisateur si tout va bien.
export async function exigerAdmin() {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
        window.location.href = 'CompteConnexion.html';
        return null;
    }

    const { data: admin, error } = await supabase
        .schema('sae')
        .from('admins')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle();

    if (error || !admin) {
        window.location.href = '../index.html';
        return null;
    }

    return session.user;
}

export function formaterOctets(octets) {
    if (octets == null) return '–';
    const unites = ['o', 'Ko', 'Mo', 'Go', 'To'];
    let valeur = Number(octets);
    let i = 0;
    while (valeur >= 1024 && i < unites.length - 1) { valeur /= 1024; i++; }
    return `${valeur.toFixed(i === 0 ? 0 : 1).replace('.', ',')} ${unites[i]}`;
}

export function formaterDate(valeur, avecHeure = false) {
    if (!valeur) return '–';
    const date = new Date(valeur);
    if (Number.isNaN(date.getTime())) return '–';
    return avecHeure
        ? date.toLocaleString('fr-FR')
        : date.toLocaleDateString('fr-FR');
}
