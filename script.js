const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Footer year
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('open'));
  });
}

// Stagger reveals that sit side by side in the same container
document.querySelectorAll('.reveal').forEach(el => {
  const siblings = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
  if (siblings.length > 1) {
    const i = siblings.indexOf(el);
    el.style.setProperty('--delay', `${Math.min(i, 6) * 90}ms`);
  }
});

// Scroll reveal
const revealEls = document.querySelectorAll('.reveal');
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach(el => el.classList.add('in-view'));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('in-view');
      // Once revealed, drop the stagger delay so hover effects respond instantly
      setTimeout(() => el.style.setProperty('--delay', '0ms'), 1200);
      revealObserver.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  revealEls.forEach(el => revealObserver.observe(el));
}

// Animated stat counters (numbers are already in the HTML for no-JS readers)
const animateCount = (el) => {
  const target = parseFloat(el.dataset.count);
  const prefix = el.dataset.prefix || '';
  const suffix = el.dataset.suffix || '';
  const duration = 1600;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 4);
    el.textContent = prefix + Math.round(target * eased) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
if (!reduceMotion && 'IntersectionObserver' in window) {
  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        statObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('.stat-number').forEach(el => statObserver.observe(el));
}

// Scroll progress bar, nav hide/show, hero parallax: one rAF-throttled handler
const navbar = document.getElementById('navbar');
const progress = document.createElement('div');
progress.className = 'scroll-progress';
document.body.appendChild(progress);
const heroBlob = document.querySelector('.hero-blob');
let lastY = window.scrollY;
let ticking = false;

const onScroll = () => {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

  if (navbar) {
    navbar.style.boxShadow = y > 10 ? '0 1px 0 rgba(255,255,255,0.06)' : 'none';
    const menuOpen = navLinks && navLinks.classList.contains('open');
    navbar.classList.toggle('nav-hidden', !menuOpen && y > lastY && y > 200);
  }
  if (heroBlob && !reduceMotion) {
    heroBlob.style.translate = `0 ${Math.min(y, 800) * 0.25}px`;
  }
  lastY = y;
  ticking = false;
};
window.addEventListener('scroll', () => {
  if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
}, { passive: true });

// Highlight the nav link for the section in view
const sectionLinks = navLinks ? [...navLinks.querySelectorAll('a[href^="#"]')] : [];
if (sectionLinks.length && 'IntersectionObserver' in window) {
  const byId = new Map(sectionLinks.map(a => [a.getAttribute('href').slice(1), a]));
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        sectionLinks.forEach(a => a.classList.remove('current'));
        const link = byId.get(entry.target.id);
        if (link) link.classList.add('current');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  byId.forEach((_, id) => {
    const section = document.getElementById(id);
    if (section) sectionObserver.observe(section);
  });
}

// Spotlight that follows the cursor on AI cards
document.querySelectorAll('.ai-card').forEach(card => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

// Fade out before leaving for another page of this site
// (browsers with cross-document View Transitions handle this natively)
if (!reduceMotion && !('onpagereveal' in window)) {
  document.querySelectorAll('a[href]').forEach(a => {
    const url = new URL(a.href, location.href);
    const samePage = url.pathname === location.pathname;
    if (url.origin !== location.origin || samePage || a.target === '_blank' || a.hasAttribute('download')) return;
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      document.body.classList.add('page-leaving');
      setTimeout(() => { location.href = a.href; }, 280);
    });
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.body.classList.remove('page-leaving');
  });
}

// Education gallery: hide missing photos, show the gallery once any photo loads
const gallery = document.getElementById('gallery');
const galleryBlock = document.getElementById('galleryBlock');
if (gallery && galleryBlock) {
  gallery.querySelectorAll('img').forEach(img => {
    const fig = img.closest('figure');
    const onLoad = () => { galleryBlock.hidden = false; };
    const onError = () => fig.remove();
    if (img.complete) { img.naturalWidth ? onLoad() : onError(); }
    else {
      img.addEventListener('load', onLoad);
      img.addEventListener('error', onError);
    }
  });

  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    const lbImg = lightbox.querySelector('img');
    gallery.addEventListener('click', (e) => {
      const img = e.target.closest('img');
      if (!img) return;
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lightbox.hidden = false;
      requestAnimationFrame(() => lightbox.classList.add('open'));
    });
    const close = () => {
      lightbox.classList.remove('open');
      setTimeout(() => { lightbox.hidden = true; }, 350);
    };
    lightbox.addEventListener('click', close);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lightbox.hidden) close(); });
  }
}
