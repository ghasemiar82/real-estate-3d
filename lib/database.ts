import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { cookies } from 'next/headers';
import { MOCK_TOUR } from '@/data/mockTour';
import type { VirtualTour } from '@/types/tour';

let connection: DatabaseSync;

export function database() {
  if (!connection) {
    mkdirSync('.nama', { recursive: true });
    const db = new DatabaseSync('.nama/listings.sqlite');
    db.exec(`PRAGMA busy_timeout=5000;
      PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS listings (
        id TEXT PRIMARY KEY, owner TEXT NOT NULL, visible INTEGER NOT NULL,
        revision INTEGER NOT NULL, updated INTEGER NOT NULL, data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS images (
        path TEXT PRIMARY KEY, listing TEXT REFERENCES listings(id) ON DELETE CASCADE,
        image BLOB NOT NULL, preview BLOB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS owner_listings ON listings(owner, updated DESC);
      CREATE INDEX IF NOT EXISTS public_listings ON listings(visible, updated DESC);
      CREATE INDEX IF NOT EXISTS listing_images ON images(listing);`);
    connection = db;
  }
  return connection;
}

export async function ownerId() {
  return (await cookies()).get('nama-owner')?.value ?? '';
}

export function listings(owner?: string): VirtualTour[] {
  const rows = database().prepare(`SELECT data FROM listings WHERE ${owner === undefined ? 'visible=1' : 'owner=?'} ORDER BY updated DESC`)
    .all(...(owner === undefined ? [] : [owner]));
  const tours = rows.map(row => JSON.parse(String(row.data)) as VirtualTour);
  return owner === undefined ? [...tours, MOCK_TOUR] : tours;
}

export function getListing(id: string, owner?: string): VirtualTour | undefined {
  if (id === MOCK_TOUR.id && owner === undefined) return MOCK_TOUR;
  const row = database().prepare(`SELECT data FROM listings WHERE id=? AND ${owner === undefined ? 'visible=1' : 'owner=?'}`)
    .get(id, ...(owner === undefined ? [] : [owner]));
  if (row) return JSON.parse(String(row.data));
}
