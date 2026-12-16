// A small JSON "database".
// Data is kept in memory and saved to a JSON file with fs/promises (non-blocking I/O).
// This is enough for a demo project — it is NOT a real database.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildSeedData } from '../data/seed.js';

const FILE = path.resolve(process.env.DATA_FILE || './data-store/db.json');
let saveTimer = null;
let persist = true;

export const db = { data: null };

// Load the saved file, or create fresh demo data the first time
export async function loadDb({ save = true } = {}) {
  persist = save;
  if (save) {
    try {
      db.data = JSON.parse(await fs.readFile(FILE, 'utf8'));
      return;
    } catch {
      console.log('[db] No data file yet — creating demo data');
    }
  }
  db.data = buildSeedData();
  await saveNow();
}

export async function saveNow() {
  if (!persist) return;
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db.data, null, 2));
}

// Many quick changes → one file write (debounce)
export function save() {
  if (!persist) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveNow().catch((e) => console.error('[db] save failed:', e.message)), 150);
}

export async function resetDb() {
  db.data = buildSeedData();
  await saveNow();
}

// Small helpers used by the routes
export const list = (name) => db.data[name];
export const findById = (name, id) => db.data[name].find((item) => item.id === id) || null;
export const newId = (prefix) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
export const now = () => new Date().toISOString();
