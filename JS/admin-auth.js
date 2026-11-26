
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
    'https://yozuamzdotdtggsdqycq.supabase.co',
    'sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw'
);

async function verifierAdministrateur() {
    // Vérifier la connexion
    const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError || !session) {
        window.location.replace('../index.html');
        return;
    }

    // Vérifier les droits administrateur
    const { data: admin, error } = await supabase
        .schema('sae')
        .from('admins')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle();

    if (error) {
        console.error('Erreur de vérification administrateur :', error);
        alert("Impossible de vérifier vos droits administrateur.");
        window.location.replace('../index.html');
        return;
    }

    if (!admin) {
        window.location.replace('../index.html');
    }
}

verifierAdministrateur();
