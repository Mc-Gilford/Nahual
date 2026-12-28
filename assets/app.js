'use strict';

// One clock, preserved elapsed time: touching the hero never reloads a photo.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.sliders');
const slides = [...document.querySelectorAll('.slide')];
const pagers = [...document.querySelectorAll('.pager')];
const playToggle = document.querySelector('.play-toggle');
const blockers = new Set();
let currentSlide = 0;
let elapsed = 0;
let lastFrame = performance.now();
let requestedSlide = 0;
let slideRequest = 0;
let manualPause = false;
const slideDuration = 6500;

if (reducedMotion.matches) blockers.add('reduced-motion');
const updatePlayLabel = () => {
  const paused = manualPause || reducedMotion.matches;
  playToggle.textContent = paused ? 'Reproducir' : 'Pausar';
  playToggle.setAttribute('aria-label', paused ? 'Reproducir presentación automática' : 'Pausar presentación automática');
};
updatePlayLabel();

async function selectSlide(index) {
  index = (index + slides.length) % slides.length;
  requestedSlide = index;
  if (index === currentSlide) { slideRequest++; blockers.delete('loading'); return; }
  const request = ++slideRequest;
  blockers.add('loading');
  const img = slides[index].querySelector('img');
  try { await img.decode(); } catch (_) { /* Keep the previous photo if the next asset failed. */ }
  if (request !== slideRequest) return;
  blockers.delete('loading');
  if (!img.complete || img.naturalWidth === 0) {
    elapsed = 0;
    return;
  }
  slides.forEach((slide, i) => {
    const active = i === index;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', String(!active));
    slide.inert = !active;
    // Fallback for browsers without inert.
    slide.querySelectorAll('a,button').forEach(control => {
      if (active) control.removeAttribute('tabindex');
      else control.setAttribute('tabindex', '-1');
    });
  });
  pagers.forEach((pager, i) => {
    pager.classList.toggle('is-active', i === index);
    if (i === index) pager.setAttribute('aria-current', 'true');
    else pager.removeAttribute('aria-current');
    pager.querySelector('span').style.transform = 'scaleX(0)';
  });
  currentSlide = index;
  elapsed = 0;
  document.querySelector('.slide-count').textContent = `0${index + 1} / 03`;
}

// Initial inactive links are excluded from keyboard navigation even without inert.
slides.slice(1).forEach(slide => slide.querySelectorAll('a,button').forEach(el => el.tabIndex = -1));
pagers.forEach((pager, i) => pager.addEventListener('click', () => selectSlide(i)));
playToggle.addEventListener('click', () => {
  if (reducedMotion.matches && blockers.has('reduced-motion')) {
    blockers.delete('reduced-motion');
    manualPause = false;
  } else {
    manualPause = !manualPause;
  }
  if (manualPause) blockers.add('manual'); else blockers.delete('manual');
  const paused = blockers.has('manual') || blockers.has('reduced-motion');
  playToggle.textContent = paused ? 'Reproducir' : 'Pausar';
  playToggle.setAttribute('aria-label', paused ? 'Reproducir presentación automática' : 'Pausar presentación automática');
});
reducedMotion.addEventListener('change', event => {
  if (event.matches) blockers.add('reduced-motion'); else blockers.delete('reduced-motion');
  updatePlayLabel();
});
hero.addEventListener('pointerdown', e => {
  blockers.add('touch');
  if (e.pointerType === 'mouse') return;
  hero.dataset.startX = String(e.clientX);
  hero.dataset.startY = String(e.clientY);
});
window.addEventListener('pointerup', e => {
  blockers.delete('touch');
  if (hero.dataset.startX) {
    const dx = e.clientX - Number(hero.dataset.startX);
    const dy = e.clientY - Number(hero.dataset.startY);
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) selectSlide(requestedSlide + (dx < 0 ? 1 : -1));
    delete hero.dataset.startX;
    delete hero.dataset.startY;
  }
});
window.addEventListener('pointercancel', () => { blockers.delete('touch'); delete hero.dataset.startX; delete hero.dataset.startY; });
hero.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) blockers.add('hover'); });
hero.addEventListener('mouseleave', () => blockers.delete('hover'));
hero.addEventListener('focusin', () => blockers.add('focus'));
hero.addEventListener('focusout', event => { if (!hero.contains(event.relatedTarget)) blockers.delete('focus'); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blockers.add('hidden'); else blockers.delete('hidden');
  lastFrame = performance.now();
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) blockers.delete('offscreen'); else blockers.add('offscreen');
  }, { threshold: 0.12 }).observe(hero);
}
function tick(now) {
  const delta = Math.min(now - lastFrame, 100);
  lastFrame = now;
  if (blockers.size === 0) {
    elapsed += delta;
    if (elapsed >= slideDuration) selectSlide(currentSlide + 1);
  }
  pagers[currentSlide].querySelector('span').style.transform = `scaleX(${Math.min(elapsed / slideDuration, 1)})`;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// Navigation preserves ordinary links, history and anchors.
const nav = document.querySelector('#main-nav');
const navToggle = document.querySelector('.nav-toggle');
const closeNav = () => {
  nav.classList.remove('is-open');
  navToggle.setAttribute('aria-expanded', 'false');
};
navToggle.addEventListener('click', () => {
  const open = navToggle.getAttribute('aria-expanded') !== 'true';
  navToggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeNav));
document.addEventListener('click', e => { if (!e.target.closest('header')) closeNav(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeNav(); navToggle.focus(); } });
if ('IntersectionObserver' in window) {
  const links = [...nav.querySelectorAll('a')];
  const activeSections = new Map();
  new IntersectionObserver(entries => {
    entries.forEach(entry => activeSections.set(entry.target.id, entry.intersectionRatio));
    const id = [...activeSections].sort((a,b) => b[1] - a[1])[0]?.[0];
    links.forEach(a => a.classList.toggle('nav-active', a.hash === `#${id}`));
  }, { threshold: [0, .1, .3, .6], rootMargin: '-8% 0px -20% 0px' }).observe(hero);
  // Separate observer shares the same map for menu/reservation sections.
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => activeSections.set(entry.target.id, entry.intersectionRatio));
    const id = [...activeSections].sort((a,b) => b[1] - a[1])[0]?.[0];
    links.forEach(a => a.classList.toggle('nav-active', a.hash === `#${id}`));
  }, { threshold: [0, .1, .3, .6], rootMargin: '-8% 0px -20% 0px' });
  ['menu','reservaciones'].forEach(id => sectionObserver.observe(document.getElementById(id)));
}

