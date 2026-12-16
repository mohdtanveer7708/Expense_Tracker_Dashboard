/**
 * FlowLedger — LocalStorage Persistence Layer
 */
(function (global) {
  'use strict';

  const App = (global.FlowLedger = global.FlowLedger || {});

  function normalizeTransaction(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const type = raw.type === 'income' ? 'income' : raw.type === 'expense' ? 'expense' : null;
    const amount = Number(raw.amount);
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    const category = App.CATEGORY_LIST.includes(raw.category) ? raw.category : 'Other';
    const parsedDate = App.utils.parseISODate(raw.date);

    if (!type || !title || !Number.isFinite(amount) || amount <= 0 || !parsedDate) {
      return null;
    }

    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : App.utils.generateId(),
      title: title.slice(0, 80),
      amount: Math.round(amount * 100) / 100,
      type,
      category,
      date: raw.date,
    };
  }

  App.storage = {
    loadTransactions() {
      try {
        const initialized = global.localStorage.getItem(App.STORAGE_KEYS.INITIALIZED);
        const raw = global.localStorage.getItem(App.STORAGE_KEYS.TRANSACTIONS);

        if (!initialized && raw === null) {
          const seeded = App.getSeedTransactions();
          this.saveTransactions(seeded);
          global.localStorage.setItem(App.STORAGE_KEYS.INITIALIZED, 'true');
          return seeded;
        }

        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.map(normalizeTransaction).filter(Boolean);
      } catch (err) {
        console.error('Failed to read transactions from LocalStorage:', err);
        return [];
      }
    },

    saveTransactions(transactions) {
      try {
        global.localStorage.setItem(App.STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
        global.localStorage.setItem(App.STORAGE_KEYS.INITIALIZED, 'true');
        return true;
      } catch (err) {
        console.error('Failed to save transactions to LocalStorage:', err);
        return false;
      }
    },

    loadTheme() {
      try {
        const saved = global.localStorage.getItem(App.STORAGE_KEYS.THEME);
        if (saved === 'light' || saved === 'dark') return saved;
        if (global.matchMedia && global.matchMedia('(prefers-color-scheme: light)').matches) {
          return 'light';
        }
      } catch (err) {
        console.error('Failed to read theme preference:', err);
      }
      return 'dark';
    },

    saveTheme(theme) {
      try {
        global.localStorage.setItem(App.STORAGE_KEYS.THEME, theme);
      } catch (err) {
        console.error('Failed to save theme preference:', err);
      }
    },
  };
})(window);
