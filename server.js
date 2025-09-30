import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import sqlite3 from 'sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Database setup
const dbFile = path.join(__dirname, 'guesthouse.db');
const db = new sqlite3.Database(dbFile);

function initDb() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      capacity INTEGER NOT NULL
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      guests INTEGER NOT NULL,
      checkin TEXT NOT NULL,    -- YYYY-MM-DD
      checkout TEXT NOT NULL,   -- YYYY-MM-DD (exclusive)
      message TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(room_id) REFERENCES rooms(id)
    )`);

    // Seed rooms if empty
    db.get('SELECT COUNT(*) as count FROM rooms', (err, row) => {
      if (err) { console.error('DB error:', err); return; }
      if (row && row.count === 0) {
        const stmt = db.prepare('INSERT INTO rooms (id, name, type, capacity) VALUES (?, ?, ?, ?)');
        stmt.run(1, 'Standard Room', 'Standard', 2);
        stmt.run(2, 'Deluxe Room', 'Deluxe', 2);
        stmt.run(3, 'Family Suite', 'Family Suite', 4);
        stmt.finalize();
        console.log('Seeded rooms table.');
      }
    });
  });
}

initDb();

// Helpers
function isOverlap(aStart, aEnd, bStart, bEnd) {
  // Dates are strings YYYY-MM-DD; compare as dates
  const aS = new Date(aStart); const aE = new Date(aEnd);
  const bS = new Date(bStart); const bE = new Date(bEnd);
  return aS < bE && bS < aE; // overlap if ranges intersect (checkout exclusive)
}

function todayStr() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// API: Get rooms with availability for a date range
app.get('/api/rooms', (req, res) => {
  const checkin = (req.query.checkin || todayStr());
  const checkout = (req.query.checkout || todayStr());
  if (!/\d{4}-\d{2}-\d{2}/.test(checkin) || !/\d{4}-\d{2}-\d{2}/.test(checkout)) {
    return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
  }
  db.all('SELECT * FROM rooms ORDER BY id ASC', (err, rooms) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    const placeholders = rooms.map(() => '?').join(',');
    const roomIds = rooms.map(r => r.id);
    if (roomIds.length === 0) return res.json([]);
    const sql = `SELECT room_id, checkin, checkout FROM bookings WHERE room_id IN (${placeholders})`;
    db.all(sql, roomIds, (err2, bookings) => {
      if (err2) return res.status(500).json({ error: 'DB error' });
      const byRoom = new Map();
      for (const r of rooms) byRoom.set(r.id, []);
      for (const b of bookings) byRoom.get(b.room_id).push(b);
      const result = rooms.map(r => {
        const overlaps = byRoom.get(r.id).some(b => isOverlap(checkin, checkout, b.checkin, b.checkout));
        return { id: r.id, name: r.name, type: r.type, capacity: r.capacity, isBooked: overlaps };
      });
      res.json(result);
    });
  });
});

// API: Create a booking
app.post('/api/bookings', (req, res) => {
  const { room_id, name, email, guests, checkin, checkout, message } = req.body || {};
  if (!room_id || !name || !email || !guests || !checkin || !checkout) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }
  // Validate date order
  if (new Date(checkin) >= new Date(checkout)) {
    return res.status(400).json({ error: 'Checkout must be after checkin.' });
  }
  // Ensure room exists
  db.get('SELECT * FROM rooms WHERE id = ?', [room_id], (err, room) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    // Check overlap
    db.all('SELECT checkin, checkout FROM bookings WHERE room_id = ?', [room_id], (err2, rows) => {
      if (err2) return res.status(500).json({ error: 'DB error' });
      const hasOverlap = rows.some(b => isOverlap(checkin, checkout, b.checkin, b.checkout));
      if (hasOverlap) return res.status(409).json({ error: 'Room not available for selected dates.' });
      // Insert
      const stmt = db.prepare('INSERT INTO bookings (room_id, name, email, guests, checkin, checkout, message) VALUES (?, ?, ?, ?, ?, ?, ?)');
      stmt.run(room_id, name, email, guests, checkin, checkout, message || null, function(err3) {
        if (err3) return res.status(500).json({ error: 'DB error' });
        res.status(201).json({ id: this.lastID, success: true });
      });
    });
  });
});

// API: List bookings (optional)
app.get('/api/bookings', (req, res) => {
  db.all('SELECT * FROM bookings ORDER BY created_at DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json(rows);
  });
});

// Serve static frontend
app.use(express.static(__dirname));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});


