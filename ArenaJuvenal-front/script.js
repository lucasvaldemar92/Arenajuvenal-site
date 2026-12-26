// --- Navbar Scroll Effect ---
var navbar = document.getElementById('navbar');
if (navbar) {
    window.addEventListener('scroll', function () {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        }
        else {
            navbar.classList.remove('scrolled');
        }
    });
}
// --- Smooth Scrolling for Anchor Links ---
document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        var targetId = this.getAttribute('href');
        if (!targetId || targetId === '#')
            return;
        var targetElement = document.querySelector(targetId);
        if (targetElement) {
            window.scrollTo({
                top: targetElement.offsetTop - 80, // Offset for fixed navbar
                behavior: 'smooth'
            });
        }
    });
});
// --- Scroll Animations (Intersection Observer) ---
var fadeElements = document.querySelectorAll('.fade-in-section');
var observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.15
};
var observer = new IntersectionObserver(function (entries, observer) {
    entries.forEach(function (entry) {
        if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);
fadeElements.forEach(function (el) { return observer.observe(el); });
// --- Booking Form Submit (Mock) ---
var bookingForm = document.getElementById('bookingForm');
var modal = document.getElementById('successModal');
var closeModalBtns = document.querySelectorAll('.close-modal, .modal-btn');
if (bookingForm && modal) {
    bookingForm.addEventListener('submit', function (e) {
        e.preventDefault();
        // Show success modal
        modal.classList.add('active');
    });
}
// Close Modal Logic
if (modal) {
    closeModalBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            modal.classList.remove('active');
        });
    });
    // Close modal when clicking outside of it
    window.addEventListener('click', function (e) {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
}
