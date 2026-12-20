// Hero Slider
const slides = document.querySelectorAll('.hero-slide');
const dots = document.querySelectorAll('.dot');
let currentSlide = 0;

function showSlide(index) {
  slides.forEach((slide, i) => {
    slide.classList.toggle('active', i === index);
  });
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
  });
  currentSlide = index;
}

dots.forEach((dot) => {
  dot.addEventListener('click', () => {
    const idx = Number(dot.dataset.slide);
    showSlide(idx);
  });
});

setInterval(() => {
  showSlide((currentSlide + 1) % slides.length);
}, 5000);

// Navigation Drawer
const menuToggle = document.getElementById('menuToggle');
const drawerClose = document.getElementById('drawerClose');
const navDrawer = document.getElementById('navDrawer');
const navBackdrop = document.getElementById('navBackdrop');

function setDrawerOpen(open) {
  navDrawer.classList.toggle('open', open);
  navBackdrop.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.addEventListener('click', () => setDrawerOpen(true));
drawerClose.addEventListener('click', () => setDrawerOpen(false));
navBackdrop.addEventListener('click', () => setDrawerOpen(false));

navDrawer.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setDrawerOpen(false));
});

// Accessibility Toggle
const accessBtn = document.getElementById('accessBtn');
accessBtn.addEventListener('click', () => {
  document.body.classList.toggle('high-contrast');
});

// Cookie Consent Banner
const cookieBanner = document.getElementById('cookieBanner');
const cookieAccept = document.getElementById('cookieAccept');
const cookieSettings = document.getElementById('cookieSettings');

if (localStorage.getItem('egat_clone_cookie_accepted') === 'true') {
  cookieBanner.classList.add('hidden');
}

cookieAccept.addEventListener('click', () => {
  localStorage.setItem('egat_clone_cookie_accepted', 'true');
  cookieBanner.classList.add('hidden');
});

cookieSettings.addEventListener('click', () => {
  alert('Cookie settings modal placeholder (for clone testing).');
});

