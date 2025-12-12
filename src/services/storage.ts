// src/services/storage.ts
import { CognitiveProfile } from "../types";

const USER_KEY = "mirrormind_current_user";
const PROFILE_PREFIX = "mirrormind_profile_";

/* -------------------------
   Current user helpers
   ------------------------- */

export const saveCurrentUser = (user: { id: string; name: string }) => {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (err) {
    console.warn("Failed to save current user:", err);
  }
};

export const loadCurrentUser = (): { id: string; name: string } | null => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn("Failed to load current user:", err);
    return null;
  }
};

export const clearCurrentUser = () => {
  try {
    localStorage.removeItem(USER_KEY);
  } catch (err) {
    console.warn("Failed to clear current user:", err);
  }
};

/* -------------------------
   Profile persistence (sync helpers)
   ------------------------- */

/**
 * Save profile into localStorage (synchronous).
 * Use this for fast access and to maintain backwards compatibility.
 */
export const saveProfileToStorage = (profile: CognitiveProfile) => {
  try {
    const key = PROFILE_PREFIX + profile.user_id;
    localStorage.setItem(key, JSON.stringify(profile));
  } catch (err) {
    console.warn("Failed to save profile to storage:", err);
  }
};

/**
 * Load profile synchronously from localStorage.
 * Returns CognitiveProfile | null
 */
export const loadProfileFromStorage = (userId: string): CognitiveProfile | null => {
  try {
    const key = PROFILE_PREFIX + userId;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as CognitiveProfile) : null;
  } catch (err) {
    console.warn("Failed to load profile from storage:", err);
    return null;
  }
};

export const clearProfileFromStorage = (userId: string) => {
  try {
    const key = PROFILE_PREFIX + userId;
    localStorage.removeItem(key);
  } catch (err) {
    console.warn("Failed to clear profile:", err);
  }
};

export const listAllProfiles = (): string[] => {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(PROFILE_PREFIX))
    .map((k) => k.replace(PROFILE_PREFIX, ""));
};
