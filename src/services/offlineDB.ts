// src/services/offlineDB.ts
import { openDB, IDBPDatabase } from "idb";
import { CognitiveProfile, ChatMessage, Session } from "../types";

const DB_NAME = "mirrorMindDB";
const DB_VERSION = 1;

// Exact store names as requested
const STORE_PROFILE = "profile";
const STORE_CHATS = "chats";
const STORE_META = "meta";

type MirrorDB = IDBPDatabase;

/**
 * Singleton DB promise
 */
let dbPromise: Promise<MirrorDB> | null = null;

function getDB(): Promise<MirrorDB> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // profile store - key is userId
        if (!db.objectStoreNames.contains(STORE_PROFILE)) {
          db.createObjectStore(STORE_PROFILE, { keyPath: "userId" });
        }
        // chats store - key is id
        if (!db.objectStoreNames.contains(STORE_CHATS)) {
          db.createObjectStore(STORE_CHATS, { keyPath: "id" });
        }
        // meta store - generic key/value
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
      },
    });
  }
  return dbPromise;
}

/**
 * Save a profile for a userId
 * Signature: saveProfile(userId: string, profile: CognitiveProfile): Promise<void>
 */
export async function saveProfile(userId: string, profile: CognitiveProfile): Promise<void> {
  const db = await getDB();
  // We store an object { userId, profile } because keyPath is userId
  await db.put(STORE_PROFILE, { userId, profile });
}

/**
 * Load a profile for a userId
 * Signature: loadProfile(userId: string): Promise<CognitiveProfile | null>
 */
export async function loadProfile(userId: string): Promise<CognitiveProfile | null> {
  const db = await getDB();
  const rec = await db.get(STORE_PROFILE, userId);
  return rec?.profile ?? null;
}

/**
 * Save chats (array) for a user.
 * We store one record per user with id `chats_<userId>`
 * Signature: saveChat(userId: string, messages: ChatMessage[]): Promise<void>
 */
export async function saveChat(userId: string, messages: ChatMessage[]): Promise<void> {
  const db = await getDB();
  const id = `chats_${userId}`;
  await db.put(STORE_CHATS, { id, userId, messages });
}

/**
 * Load chats for a user
 * Signature: loadChats(userId: string): Promise<ChatMessage[]>
 */
export async function loadChats(userId: string): Promise<ChatMessage[]> {
  const db = await getDB();
  const id = `chats_${userId}`;
  const rec = await db.get(STORE_CHATS, id);
  return rec?.messages ?? [];
}

/**
 * Save a meta key/value
 */
export async function saveMeta(key: string, value: any): Promise<void> {
  const db = await getDB();
  await db.put(STORE_META, value, key);
}

/**
 * Load meta by key
 */
export async function loadMeta(key: string): Promise<any> {
  const db = await getDB();
  return db.get(STORE_META, key);
}

/* ------------------------------------------------------------------
   SESSION MANAGEMENT
   Reusing STORE_CHATS with distinct key prefix "session_"
   ------------------------------------------------------------------ */

export async function saveSession(session: Session) {
  const db = await getDB();
  await db.put(STORE_CHATS, { id: `session_${session.sessionId}`, session });
}

export async function loadSessions(userId: string): Promise<Session[]> {
  const db = await getDB();
  const all = await db.getAll(STORE_CHATS);
  // Filter for records that look like sessions and belong to the user
  return (all ?? [])
    .filter((r: any) => r?.id?.startsWith("session_") && r.session?.meta?.userId === userId)
    .map((r: any) => r.session as Session);
}

export async function getSession(sessionId: string): Promise<Session | null> {
  const db = await getDB();
  const rec = await db.get(STORE_CHATS, `session_${sessionId}`);
  return rec?.session ?? null;
}

export async function updateSession(session: Session) {
  const db = await getDB();
  await db.put(STORE_CHATS, { id: `session_${session.sessionId}`, session });
}

export async function deleteSession(sessionId: string) {
  const db = await getDB();
  await db.delete(STORE_CHATS, `session_${sessionId}`);
}
