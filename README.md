# Guest House Website

A responsive, single-page guest house website with booking request, contact form, and photo galleries (exterior, rooms, lawn).

## Files
- `index.html` – Main page with sections: Home, Rooms, Gallery, Booking, Contact
- `styles.css` – Responsive styles and modern theme
- `script.js` – Interactivity: mobile menu, lightbox gallery, scroll to top, form handling

## How to use
1. With backend (database + booking):
   - Install Node.js LTS.
   - In this folder, run: `npm install` then `npm start`.
   - Open `http://localhost:3000`.
2. Frontend-only (no database): open `index.html` directly in your browser.

## Customize
- Colors/fonts: edit `:root` variables in `styles.css`.
- Rooms: update cards in the `Rooms` section of `index.html`.
- Gallery: replace `<img class="gallery-item">` sources in the `Gallery` section.
- Map: replace the Google Maps iframe in the `Contact` section with your location.

## Booking & Contact
When running the server, bookings are saved to `guesthouse.db` (SQLite). Availability is computed server-side to mark rooms as Free/Booked for selected dates. Endpoints:

- GET `/api/rooms?checkin=YYYY-MM-DD&checkout=YYYY-MM-DD` → list rooms with `isBooked` flag
- POST `/api/bookings` JSON `{ room_id, name, email, guests, checkin, checkout, message? }`
- GET `/api/bookings` → list bookings

If you run frontend-only, forms fall back to `mailto:` behavior.

## License
MIT
