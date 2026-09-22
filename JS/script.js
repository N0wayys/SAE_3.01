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
// Mobile menu toggle
document.getElementById('gen-ham').addEventListener('click', function() {
  var nav = document.getElementById('gen-nav');
  var menu = document.getElementById('gen-menu');
  var isOpen = menu.classList.toggle('open');
  nav.classList.toggle('mobile-open', isOpen);
});
 
// Close menu when clicking outside
document.addEventListener('click', function(e) {
  var nav = document.getElementById('gen-nav');
  var menu = document.getElementById('gen-menu');
  if (!nav.contains(e.target) && menu.classList.contains('open')) {
    menu.classList.remove('open');
    nav.classList.remove('mobile-open');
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

// Statistiques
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

const cercleUtilisateurs = document.getElementById("progression-utilisateurs");
const cercleSite = document.getElementById("progression-site");

if (cercleUtilisateurs) {
  mettreAJourCercle(
    "progression-utilisateurs",
    Number(cercleUtilisateurs.dataset.value),
    Number(cercleUtilisateurs.dataset.max)
  );
}

if (cercleSite) {
  mettreAJourCercle(
    "progression-site",
    Number(cercleSite.dataset.value),
    Number(cercleSite.dataset.max)
  );
}