// Shared menu filtering keeps the original menu-item elements and class names.
const menuSearch = document.querySelector('#menu-search');
const categoryButtons = [...document.querySelectorAll('[data-category]')].filter(el => el.tagName === 'BUTTON');
const menuItems = [...document.querySelectorAll('.menu-item')];
const emptyState = document.querySelector('.menu-empty');
let category = '';
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function filterMenu() {
  const query = normalize(menuSearch.value);
  let count = 0;
  menuItems.forEach(item => {
    const visible = (!category || item.dataset.category === category) && normalize(item.dataset.search + ' ' + item.textContent).includes(query);
    item.hidden = !visible;
    item.classList.remove('filter-enter');
    if (visible) { count++; item.classList.add('filter-enter'); }
  });
  categoryButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === category)));
  emptyState.hidden = count > 0;
  const postres = category === 'Postres' && !query;
  document.querySelector('#empty-title').textContent = postres ? 'Pregunta por los postres de la casa' : 'Ese antojo aún no aparece aquí';
  document.querySelector('#empty-description').textContent = postres ? 'La selección de postres está pendiente de confirmar. El equipo del foro puede compartirte la carta vigente.' : 'Prueba otra búsqueda o consulta directamente la carta actual del foro.';
  document.querySelector('#menu-result').textContent = count ? `${count} ${count === 1 ? 'opción' : 'opciones'}${category ? ' · ' + category : ' para conocer el foro'}` : 'Consulta la carta actual con el foro';
}
categoryButtons.forEach(button => button.addEventListener('click', () => { category = button.dataset.category; filterMenu(); }));
menuSearch.addEventListener('input', filterMenu);
document.querySelector('.reset-menu').addEventListener('click', () => { category = ''; menuSearch.value = ''; filterMenu(); });
document.querySelectorAll('[data-menu-filter]').forEach(link => link.addEventListener('click', () => {
  category = link.dataset.menuFilter; menuSearch.value = ''; filterMenu();
}));
filterMenu();

