// Mobile nav toggle
const hamburgerButton = document.getElementById('hamburger');
const nav = document.getElementById('nav');
if (hamburgerButton && nav) {
  hamburgerButton.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    hamburgerButton.setAttribute('aria-expanded', String(isOpen));
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    hamburgerButton.setAttribute('aria-expanded', 'false');
  }));
}

// Lightbox gallery
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');
document.querySelectorAll('.gallery-item').forEach(img => {
  img.addEventListener('click', () => {
    if (!lightbox || !lightboxImg) return;
    if (img.classList.contains('img-fallback')) return; // skip broken images
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt || 'Gallery image';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  });
});
if (lightbox && lightboxClose) {
  const closeLightbox = () => {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lightboxImg) lightboxImg.src = '';
  };
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
  lightboxClose.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });
}

// Scroll to top
const scrollTopBtn = document.getElementById('scrollTop');
const toggleScrollTop = () => {
  if (!scrollTopBtn) return;
  if (window.scrollY > 300) scrollTopBtn.classList.add('show'); else scrollTopBtn.classList.remove('show');
};
window.addEventListener('scroll', toggleScrollTop);
if (scrollTopBtn) scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
toggleScrollTop();

// Year in footer
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

// Image fallback for broken images
function applyImageFallback(img) {
  if (!img || img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = '1';
  img.classList.add('img-fallback');
  const alt = (img.getAttribute('alt') || 'Image').replace(/[^a-zA-Z0-9\s]/g, '');
  const svg = encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'>`+
    `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='#0f172a'/><stop offset='100%' stop-color='#1e293b'/></linearGradient></defs>`+
    `<rect width='100%' height='100%' fill='url(#g)'/>`+
    `<text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#94a3b8' font-family='Inter, Arial' font-size='22'>${alt}</text>`+
    `</svg>`
  );
  img.src = `data:image/svg+xml;charset=utf-8,${svg}`;
}

function wireImageFallbacks() {
  document.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', () => applyImageFallback(img), { once: true });
  });
}

// Run after DOM is ready (this script is at the end of body, safe to run now)
wireImageFallbacks();

// Simple form handling
function serializeForm(form) {
  const data = new FormData(form);
  const entries = [];
  for (const [key, value] of data.entries()) entries.push(`${key}: ${value}`);
  return entries.join('\n');
}

function emailFallback(subject, body) {
  const mailto = `mailto:bookings@guesthouse.example?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = mailto;
}

const API_BASE = '';

async function fetchRoomsAvailability(checkin, checkout) {
  const params = new URLSearchParams();
  if (checkin) params.set('checkin', checkin);
  if (checkout) params.set('checkout', checkout);
  const res = await fetch(`${API_BASE}/api/rooms?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch rooms');
  return res.json();
}

function updateRoomBadges(rooms) {
  document.querySelectorAll('.room-card').forEach(card => {
    const roomId = Number(card.getAttribute('data-room-id'));
    const badge = card.querySelector('[data-status]');
    const bookBtn = card.querySelector('.book-btn');
    const room = rooms.find(r => r.id === roomId);
    if (!badge || !room) return;
    badge.textContent = room.isBooked ? 'Booked' : 'Free';
    badge.classList.toggle('booked', room.isBooked);
    badge.classList.toggle('free', !room.isBooked);
    if (bookBtn) bookBtn.toggleAttribute('disabled', room.isBooked);
  });
}

function setDefaultDates() {
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 86400000);
  const toStr = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const availCheckin = document.getElementById('availCheckin');
  const availCheckout = document.getElementById('availCheckout');
  const bookingCheckin = document.getElementById('bookingCheckin');
  const bookingCheckout = document.getElementById('bookingCheckout');
  if (availCheckin && !availCheckin.value) availCheckin.value = toStr(today);
  if (availCheckout && !availCheckout.value) availCheckout.value = toStr(tomorrow);
  if (bookingCheckin && !bookingCheckin.value) bookingCheckin.value = toStr(today);
  if (bookingCheckout && !bookingCheckout.value) bookingCheckout.value = toStr(tomorrow);
}

async function refreshAvailability() {
  const ci = document.getElementById('availCheckin')?.value;
  const co = document.getElementById('availCheckout')?.value;
  if (ci && co && new Date(ci) >= new Date(co)) {
    alert('Check‑out must be after check‑in.');
    return;
  }
  try {
    const rooms = await fetchRoomsAvailability(ci, co);
    updateRoomBadges(rooms);
  } catch (e) {
    console.error(e);
  }
}

document.getElementById('refreshAvailability')?.addEventListener('click', refreshAvailability);
document.getElementById('availCheckin')?.addEventListener('change', refreshAvailability);
document.getElementById('availCheckout')?.addEventListener('change', refreshAvailability);

setDefaultDates();
refreshAvailability();

// Booking form to backend
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    const checkin = form.checkin.value;
    const checkout = form.checkout.value;
    if (checkin && checkout && new Date(checkin) >= new Date(checkout)) {
      alert('Check‑out must be after check‑in.');
      return;
    }
    const roomType = form.room.value;
    const roomMap = { 'Standard': 1, 'Deluxe': 2, 'Family Suite': 3 };
    const body = {
      room_id: roomMap[roomType],
      name: form.name.value,
      email: form.email.value,
      guests: Number(form.guests.value),
      checkin,
      checkout,
      message: form.message.value || null
    };
    try {
      const res = await fetch(`${API_BASE}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking failed');
      alert('Booking request confirmed! We have saved your booking.');
      refreshAvailability();
      form.reset();
      setDefaultDates();
    } catch (err) {
      alert(`Booking failed: ${err.message}`);
    }
  });
}

const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    const summary = serializeForm(form);
    emailFallback('Contact Message', summary);
  });
}


