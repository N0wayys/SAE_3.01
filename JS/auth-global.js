
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
    'https://yozuamzdotdtggsdqycq.supabase.co',
    'sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw'
);

document.addEventListener('DOMContentLoaded', () => {
    const boutonDeconnexion = document.getElementById('btn-deconnexion');

    if (boutonDeconnexion) {
        boutonDeconnexion.addEventListener('click', async (e) => {
            e.preventDefault();

            if (!confirm('Voulez-vous vraiment vous déconnecter ?')) {
                return;
            }

            const { error } = await supabase.auth.signOut();

            if (error) {
                alert('Erreur lors de la déconnexion : ' + error.message);
                console.error(error);
                return;
            }

            // Nettoyage de l'ancienne session locale
            localStorage.removeItem('refugeSession');

            window.location.href = '/index.html';
        });
    }
});
