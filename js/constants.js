/**
 * FlowLedger — Constants, Category Metadata, and Sample Seed Data
 */
(function (global) {
  'use strict';

  const App = (global.FlowLedger = global.FlowLedger || {});

  App.STORAGE_KEYS = {
    TRANSACTIONS: 'flowledger_transactions_inr_v1',
    INITIALIZED: 'flowledger_initialized_inr_v1',
    THEME: 'flowledger_theme_v1',
  };

  App.MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  App.MONTH_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  /**
   * Required 10 categories with distinct accent colors, subtle backgrounds, and inline SVG icons.
   */
  App.CATEGORIES = {
    Food: {
      color: '#f97316',
      bg: 'rgba(249, 115, 22, 0.14)',
      defaultType: 'expense',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>',
    },
    Shopping: {
      color: '#ec4899',
      bg: 'rgba(236, 72, 153, 0.14)',
      defaultType: 'expense',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    },
    Transport: {
      color: '#3b82f6',
      bg: 'rgba(59, 130, 246, 0.14)',
      defaultType: 'expense',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
    },
    Education: {
      color: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.14)',
      defaultType: 'expense',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    },
    Entertainment: {
      color: '#a855f7',
      bg: 'rgba(168, 85, 247, 0.14)',
      defaultType: 'expense',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
    },
    Healthcare: {
      color: '#ef4444',
      bg: 'rgba(239, 68, 68, 0.14)',
      defaultType: 'expense',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    },
    Bills: {
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.14)',
      defaultType: 'expense',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    },
    Salary: {
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.14)',
      defaultType: 'income',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    },
    Freelancing: {
      color: '#06b6d4',
      bg: 'rgba(6, 182, 212, 0.14)',
      defaultType: 'income',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    },
    Other: {
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.16)',
      defaultType: 'expense',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>',
    },
  };

  App.CATEGORY_LIST = Object.keys(App.CATEGORIES);

  /**
   * Build realistic sample transactions relative to the current year so charts look vibrant immediately.
   */
  App.getSeedTransactions = function () {
    const now = new Date();
    const year = now.getFullYear();
    const pad = (n) => String(n).padStart(2, '0');
    const makeDate = (monthOffset, day) => {
      const d = new Date(year, now.getMonth() - monthOffset, day);
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    };

    return [
      { id: 'seed-1', title: 'Monthly Software Engineering Salary', amount: 85000, type: 'income', category: 'Salary', date: makeDate(0, 1) },
      { id: 'seed-2', title: 'UI/UX Consulting Retainer', amount: 24500, type: 'income', category: 'Freelancing', date: makeDate(0, 8) },
      { id: 'seed-3', title: 'Apartment Rent & Electricity Bill', amount: 22500, type: 'expense', category: 'Bills', date: makeDate(0, 3) },
      { id: 'seed-4', title: 'Fresh Groceries & Supermart', amount: 6200, type: 'expense', category: 'Food', date: makeDate(0, 11) },
      { id: 'seed-5', title: 'Wireless Studio Headphones', amount: 7499, type: 'expense', category: 'Shopping', date: makeDate(0, 12) },
      { id: 'seed-6', title: 'Metro Smart Card & Airport Cab', amount: 2450, type: 'expense', category: 'Transport', date: makeDate(0, 14) },
      { id: 'seed-7', title: 'Dental Checkup & Pharmacy', amount: 1680, type: 'expense', category: 'Healthcare', date: makeDate(0, 10) },

      { id: 'seed-8', title: 'Monthly Software Engineering Salary', amount: 85000, type: 'income', category: 'Salary', date: makeDate(1, 1) },
      { id: 'seed-9', title: 'Design System Audit Project', amount: 18500, type: 'income', category: 'Freelancing', date: makeDate(1, 18) },
      { id: 'seed-10', title: 'Apartment Rent & Fiber Broadband', amount: 21800, type: 'expense', category: 'Bills', date: makeDate(1, 3) },
      { id: 'seed-11', title: 'Family Dinner & Specialty Coffee', amount: 4850.50, type: 'expense', category: 'Food', date: makeDate(1, 14) },
      { id: 'seed-12', title: 'Frontend Architecture Course', amount: 4999, type: 'expense', category: 'Education', date: makeDate(1, 9) },
      { id: 'seed-13', title: 'IMAX Movie & Live Concert', amount: 2650, type: 'expense', category: 'Entertainment', date: makeDate(1, 22) },

      { id: 'seed-14', title: 'Monthly Software Engineering Salary', amount: 82000, type: 'income', category: 'Salary', date: makeDate(2, 1) },
      { id: 'seed-15', title: 'Apartment Rent & Maintenance', amount: 22000, type: 'expense', category: 'Bills', date: makeDate(2, 4) },
      { id: 'seed-16', title: 'Monthly Groceries & Tiffin', amount: 5420, type: 'expense', category: 'Food', date: makeDate(2, 16) },
      { id: 'seed-17', title: 'Festive Wardrobe & Footwear', amount: 8950, type: 'expense', category: 'Shopping', date: makeDate(2, 20) },
      { id: 'seed-18', title: 'Intercity Train & Fuel', amount: 3180, type: 'expense', category: 'Transport', date: makeDate(2, 12) },

      { id: 'seed-19', title: 'Monthly Software Engineering Salary', amount: 82000, type: 'income', category: 'Salary', date: makeDate(3, 1) },
      { id: 'seed-20', title: 'SaaS Landing Page Freelance', amount: 32000, type: 'income', category: 'Freelancing', date: makeDate(3, 19) },
      { id: 'seed-21', title: 'Apartment Rent & Utilities', amount: 21500, type: 'expense', category: 'Bills', date: makeDate(3, 3) },
      { id: 'seed-22', title: 'Cloud Certification Exam', amount: 12500, type: 'expense', category: 'Education', date: makeDate(3, 15) },
      { id: 'seed-23', title: 'OTT & Music Streaming Bundle', amount: 1450, type: 'expense', category: 'Entertainment', date: makeDate(3, 8) },
      { id: 'seed-24', title: 'Ergonomic Desk Lamp & Stand', amount: 2890, type: 'expense', category: 'Other', date: makeDate(3, 25) },

      { id: 'seed-25', title: 'Monthly Software Engineering Salary', amount: 82000, type: 'income', category: 'Salary', date: makeDate(4, 1) },
      { id: 'seed-26', title: 'Apartment Rent & Insurance', amount: 23200, type: 'expense', category: 'Bills', date: makeDate(4, 2) },
      { id: 'seed-27', title: 'Groceries & Team Lunch', amount: 4650, type: 'expense', category: 'Food', date: makeDate(4, 13) },
      { id: 'seed-28', title: 'Annual Full-Body Health Checkup', amount: 3999, type: 'expense', category: 'Healthcare', date: makeDate(4, 21) },

      { id: 'seed-29', title: 'Monthly Software Engineering Salary', amount: 82000, type: 'income', category: 'Salary', date: makeDate(5, 1) },
      { id: 'seed-30', title: 'Apartment Rent & Utilities', amount: 21500, type: 'expense', category: 'Bills', date: makeDate(5, 3) },
      { id: 'seed-31', title: 'Weekend Highway Trip & Fuel', amount: 5600, type: 'expense', category: 'Transport', date: makeDate(5, 17) },
      { id: 'seed-32', title: 'Comedy Show & Weekend Dining', amount: 3450, type: 'expense', category: 'Entertainment', date: makeDate(5, 24) },
    ];
  };
})(window);
