const SESSION_STORAGE_KEY = 'refugeSession';

function getConnectedAccount() {
  const session = localStorage.getItem(SESSION_STORAGE_KEY);
  return session ? JSON.parse(session) : null;
}

// Durée écoulée entre deux dates, formatée en français ("1 an", "3 mois", "12 jours"...)
function formatDuration(start, end) {
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months--;
    days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }

  if (years >= 1) return `${years} ${years > 1 ? 'ans' : 'an'}`;
  if (months >= 1) return `${months} mois`;
  if (days >= 1) return `${days} ${days > 1 ? 'jours' : 'jour'}`;
  return "Aujourd'hui";
}

// Position actuelle de l'utilisateur (null si refusée ou indisponible).
// Sert à localiser un signalement de feu quand aucun lieu n'est saisi.
function demanderPositionActuelle() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      }),
      () => resolve(null),
      { timeout: 8000, maximumAge: 60000 }
    );
  });
}

function redirectToAccountPage(event) {
  event.preventDefault();
  const accountPage = event.currentTarget.href.replace('NotreCompte.html', '');
  window.location.href = getConnectedAccount()
    ? `${accountPage}NotreCompte.html`
    : `${accountPage}CompteConnexion.html`;
}

// --- Initialisation de Supabase (Doit être en premier pour être accessible partout) ---
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient('https://yozuamzdotdtggsdqycq.supabase.co', 'sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw')

