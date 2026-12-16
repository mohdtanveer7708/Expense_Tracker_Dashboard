/**
 * FlowLedger — Utility Helpers (Formatting, Parsing, Validation, CSV Export)
 */
(function (global) {
  'use strict';

  const App = (global.FlowLedger = global.FlowLedger || {});

  const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const compactCurrencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  App.utils = {
    /**
     * Format a numeric value as INR currency using Indian numbering (e.g., ₹1,450.00 or -₹1,680.00).
     */
    formatCurrency(value) {
      const num = Number(value) || 0;
      if (Math.abs(num) < 0.005) {
        return currencyFormatter.format(0);
      }
      const formattedAbs = currencyFormatter.format(Math.abs(num));
      return num < 0 ? `-${formattedAbs}` : formattedAbs;
    },

    /**
     * Format compact currency for chart Y-axis ticks (e.g., ₹50K, ₹1.5L).
     */
    formatCompactCurrency(value) {
      const num = Number(value) || 0;
      if (Math.abs(num) < 1000) {
        return (num < 0 ? '-' : '') + '₹' + Math.round(Math.abs(num));
      }
      const formattedAbs = compactCurrencyFormatter.format(Math.abs(num));
      return num < 0 ? `-${formattedAbs}` : formattedAbs;
    },

    /**
     * Safely parse YYYY-MM-DD without UTC timezone shift.
     */
    parseISODate(dateStr) {
      if (typeof dateStr !== 'string') return null;
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
      if (!match) return null;
      const year = Number(match[1]);
      const month = Number(match[2]) - 1;
      const day = Number(match[3]);
      const d = new Date(year, month, day);
      if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
        return null;
      }
      return { year, month, day, dateObj: d };
    },

    /**
     * Format YYYY-MM-DD into readable display string (e.g., 14 Dec 2026).
     */
    formatDate(dateStr) {
      const parsed = this.parseISODate(dateStr);
      if (!parsed) return dateStr || '';
      return parsed.dateObj.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    },

    /**
     * Get today's date in YYYY-MM-DD local format.
     */
    getTodayISO() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    },

    /**
     * Generate a collision-resistant unique ID.
     */
    generateId() {
      if (global.crypto && typeof global.crypto.randomUUID === 'function') {
        return global.crypto.randomUUID();
      }
      return 'tx-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    },

    /**
     * Escape HTML special characters to prevent XSS in template strings.
     */
    escapeHTML(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    /**
     * Validate a transaction payload and return { valid, errors, sanitized }.
     */
    validateTransaction(input) {
      const errors = {};

      const type = input.type === 'income' ? 'income' : input.type === 'expense' ? 'expense' : null;
      if (!type) {
        errors.type = 'Please select Income or Expense.';
      }

      const title = typeof input.title === 'string' ? input.title.trim() : '';
      if (!title) {
        errors.title = 'Transaction title is required.';
      } else if (title.length < 2) {
        errors.title = 'Title must be at least 2 characters.';
      } else if (title.length > 80) {
        errors.title = 'Title must be 80 characters or fewer.';
      }

      const rawAmount = Number(input.amount);
      if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
        errors.amount = 'Enter a valid amount greater than ₹0.00.';
      } else if (rawAmount > 999999999) {
        errors.amount = 'Amount exceeds maximum allowed limit.';
      }

      const category = App.CATEGORY_LIST.includes(input.category) ? input.category : null;
      if (!category) {
        errors.category = 'Please choose a valid category.';
      }

      const parsedDate = this.parseISODate(input.date);
      if (!parsedDate) {
        errors.date = 'Please select a valid date.';
      }

      return {
        valid: Object.keys(errors).length === 0,
        errors,
        sanitized: {
          title,
          amount: Math.round(rawAmount * 100) / 100,
          type: type || 'expense',
          category: category || 'Other',
          date: input.date,
        },
      };
    },

    /**
     * Export an array of transactions to a safe CSV file download.
     */
    exportTransactionsToCSV(transactions, filename) {
      const headers = ['ID', 'Date', 'Title', 'Type', 'Category', 'Amount (INR)'];
      const sanitizeCell = (val) => {
        let str = String(val ?? '');
        // Guard against spreadsheet formula injection
        if (/^[=+\-@\t\r]/.test(str)) {
          str = `'${str}`;
        }
        return `"${str.replace(/"/g, '""')}"`;
      };

      const rows = transactions.map((tx) => [
        sanitizeCell(tx.id),
        sanitizeCell(tx.date),
        sanitizeCell(tx.title),
        sanitizeCell(tx.type === 'income' ? 'Income' : 'Expense'),
        sanitizeCell(tx.category),
        sanitizeCell(Number(tx.amount).toFixed(2)),
      ].join(','));

      const csvContent = '\uFEFF' + [headers.map(sanitizeCell).join(','), ...rows].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = filename || `flowledger-transactions-${this.getTodayISO()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  };
})(window);
