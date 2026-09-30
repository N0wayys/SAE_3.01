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

const registrationLink = document.querySelector('.btn-secondary');
if (currentPage === 'CompteConnexion.html' && registrationLink) {
  registrationLink.addEventListener('click', function() {
    window.location.href = 'CompteInscription.html';
  });
}

const registrationButton = document.querySelector('.row-btn .btn-primary');
if (currentPage === 'CompteInscription.html' && registrationButton) {
  registrationButton.addEventListener('click', function() {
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

// Fonction pour mettre à jour le style du cercle (votre code d'origine)
function mettreAJourCercle(idCercle, valeur, maximum) {
  const cercle = document.getElementById(idCercle);
  if (!cercle) return;

  const progression = Math.min(Math.max(valeur / maximum, 0), 1);
  const angle = progression * 360;

  cercle.style.background = `
    conic-gradient(
      #8b4de8 0deg ${angle}deg,
      #d0d0d0 ${angle}deg 360deg
    )
  `;
}

// Fonction pour récupérer le nombre réel d'utilisateurs depuis votre API Cloudflare
async function recupererUtilisateursActifs() {
  try {
    // Remplacez cette URL par l'URL de votre Worker Cloudflare ou de votre backend
    const reponse = await fetch("https://usercounter.mainnemare-n.workers.dev/api/ping");
    if (!reponse.ok) return;

    const data = await reponse.json();
    const utilisateursActifs = data.active; // Le nombre renvoyé par le serveur
    const maxUtilisateurs = 10; // Votre maximum actuel

    // Mise à jour du DOM
    const cercleUtilisateurs = document.getElementById("progression-utilisateurs");
    const valeurTexte = document.getElementById("valeur-utilisateurs");

    if (cercleUtilisateurs && valeurTexte) {
      // Met à jour le texte (ex: "3/10")
      valeurTexte.textContent = `${utilisateursActifs}/${maxUtilisateurs}`;
      
      // Met à jour le design du cercle
      mettreAJourCercle("progression-utilisateurs", utilisateursActifs, maxUtilisateurs);
    }
  } catch (erreur) {
    console.error("Erreur lors de la récupération des statistiques :",erreur);
  }
}

// Lancer une première fois au chargement de la page
recupererUtilisateursActifs();

// Répéter l'appel toutes les 10 secondes pour garder le temps réel
setInterval(recupererUtilisateursActifs, 10000);

// Map
// Initialize the map and set its view to the specified coordinates and zoom level
const map = L.map('map').setView([49.872407, 2.263799], 16)
L.maplibreGL({
    style: 'https://data.lfmaps.fr/styles/liberty',
}).addTo(map)
// Add a marker to the map at the specified coordinates with a popup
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