// All downloaded venue photographs are accessible in one keyboard/touch gallery.
const photos = [
  ['foro-nahual-16','La fachada del Nahual'],
  ['foro-nahual-2','La noche en el foro'],
  ['foro-nahual-6','Desde la cocina del Nahual'],
  ['foro-nahual-11','El interior del foro'],
  ['foro-nahual-13','Pizza y terraza'],
  ['foro-nahual-12','Música desde la cabina'],
  ['foro-nahual-8','Un punto de encuentro'],
  ['foro-nahual-15','El escenario cobra vida'],
  ['foro-nahual-9','Luces y música'],
  ['foro-nahual-7','Una noche en el Nahual'],
  ['nahual-brand','Identidad de El Nahual Teotihuacán']
];
const gallery = document.querySelector('#gallery-dialog');
const galleryImage = document.querySelector('#gallery-image');
const galleryStage = document.querySelector('.gallery-stage');
const galleryLoading = document.querySelector('.gallery-loading');
let galleryIndex = 0;
let galleryRequest = 0;
let previousFocus = null;
async function showPhoto(index) {
  galleryIndex = (index + photos.length) % photos.length;
  const target = galleryIndex;
  const request = ++galleryRequest;
  galleryLoading.hidden = false;
  galleryLoading.textContent = 'Cargando fotografía…';
  const [name, caption] = photos[target];
  const image = new Image();
  image.src = `./assets/images/${name}.webp`;
  try { await image.decode(); } catch (_) { /* Report error while preserving current image. */ }
  if (request !== galleryRequest || !gallery.open) return;
  if (!image.naturalWidth) { galleryLoading.textContent = 'No se pudo cargar esta fotografía. Prueba otra.'; return; }
  galleryImage.src = image.src;
  galleryImage.alt = caption;
  galleryLoading.hidden = true;
  document.querySelector('#gallery-caption').textContent = caption;
  document.querySelector('#gallery-count').textContent = `${target + 1} de ${photos.length}`;
  if (!reducedMotion.matches && galleryImage.animate) galleryImage.animate([{opacity:.65},{opacity:1}], {duration:280,easing:'ease-out'});
}
function openGallery(index = 0) {
  previousFocus = document.activeElement;
  if (typeof gallery.showModal !== 'function') {
    window.open(`./assets/images/${photos[index][0]}.webp`, '_blank', 'noopener');
    return;
  }
  gallery.showModal();
  document.body.classList.add('modal-open');
  blockers.add('gallery');
  showPhoto(index);
}
document.querySelectorAll('[data-gallery]').forEach(button => button.addEventListener('click', () => openGallery(Number(button.dataset.photo || 0))));
document.querySelectorAll('[data-view-photo]').forEach(button => button.addEventListener('click', () => openGallery(Number(button.dataset.viewPhoto))));
document.querySelector('.gallery-close').addEventListener('click', () => gallery.close());
document.querySelector('#gallery-prev').addEventListener('click', () => showPhoto(galleryIndex - 1));
document.querySelector('#gallery-next').addEventListener('click', () => showPhoto(galleryIndex + 1));
gallery.addEventListener('close', () => {
  galleryRequest++;
  document.body.classList.remove('modal-open');
  blockers.delete('gallery');
  previousFocus?.focus({preventScroll:true});
});
gallery.addEventListener('click', event => { if (event.target === gallery) { const r=gallery.getBoundingClientRect(); if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) gallery.close(); } });
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') { event.preventDefault(); showPhoto(galleryIndex + 1); }
  if (event.key === 'ArrowLeft') { event.preventDefault(); showPhoto(galleryIndex - 1); }
});
galleryStage.style.touchAction = 'pan-y';
let galleryTouch = null;
galleryStage.addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse') galleryTouch = [event.clientX,event.clientY]; });
galleryStage.addEventListener('pointerup', event => {
  if (!galleryTouch) return;
  const dx=event.clientX-galleryTouch[0],dy=event.clientY-galleryTouch[1];
  galleryTouch=null;
  if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) showPhoto(galleryIndex+(dx<0?1:-1));
});
galleryStage.addEventListener('pointercancel', () => { galleryTouch=null; });

// A request is reviewed by the visitor; the venue confirms it through real channels.
const form = document.querySelector('#reservation-form');
const summary = document.querySelector('.reservation-summary');
const dateInput = document.querySelector('#visit-date');
const localDate = new Date();
const today = `${localDate.getFullYear()}-${String(localDate.getMonth()+1).padStart(2,'0')}-${String(localDate.getDate()).padStart(2,'0')}`;
dateInput.min = today;
let requestText = '';
try {
  const saved = JSON.parse(sessionStorage.getItem('nahual-plan') || 'null');
  if (saved) for (const name of ['date','time','guests','plan']) {
    if (saved[name] && (name!=='date' || saved.date>=today)) form.elements.namedItem(name).value=saved[name];
  }
} catch (_) { /* The form remains usable with storage disabled. */ }
form.addEventListener('change', () => {
  try { sessionStorage.setItem('nahual-plan', JSON.stringify(Object.fromEntries(new FormData(form)))); } catch (_) {}
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const fields = Object.fromEntries(new FormData(form));
  const date = new Date(`${fields.date}T12:00:00`).toLocaleDateString('es-MX', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
  requestText = `Hola, Foro Nahual. Quisiera consultar disponibilidad para:\n${date}, a las ${fields.time} h.\n${fields.guests} personas.\nPlan: ${fields.plan}.\n¿Podrían confirmarme horario, disponibilidad y condiciones de reservación?`;
  document.querySelector('#reservation-summary-text').textContent = requestText;
  form.hidden = true;
  summary.hidden = false;
  document.querySelector('#copy-status').textContent = '';
  summary.focus({preventScroll:true});
  summary.scrollIntoView({block:'nearest',behavior:reducedMotion.matches?'instant':'smooth'});
});
document.querySelector('#edit-request').addEventListener('click', () => { summary.hidden=true; form.hidden=false; dateInput.focus({preventScroll:true}); });
document.querySelector('#copy-request').addEventListener('click', async () => {
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText(requestText);
    status.textContent = 'Solicitud copiada. Compártela con el foro para confirmar tu visita.';
  } catch (_) {
    const range=document.createRange();range.selectNodeContents(document.querySelector('#reservation-summary-text'));
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    status.textContent = 'Seleccionamos tu solicitud. Usa Copiar en tu dispositivo y compártela con el foro.';
  }
});
