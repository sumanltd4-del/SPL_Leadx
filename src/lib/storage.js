
/**
 * SPL LEADX
 * Safe local storage utilities
 *
 * Never store passwords, OTPs, bank account details,
 * wallet balances or authentication tokens here.
 */

const isBrowser = typeof window !== "undefined";

function getStorage() {
  if (!isBrowser) return null;

  try {
    return window.localStorage;
  } catch (error) {
    console.warn("Local storage is unavailable:", error);
    return null;
  }
}

// Save a value
export function setStorage(key, value) {
  const storage = getStorage();

  if (!storage || !key) return false;

  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error("Storage save failed:", error);
    return false;
  }
}

// Read a value
export function getStorageValue(key, fallback = null) {
  const storage = getStorage();

  if (!storage || !key) return fallback;

  try {
    const value = storage.getItem(key);

    if (value === null) return fallback;

    return JSON.parse(value);
  } catch (error) {
    console.warn("Storage read failed:", error);
    return fallback;
  }
}

// Remove one value
export function removeStorage(key) {
  const storage = getStorage();

  if (!storage || !key) return false;

  try {
    storage.removeItem(key);
    return true;
  } catch (error) {
    console.error("Storage removal failed:", error);
    return false;
  }
}

// Clear all app-owned keys only
export function clearAppStorage(prefix = "spl_leadx_") {
  const storage = getStorage();

  if (!storage) return false;

  try {
    const keysToRemove = [];

    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);

      if (key && key.startsWith(prefix)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach((key) => storage.removeItem(key));

    return true;
  } catch (error) {
    console.error("App storage cleanup failed:", error);
    return false;
  }
}

// Check whether a key exists
export function hasStorage(key) {
  const storage = getStorage();

  if (!storage || !key) return false;

  try {
    return storage.getItem(key) !== null;
  } catch {
    return false;
  }
}

// Save temporary UI preference
export function setPreference(key, value) {
  if (!key) return false;

  return setStorage(`spl_leadx_${key}`, value);
}

// Read temporary UI preference
export function getPreference(key, fallback = null) {
  if (!key) return fallback;

  return getStorageValue(`spl_leadx_${key}`, fallback);
}

// Remove temporary UI preference
export function removePreference(key) {
  if (!key) return false;

  return removeStorage(`spl_leadx_${key}`);
}
