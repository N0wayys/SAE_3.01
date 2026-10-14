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

// Footer
document.addEventListener('DOMContentLoaded', function() {
    const footer = document.querySelector('.custom-footer');
    
    // Back to top functionality
    const backToTopBtn = footer.querySelector('.back-to-top');
    if (backToTopBtn) {
        backToTopBtn.addEventListener('click', function() {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        
        // Show/hide back to top button based on scroll position
        window.addEventListener('scroll', function() {
            backToTopBtn.classList.toggle('is-hidden', window.scrollY <= 300);
        });
    }
    console.log('Footer loaded successfully');
});

// NavBar
const hamburger = document.getElementById('gen-ham');
const navigation = document.getElementById('gen-nav');
const menu = document.getElementById('gen-menu');

document.querySelectorAll('a[href$="NotreCompte.html"]').forEach(function(accountLink) {
  accountLink.addEventListener('click', redirectToAccountPage);
});

// Mobile menu toggle
if (hamburger && navigation && menu) {
hamburger.addEventListener('click', function() {
  var isOpen = menu.classList.toggle('open');
  navigation.classList.toggle('mobile-open', isOpen);
});
}
 
// Close menu when clicking outside
document.addEventListener('click', function(e) {
  if (navigation && menu && !navigation.contains(e.target) && menu.classList.contains('open')) {
    menu.classList.remove('open');
    navigation.classList.remove('mobile-open');
  }
});

// Mobile collapsed submenu toggle
document.querySelectorAll('#gen-menu > li.has-sub > a').forEach(function(a) {
  a.addEventListener('click', function(e) {
    // Only intercept on mobile (hamburger visible)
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

const currentPage = window.location.pathname.split('/').pop();
const connectedAccount = getConnectedAccount();

if (currentPage === 'NotreCompte.html' && !connectedAccount) {
  window.location.href = 'CompteConnexion.html';
}

const loginButton = document.querySelector('.btn-primary');
if (currentPage === 'CompteConnexion.html' && loginButton) {
  loginButton.addEventListener('click', function() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const account = getStoredAccount();

    if (!account || account.username !== username || account.password !== password) {
      alert('Identifiant ou mot de passe incorrect.');
      return;
    }

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ username: account.username }));
    window.location.href = 'NotreCompte.html';
  });
}

// 1. Sur la page de connexion : clic sur "Inscription" (qui est le bouton secondaire) pour aller vers la page d'inscription
const registrationLink = document.querySelector('.btn-secondary');
if (currentPage === 'CompteConnexion.html' && registrationLink) {
  registrationLink.addEventListener('click', function(e) {
    e.preventDefault();
    window.location.href = 'CompteInscription.html';
  });
}

// 2. Sur la page d'inscription : clic sur le bouton de VALIDATION (qui est le bouton principal .btn-primary)
const registrationButton = document.querySelector('.btn-row .btn-primary');
if (currentPage === 'CompteInscription.html' && registrationButton) {
  registrationButton.addEventListener('click', function(e) {
    e.preventDefault(); // Empêche le rechargement si le bouton est dans un formulaire

    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const passwordConfirmation = document.getElementById('password-confirmation').value;

    if (!username || !email || !password || password !== passwordConfirmation) {
      alert('Veuillez remplir tous les champs et confirmer le même mot de passe.');
      return;
    }

    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify({ username, email, password }));
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ username }));
    window.location.href = 'NotreCompte.html';
  });
}

if (currentPage === 'NotreCompte.html' && connectedAccount) {
  const account = getStoredAccount();
  const profileName = document.getElementById('profile-title');
  const emailInput = document.getElementById('account-email');

  if (profileName) profileName.textContent = account.username;
  if (emailInput) emailInput.value = account.email;
}

//Connexion SupaBase
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Initialisez Supabase avec vos clés (disponibles dans votre dashboard Supabase)
const supabase = createClient('https://yozuamzdotdtggsdqycq.supabase.co', 'sb_publishable_GTvlbUaX7zWElP3Oy6vlqg_g8092Mfw')

// Créez le canal pour suivre la présence
const room = supabase.channel('online-users')

room.on('presence', { event: 'sync' }, () => {
  const state = room.presenceState()
  const userCount = Object.keys(state).length
  
  // Met à jour dynamiquement la valeur dans votre HTML
  const countElement = document.getElementById('valeur-utilisateurs')
  if (countElement) {
    countElement.textContent = userCount
  }
})

// S'inscrire au canal et déclarer l'utilisateur comme présent
room.subscribe(async (status) => {
  if (status === 'SUBSCRIBED') {
    await room.track({
      online_at: new Date().toISOString(),
    })
  }
})