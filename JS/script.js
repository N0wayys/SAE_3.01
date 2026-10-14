const ACCOUNT_STORAGE_KEY = 'refugeAccount';
const SESSION_STORAGE_KEY = 'refugeSession';

function getStoredAccount() {
  const account = localStorage.getItem(ACCOUNT_STORAGE_KEY);
  return account ? JSON.parse(account) : null;
}

function getConnectedAccount() {
  const session = localStorage.getItem(SESSION_STORAGE_KEY);
  return session ? JSON.parse(session) : null;
}

function redirectToAccountPage(event) {
  event.preventDefault();
  const accountPage = event.currentTarget.href.replace('NotreCompte.html', '');
  window.location.href = getConnectedAccount()
    ? `${accountPage}NotreCompte.html`
    : `${accountPage}CompteConnexion.html`;
}

// Global DOMContentLoaded pour s'assurer que tout le HTML est chargé
document.addEventListener('DOMContentLoaded', function() {
    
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
    const connectedAccount = getConnectedAccount();

    // Sécurité : Si on est sur NotreCompte mais non connecté
    if (currentPage.includes('notrecompte') && !connectedAccount) {
      window.location.href = 'CompteConnexion.html';
      return;
    }

    // 1. Connexion sur CompteConnexion.html
    const loginButton = document.querySelector('.btn-primary');
    if (currentPage.includes('compteconnexion') && loginButton) {
      loginButton.addEventListener('click', function(e) {
        e.preventDefault(); 

        const usernameInput = document.getElementById('username');
        const passwordInput = document.getElementById('password');

        if (!usernameInput || !passwordInput) {
          alert("Erreur : champs de connexion introuvables.");
          return;
        }

        const username = usernameInput.value.trim();
        const password = passwordInput.value;
        const account = getStoredAccount();

        // Vérification des identifiants
        if (!account || account.username !== username || account.password !== password) {
          alert('Identifiant ou mot de passe incorrect.');
          return;
        }

        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ username: account.username }));
        window.location.href = 'NotreCompte.html';
      });
    }

    // 2. Redirection vers l'inscription depuis CompteConnexion.html (le bouton secondaire)
    const registrationLink = document.querySelector('.btn-secondary');
    if (currentPage.includes('compteconnexion') && registrationLink) {
      registrationLink.addEventListener('click', function(e) {
        e.preventDefault();
        window.location.href = 'CompteInscription.html';
      });
    }

    // 3. Validation de l'inscription sur CompteInscription.html
    const registrationButton = document.querySelector('.btn-row .btn-primary') || document.querySelector('.btn-primary');
    if (currentPage.includes('compteinscription') && registrationButton) {
      registrationButton.addEventListener('click', function(e) {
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

        localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify({ username, email, password }));
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ username }));
        window.location.href = 'NotreCompte.html';
      });
    }

    // 4. Affichage du profil sur NotreCompte.html
    if (currentPage.includes('notrecompte') && connectedAccount) {
      const account = getStoredAccount();
      const profileName = document.getElementById('profile-title');
      const emailInput = document.getElementById('account-email');

      if (profileName && account) profileName.textContent = account.username;
      if (emailInput && account) emailInput.value = account.email;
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

// --- Connexion Supabase ---
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient('https://yozuamzdotdtggsdqycq.supabase.co', 'sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw')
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