import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import type { PortalData, Settings } from "@/lib/types";

/**
 * Firestore layout for the GTI portal — one collection per book, document
 * id = the record's own id, so every order, client, certificate, quote,
 * invoice and payment is a real Firestore document (not one big blob).
 * Settings and the seed marker live under the `meta` collection.
 *
 * Seeding is automatic: the first device to load the portal with Firebase
 * configured writes the sample books once (or migrates that browser's
 * local books, see src/lib/store.tsx). Nothing here invents real people —
 * the seed is the same sample data as src/lib/seed.ts.
 */

export const BOOK_COLLECTIONS = {
  clients: "clients",
  desks: "desks",
  orders: "orders",
  certificates: "certificates",
  inspectionRecords: "inspectionRecords",
  stickerStock: "stickerStock",
  attendance: "attendance",
  quotes: "quotes",
  invoices: "invoices",
  payments: "payments",
  registers: "registers",
  expenses: "expenses",
  salaries: "salaries",
  messages: "messages",
  feedback: "feedback",
  socialPosts: "socialPosts",
  followUps: "followUps",
  leave: "leave",
  pettyCash: "pettyCash",
  cashHandovers: "cashHandovers",
  incentives: "incentives",
} as const satisfies Record<keyof PortalData, string>;

export type BookKey = keyof typeof BOOK_COLLECTIONS;

const META_COLLECTION = "meta";
const BOOKS_DOC_ID = "books";
const SETTINGS_DOC_ID = "settings";

type FirestoreBooks = {
  data: PortalData | null;
  settings: Settings | null;
  seeded: boolean;
};

/** Firestore rejects `undefined` values — strip them before any write. */
function clean<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export async function isSeeded(db: Firestore): Promise<boolean> {
  const snap = await getDoc(doc(db, META_COLLECTION, BOOKS_DOC_ID));
  return snap.exists() && snap.data()?.seeded === true;
}

async function markSeeded(db: Firestore): Promise<void> {
  await setDoc(doc(db, META_COLLECTION, BOOKS_DOC_ID), {
    seeded: true,
    seededAt: new Date().toISOString(),
    sampleData: true,
  });
}

/**
 * Write the whole book set to Firestore: every record upserted, and any
 * document no longer in the books deleted (so deletes in the portal are
 * real deletes in Firestore). Settings are stored separately.
 */
export async function saveBooksToFirestore(
  db: Firestore,
  data: PortalData,
  settings: Settings,
): Promise<void> {
  const cleanData = clean(data);
  const batch = writeBatch(db);
  for (const key of Object.keys(BOOK_COLLECTIONS) as BookKey[]) {
    const rows = cleanData[key] as { id: string }[];
    const existing = await getDocs(collection(db, BOOK_COLLECTIONS[key]));
    const keep = new Set(rows.map((row) => row.id));
    for (const snap of existing.docs) {
      if (!keep.has(snap.id)) batch.delete(snap.ref);
    }
    for (const row of rows) {
      batch.set(doc(db, BOOK_COLLECTIONS[key], row.id), { ...row });
    }
  }
  batch.set(doc(db, META_COLLECTION, SETTINGS_DOC_ID), { ...clean(settings) });
  await batch.commit();
  await markSeeded(db);
}

export async function loadBooksFromFirestore(db: Firestore): Promise<FirestoreBooks> {
  const seeded = await isSeeded(db);
  if (!seeded) return { data: null, settings: null, seeded: false };
  const data = {} as PortalData;
  for (const key of Object.keys(BOOK_COLLECTIONS) as BookKey[]) {
    const snap = await getDocs(collection(db, BOOK_COLLECTIONS[key]));
    (data as Record<string, unknown>)[key] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const settingsSnap = await getDoc(doc(db, META_COLLECTION, SETTINGS_DOC_ID));
  const settings = settingsSnap.exists() ? (settingsSnap.data() as Settings) : null;
  return { data, settings, seeded: true };
}