// Global DOMContentLoaded pour s'assurer que tout le HTML est chargé
document.addEventListener('DOMContentLoaded', async function() {
    
    // --- Footer ---
    const footer = document.querySelector('.custom-footer');
    if (footer) {
        const backToTopBtn = footer.querySelector('.back-to-top');
        if (backToTopBtn) {
            backToTopBtn.addEventListener('click', function() {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
            window.addEventListener('scroll', function() {
                backToTopBtn.classList.toggle('is-hidden', window.scrollY <= 300);
            });
        }
    }

    // --- Gestion des pages et authentification ---
    const currentPage = window.location.pathname.split('/').pop().toLowerCase();
    
    // Vérifier la session active Supabase
    const { data: { session } } = await supabase.auth.getSession();
    const currentUser = session ? session.user : null;

    // --- Gestion du clic sur le logo ---
    const logoAccueil = document.getElementById('logo-accueil');

    if (logoAccueil) {
        logoAccueil.addEventListener('click', async function(e) {
            e.preventDefault();

            // Récupération de la session Supabase
            const { data: { session } } = await supabase.auth.getSession();

            // Si personne n'est connecté
            if (!session) {
                window.location.href = 'index.html';
                return;
            }

            // Vérification du statut administrateur
            const { data: admin, error } = await supabase
                .schema('sae')
                .from('admins')
                .select('user_id')
                .eq('user_id', session.user.id)
                .maybeSingle();

            if (error) {
                console.error("Erreur lors de la vérification admin :", error);
                alert("Impossible de vérifier vos droits administrateur.");
                window.location.href = 'index.html';
                return;
            }

            // Redirection selon le rôle
            if (admin) {
                window.location.href = 'Pages/Admin.html';
            } else {
                window.location.href = 'index.html';
            }
        });
    }

    // Sécurité : Si on est sur NotreCompte mais non connecté
    if (currentPage.includes('notrecompte') && !currentUser) {
      window.location.href = 'CompteConnexion.html';
      return;
    }

    // 1. Connexion sur CompteConnexion.html avec Supabase Auth
    const loginButton = document.querySelector('.btn-primary');
    if (currentPage.includes('compteconnexion') && loginButton) {
      loginButton.addEventListener('click', async function(e) {
        e.preventDefault(); 

        const usernameInput = document.getElementById('username');
        const passwordInput = document.getElementById('password');

        if (!usernameInput || !passwordInput) {
          alert("Erreur : champs de connexion introuvables.");
          return;
        }

        const emailOrUsername = usernameInput.value.trim();
        const password = passwordInput.value;

        const { data, error } = await supabase.auth.signInWithPassword({
          email: emailOrUsername,
          password: password,
        });

        if (error) {
          alert('Identifiant ou mot de passe incorrect : ' + error.message);
          return;
        }

        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ email: data.user.email }));
        window.location.href = 'NotreCompte.html';
      });
    }

    // 2. Redirection vers l'inscription depuis CompteConnexion.html
    const registrationLink = document.querySelector('.btn-secondary');
    if (currentPage.includes('compteconnexion') && registrationLink) {
      registrationLink.addEventListener('click', function(e) {
        e.preventDefault();
        window.location.href = 'CompteInscription.html';
      });
    }

    // 3. Validation de l'inscription sur CompteInscription.html avec Supabase Auth
    const registrationButton = document.querySelector('.btn-row .btn-primary') || document.querySelector('.btn-primary');
    if (currentPage.includes('compteinscription') && registrationButton) {
      registrationButton.addEventListener('click', async function(e) {
        e.preventDefault();

        const usernameInput = document.getElementById('username');
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const passwordConfirmationInput = document.getElementById('password-confirmation');

        if (!usernameInput || !emailInput || !passwordInput || !passwordConfirmationInput) {
          alert("Erreur : certains champs du formulaire d'inscription sont introuvables.");
          return;
        }

        const username = usernameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const passwordConfirmation = passwordConfirmationInput.value;

        if (!username || !email || !password || password !== passwordConfirmation) {
          alert('Veuillez remplir tous les champs et confirmer le même mot de passe.');
          return;
        }

        // Inscription dans Supabase Auth
        const { data, error } = await supabase.auth.signUp({
          email: email,
          password: password,
          options: {
            data: {
              username: username
            }
          }
        });

        if (error) {
          alert("Erreur lors de l'inscription : " + error.message);
          return;
        }

        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ email: email, username: username }));
        window.location.href = 'NotreCompte.html';
      });
    }

    // 4. Affichage du profil et gestion de l'avatar via Supabase Storage sur NotreCompte.html
    if (currentPage.includes('notrecompte') && currentUser) {
      const profileName = document.getElementById('profile-title');
      const emailInput = document.getElementById('account-email');

      const username = currentUser.user_metadata?.username || currentUser.email;
      if (profileName) profileName.textContent = username;
      if (emailInput) emailInput.value = currentUser.email;

      // --- Gestion de la photo de profil avec Supabase Storage (Mise à jour / Écrasement) ---
      const btnChangeAvatar = document.getElementById('btn-change-avatar');
      const avatarInput = document.getElementById('avatar-input');
      const avatarContainer = document.getElementById('profile-avatar-container');

      const avatarUrl = currentUser.user_metadata?.avatar_url;
      if (avatarUrl && avatarContainer) {
        avatarContainer.innerHTML = `<img src="${avatarUrl}" alt="Avatar" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
      }

      if (btnChangeAvatar && avatarInput && avatarContainer) {
        btnChangeAvatar.addEventListener('click', function() {
          avatarInput.click();
        });

        avatarInput.addEventListener('change', async function(e) {
          const file = e.target.files[0];
          if (!file) return;

          try {
            const fileExt = file.name.split('.').pop();
            const filePath = `${currentUser.id}-avatar.${fileExt}`;

            const { error: uploadError } = await supabase.storage
              .from('avatars')
              .upload(filePath, file, { upsert: true });

            if (uploadError) throw uploadError;

            const { data: publicURLData } = supabase.storage
              .from('avatars')
              .getPublicUrl(filePath);

            const newAvatarUrl = `${publicURLData.publicUrl}?t=${Date.now()}`;

            const { error: updateError } = await supabase.auth.updateUser({
              data: { avatar_url: newAvatarUrl }
            });

            if (updateError) throw updateError;

            avatarContainer.innerHTML = `<img src="${newAvatarUrl}" alt="Avatar" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;

            alert('Photo de profil mise à jour avec succès sur Supabase !');

          } catch (error) {
            console.error("Erreur lors de l'upload de l'avatar :", error.message);
            alert("Erreur lors de l'envoi de la photo : " + error.message);
          }
        });
      }
    }

    // 4b. Statistiques réelles + changement de mot de passe sur NotreCompte.html
    if (currentPage.includes('notrecompte') && currentUser) {

      // --- "Membre depuis le ..." et "Sur Refuge" (date de création du compte Supabase) ---
      const createdAt = new Date(currentUser.created_at);

      const memberSinceEl = document.getElementById('profile-member-since');
      if (memberSinceEl) {
        memberSinceEl.textContent = 'Membre depuis le ' + createdAt.toLocaleDateString('fr-FR', {
          day: 'numeric', month: 'long', year: 'numeric'
        });
      }

      const durationEl = document.getElementById('stat-duration');
      if (durationEl) durationEl.textContent = formatDuration(createdAt, new Date());

      // --- "Feux déclarés" : nombre de signalements de feu envoyés par l'utilisateur ---
      const firesEl = document.getElementById('stat-fires');
      if (firesEl) {
        const { count, error } = await supabase
          .schema('sae')
          .from('pending_submissions')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', currentUser.id)
          .eq('type', 'feu');

        if (error) {
          console.error('Erreur lors du comptage des feux déclarés :', error);
          firesEl.textContent = '–';
        } else {
          firesEl.textContent = count ?? 0;
        }
      }

      // --- Changement de mot de passe ---
      const passwordInput = document.getElementById('account-password');
      const passwordConfirmInput = document.getElementById('account-password-confirm');
      const btnChangePassword = document.getElementById('btn-change-password');
      const passwordMessage = document.getElementById('password-message');

      const showPasswordMessage = (text, type) => {
        if (!passwordMessage) return;
        passwordMessage.textContent = text;
        passwordMessage.style.color = type === 'error' ? '#ff8a80' : type === 'success' ? '#7ddc8a' : '';
      };

      if (btnChangePassword && passwordInput) {
        btnChangePassword.addEventListener('click', async function() {
          const newPassword = passwordInput.value;
          const confirmation = passwordConfirmInput ? passwordConfirmInput.value : newPassword;

          if (newPassword.length < 8) {
            showPasswordMessage('Le mot de passe doit contenir au moins 8 caractères.', 'error');
            return;
          }
          if (newPassword !== confirmation) {
            showPasswordMessage('Les deux mots de passe ne correspondent pas.', 'error');
            return;
          }

          btnChangePassword.disabled = true;
          showPasswordMessage('Modification en cours…', 'info');

          const { error } = await supabase.auth.updateUser({ password: newPassword });

          btnChangePassword.disabled = false;

          if (error) {
            console.error('Erreur changement de mot de passe :', error);
            const messages = {
              same_password: "Le nouveau mot de passe doit être différent de l'ancien.",
              weak_password: 'Ce mot de passe est trop faible, essayez-en un plus complexe.',
              reauthentication_needed: 'Par sécurité, reconnectez-vous puis réessayez.'
            };
            showPasswordMessage(messages[error.code] || 'Erreur : ' + error.message, 'error');
            return;
          }

          passwordInput.value = '';
          if (passwordConfirmInput) passwordConfirmInput.value = '';
          showPasswordMessage('Mot de passe modifié avec succès.', 'success');
        });
      }
    }

    // 5. Gestion de la page Signalisation.html
    if (currentPage.includes('signalisation')) {
      const authAlert = document.getElementById('auth-alert');
      
      // Si l'utilisateur est connecté, on masque l'alerte d'avertissement
      if (currentUser && authAlert) {
        authAlert.style.display = 'none';
      }

      // Soumission du formulaire d'alerte feu / incident
      const formFeu = document.getElementById('form-feu');
      if (formFeu) {
        formFeu.addEventListener('submit', async function(e) {
          e.preventDefault();
          if (!currentUser) {
            alert("Vous devez être connecté pour envoyer un signalement.");
            window.location.href = 'CompteConnexion.html';
            return;
          }

          const typeIncident = document.getElementById('type-incident').value;
          const niveauUrgence = document.getElementById('niveau-urgence').value;
          const description = document.getElementById('description-incident').value;
          const photoInput = document.getElementById('photo-incident');

          // Lieu du feu : champ texte optionnel #lieu-incident. S'il est absent ou vide,
          // on utilise la position GPS (si l'utilisateur l'autorise). L'admin vérifie ensuite le lieu.
          const lieuInput = document.getElementById('lieu-incident');
          const lieuIncident = lieuInput ? lieuInput.value.trim() : '';
          const coordonnees = lieuIncident ? null : await demanderPositionActuelle();

          let photoUrl = null;
          try {
            // S'il y a une photo, on l'uploade dans le bucket avatars (ou un autre bucket)
            if (photoInput && photoInput.files[0]) {
              const file = photoInput.files[0];
              const fileExt = file.name.split('.').pop();
              const fileName = `signalement-${currentUser.id}-${Date.now()}.${fileExt}`;
              
              const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(fileName, file);

              if (uploadError) throw uploadError;

              const { data: publicURLData } = supabase.storage
                .from('avatars')
                .getPublicUrl(fileName);

              photoUrl = publicURLData.publicUrl;
            }

            // Enregistrement dans la table de modération "pending_submissions"
            const { error } = await supabase.schema('sae').from('pending_submissions').insert([{
              user_id: currentUser.id,
              type: 'feu',
              payload: {
                typeIncident,
                niveauUrgence,
                description,
                lieuIncident,
                ...(coordonnees || {}),
                photoUrl
              },
              status: 'pending'
            }]);

            if (error) throw error;

            alert("Votre signalement a bien été envoyé ! Il est en attente de validation par un administrateur.");
            formFeu.reset();

          } catch (error) {
            console.error("Erreur signalement feu :", error.message);
            alert("Erreur lors de l'envoi du signalement : " + error.message);
          }
        });
      }

      // Soumission du formulaire de déclaration de refuge
      const formRefuge = document.getElementById('form-refuge');
      if (formRefuge) {
        formRefuge.addEventListener('submit', async function(e) {
          e.preventDefault();
          if (!currentUser) {
            alert("Vous devez être connecté pour déclarer un refuge.");
            window.location.href = 'CompteConnexion.html';
            return;
          }

          const nomRefuge = document.getElementById('nom-refuge').value;
          const lieuRefuge = document.getElementById('lieu-refuge').value;
          const envergureRefuge = document.getElementById('envergure-refuge').value;
          const placesRefuge = document.getElementById('places-refuge').value;
          const descriptionRefuge = document.getElementById('description-refuge').value;
          const photoInput = document.getElementById('photo-refuge');

          let photoUrl = null;
          try {
            if (photoInput && photoInput.files[0]) {
              const file = photoInput.files[0];
              const fileExt = file.name.split('.').pop();
              const fileName = `refuge-${currentUser.id}-${Date.now()}.${fileExt}`;
              
              const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(fileName, file);

              if (uploadError) throw uploadError;

              const { data: publicURLData } = supabase.storage
                .from('avatars')
                .getPublicUrl(fileName);

              photoUrl = publicURLData.publicUrl;
            }

            const { error } = await supabase.schema('sae').from('pending_submissions').insert([{
              user_id: currentUser.id,
              type: 'refuge',
              payload: {
                nomRefuge,
                lieuRefuge,
                envergureRefuge,
                placesRefuge,
                descriptionRefuge,
                photoUrl
              },
              status: 'pending'
            }]);

            if (error) throw error;

            alert("Votre demande de refuge a bien été enregistrée ! Elle est en attente de validation par un administrateur.");
            formRefuge.reset();

          } catch (error) {
            console.error("Erreur déclaration refuge :", error.message);
            alert("Erreur lors de l'envoi du refuge : " + error.message);
          }
        });
      }
    }
});

