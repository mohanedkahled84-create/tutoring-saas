// A stored browser default seeds new tabs; an open tab owns its current language.
// Do not read the shared default on each render: another portal may change it.
const defaultKey = 'centrly_locale';
const tabKey = 'centrly_locale_tab_v1';
const valid = value => value === 'ar' || value === 'en';
const read = (storage, key) => { try { return storage?.getItem(key); } catch { return null; } };
const write = (storage, key, value) => { try { storage?.setItem(key, value); } catch {} };

export function createLocalePreference({storage, tabStorage, fallback = 'ar'} = {}) {
  let selected;
  return {
    get() {
      if (!selected) {
        const tab = read(tabStorage, tabKey), saved = read(storage, defaultKey);
        selected = valid(tab) ? tab : valid(saved) ? saved : valid(fallback) ? fallback : 'ar';
        // Seed even the default language so reloads cannot pick up another tab's choice.
        write(tabStorage, tabKey, selected);
      }
      return selected;
    },
    set(value) {
      selected = value === 'en' ? 'en' : 'ar';
      write(tabStorage, tabKey, selected);
      write(storage, defaultKey, selected);
      return selected;
    },
  };
}
