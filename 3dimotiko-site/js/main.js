// Header hero image (subpages only; skip homepage hero and if already present)
(function() {
    const header = document.querySelector('header');
    if (header && !header.classList.contains('site-header') && !header.querySelector('.header-hero')) {
        const isInSubdir = window.location.pathname.includes('/posts/');
        const src = (isInSubdir ? '../' : '') + 'images/school-hero.jpg';
        const img = document.createElement('img');
        img.src = src;
        img.alt = '3ο Δημοτικό Σχολείο Ξυλοκάστρου';
        img.className = 'header-hero';
        header.appendChild(img);
    }
})();

// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => navMenu.classList.toggle('open'));
}

// NOTE: post filtering / search lives in anakoinoseis.js (it owns the
// dynamically rendered .posts-grid cards). Do not duplicate it here.