// --- NavBar (Global) ---
const hamburger = document.getElementById('gen-ham');
const navigation = document.getElementById('gen-nav');
const menu = document.getElementById('gen-menu');

document.querySelectorAll('a[href$="NotreCompte.html"]').forEach(function(accountLink) {
  accountLink.addEventListener('click', redirectToAccountPage);
});

if (hamburger && navigation && menu) {
  hamburger.addEventListener('click', function() {
    var isOpen = menu.classList.toggle('open');
    navigation.classList.toggle('mobile-open', isOpen);
  });
}
 
document.addEventListener('click', function(e) {
  if (navigation && menu && !navigation.contains(e.target) && menu.classList.contains('open')) {
    menu.classList.remove('open');
    navigation.classList.remove('mobile-open');
  }
});

document.querySelectorAll('#gen-menu > li.has-sub > a').forEach(function(a) {
  a.addEventListener('click', function(e) {
    var ham = document.getElementById('gen-ham');
    if (ham && getComputedStyle(ham).display !== 'none') {
      e.preventDefault();
      var li = a.parentElement;
      li.classList.toggle('sub-open');
      var sub = li.querySelector('ul');
      if (sub) sub.classList.toggle('sub-open');
    }
  });
});

// --- Canal de présence en temps réel Supabase ---
const room = supabase.channel('online-users')

room.on('presence', { event: 'sync' }, () => {
  const state = room.presenceState()
  const userCount = Object.keys(state).length
  const countElement = document.getElementById('valeur-utilisateurs')
  if (countElement) {
    countElement.textContent = userCount
  }
})

room.subscribe(async (status) => {
  if (status === 'SUBSCRIBED') {
    await room.track({
      online_at: new Date().toISOString(),
    })
  }
})