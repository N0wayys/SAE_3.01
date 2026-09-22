// JavaScript for footer functionality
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