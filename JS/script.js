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
            if (window.pageYOffset > 300) {
                backToTopBtn.style.display = 'flex';
            } else {
                backToTopBtn.style.display = 'none';
            }
        });
    }
    
    // Newsletter form submission
    const newsletterForm = footer.querySelector('.newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = this.querySelector('input[type="email"]').value;
            // Add your newsletter subscription logic here
            alert('Thank you for subscribing with: ' + email);
            this.reset();
        });
    }
    
    console.log('Footer loaded successfully');
});