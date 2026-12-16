// Safe wrappers around localStorage and sessionStorage.
// JSON.stringify / JSON.parse convert objects to and from text.
// Browser storage can throw (private mode, quota), so every call uses try/catch.

const PREFIX = 'oms:';

function make(storageName) {
  const getStore = () => {
    try {
      return window[storageName];
    } catch {
      return null;
    }
  };
  return {
    get(key, fallback = null) {
      try {
        const raw = getStore()?.getItem(PREFIX + key);
        return raw === null || raw === undefined ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        getStore()?.setItem(PREFIX + key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    remove(key) {
      try {
        getStore()?.removeItem(PREFIX + key);
      } catch {
        /* ignore */
      }
    },
    clearAll() {
      try {
        const store = getStore();
        if (!store) return;
        Object.keys(store).filter((k) => k.startsWith(PREFIX)).forEach((k) => store.removeItem(k));
      } catch {
        /* ignore */
      }
    },
  };
}

// localStorage: survives browser restarts (theme, preferences, favourites)
export const local = make('localStorage');
// sessionStorage: cleared when the tab closes (booking progress)
export const session = make('sessionStorage');
