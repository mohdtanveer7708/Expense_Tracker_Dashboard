/**
 * FlowLedger — Main Application Controller & State Management
 */
(function (global) {
  'use strict';

  const App = (global.FlowLedger = global.FlowLedger || {});

  const state = {
    transactions: [],
    theme: 'dark',
    filters: {
      year: 'all',
      month: 'all',
      search: '',
      type: 'all',
      category: 'all',
      sort: 'date-desc',
    },
    pendingConfirmAction: null,
  };

  function getPeriodTransactions() {
    const { year, month } = state.filters;
    return state.transactions.filter((tx) => {
      const parsed = App.utils.parseISODate(tx.date);
      if (!parsed) return false;
      if (year !== 'all' && parsed.year !== Number(year)) return false;
      if (month !== 'all' && parsed.month !== Number(month)) return false;
      return true;
    });
  }

  function getFilteredAndSortedTransactions(periodTransactions) {
    const { search, type, category, sort } = state.filters;
    const query = search.trim().toLowerCase();

    const filtered = periodTransactions.filter((tx) => {
      if (type !== 'all' && tx.type !== type) return false;
      if (category !== 'all' && tx.category !== category) return false;
      if (query) {
        const titleMatch = tx.title.toLowerCase().includes(query);
        const catMatch = tx.category.toLowerCase().includes(query);
        if (!titleMatch && !catMatch) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      switch (sort) {
        case 'date-asc':
          return a.date.localeCompare(b.date);
        case 'amount-desc':
          return b.amount - a.amount || b.date.localeCompare(a.date);
        case 'amount-asc':
          return a.amount - b.amount || b.date.localeCompare(a.date);
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date);
      }
    });

    return filtered;
  }

  function computeMetrics(periodTransactions) {
    let totalIncome = 0;
    let totalExpenses = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    periodTransactions.forEach((tx) => {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        incomeCount += 1;
      } else {
        totalExpenses += tx.amount;
        expenseCount += 1;
      }
    });

    const balance = totalIncome - totalExpenses;

    // Monthly Savings calculation
    let monthlySavings = 0;
    let monthlyIncome = 0;
    let savingsLabel = '';

    if (state.filters.month !== 'all') {
      monthlyIncome = totalIncome;
      monthlySavings = balance;
      const mName = App.MONTH_SHORT[Number(state.filters.month)] || '';
      savingsLabel = state.filters.year !== 'all'
        ? `${mName} ${state.filters.year}`
        : `${mName} (all years)`;
    } else {
      const now = new Date();
      let targetYear = state.filters.year !== 'all' ? Number(state.filters.year) : now.getFullYear();
      let targetMonth = now.getMonth();

      // If filtering a past/future year with no transactions in current calendar month, pick latest active month in that year
      const hasCurrentMonthInScope = state.transactions.some((tx) => {
        const p = App.utils.parseISODate(tx.date);
        return p && p.year === targetYear && p.month === targetMonth;
      });

      if (!hasCurrentMonthInScope && periodTransactions.length > 0) {
        const latest = [...periodTransactions].sort((a, b) => b.date.localeCompare(a.date))[0];
        const parsedLatest = App.utils.parseISODate(latest.date);
        if (parsedLatest) {
          targetYear = parsedLatest.year;
          targetMonth = parsedLatest.month;
        }
      }

      let monthExpense = 0;
      state.transactions.forEach((tx) => {
        const p = App.utils.parseISODate(tx.date);
        if (!p || p.year !== targetYear || p.month !== targetMonth) return;
        if (tx.type === 'income') monthlyIncome += tx.amount;
        else monthExpense += tx.amount;
      });

      monthlySavings = monthlyIncome - monthExpense;
      savingsLabel = `${App.MONTH_SHORT[targetMonth]} ${targetYear}`;
    }

    const savingsRate = monthlyIncome > 0
      ? Math.round((monthlySavings / monthlyIncome) * 100)
      : monthlySavings < 0 ? -100 : 0;

    return {
      balance,
      totalIncome,
      totalExpenses,
      incomeCount,
      expenseCount,
      monthlySavings,
      savingsRate,
      savingsLabel,
    };
  }

  function getPeriodLabel() {
    const { year, month } = state.filters;
    if (year === 'all' && month === 'all') {
      return 'Showing all transactions';
    }
    if (year !== 'all' && month === 'all') {
      return `Overview for ${year}`;
    }
    const mName = App.MONTH_NAMES[Number(month)] || '';
    if (year === 'all') {
      return `Overview for ${mName} (all years)`;
    }
    return `Overview for ${mName} ${year}`;
  }

  function hasActiveSearchOrFilters() {
    const f = state.filters;
    return (
      f.year !== 'all' ||
      f.month !== 'all' ||
      f.search.trim() !== '' ||
      f.type !== 'all' ||
      f.category !== 'all'
    );
  }

  function renderDashboard() {
    App.ui.populateYearFilter(state.transactions, state.filters.year);

    const periodTransactions = getPeriodTransactions();
    const sortedPeriod = [...periodTransactions].sort((a, b) => b.date.localeCompare(a.date));
    const filteredHistory = getFilteredAndSortedTransactions(periodTransactions);
    const metrics = computeMetrics(periodTransactions);

    App.ui.updateKPIs(metrics, getPeriodLabel(), metrics.savingsLabel);
    App.charts.update(periodTransactions, state.filters);
    App.ui.renderRecentTransactions(sortedPeriod);
    App.ui.renderCategoryBreakdown(periodTransactions);
    App.ui.renderTransactionHistory(
      filteredHistory,
      state.transactions.length,
      hasActiveSearchOrFilters()
    );

    const clearBtn = document.getElementById('clearAllBtn');
    if (clearBtn) {
      clearBtn.disabled = state.transactions.length === 0;
      clearBtn.style.opacity = state.transactions.length === 0 ? '0.45' : '1';
    }
  }

  function saveAndRender() {
    const saved = App.storage.saveTransactions(state.transactions);
    if (!saved) {
      App.ui.showToast('error', 'Storage Warning', 'Could not persist changes to LocalStorage.');
    }
    renderDashboard();
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    const id = document.getElementById('transactionId').value.trim();
    const payload = {
      type: document.getElementById('transactionType').value,
      title: document.getElementById('transactionTitle').value,
      amount: document.getElementById('transactionAmount').value,
      category: document.getElementById('transactionCategory').value,
      date: document.getElementById('transactionDate').value,
    };

    const validation = App.utils.validateTransaction(payload);
    if (!validation.valid) {
      App.ui.showFormErrors(validation.errors);
      App.ui.showToast('error', 'Check Form Fields', 'Please correct the highlighted fields.');
      return;
    }

    if (id) {
      const idx = state.transactions.findIndex((tx) => tx.id === id);
      if (idx !== -1) {
        state.transactions[idx] = { id, ...validation.sanitized };
        App.ui.closeTransactionModal();
        saveAndRender();
        App.ui.showToast('success', 'Transaction Updated', `"${validation.sanitized.title}" has been updated.`);
        return;
      }
    }

    const newTx = {
      id: App.utils.generateId(),
      ...validation.sanitized,
    };
    state.transactions.unshift(newTx);
    App.ui.closeTransactionModal();
    saveAndRender();
    App.ui.showToast(
      'success',
      newTx.type === 'income' ? 'Income Added' : 'Expense Added',
      `${newTx.title} (${App.utils.formatCurrency(newTx.amount)}) saved.`
    );
  }

  function requestDeleteTransaction(id) {
    const tx = state.transactions.find((item) => item.id === id);
    if (!tx) return;

    const escape = App.utils.escapeHTML;
    const isIncome = tx.type === 'income';
    const prefix = isIncome ? '+' : '-';

    state.pendingConfirmAction = () => {
      state.transactions = state.transactions.filter((item) => item.id !== id);
      saveAndRender();
      App.ui.showToast('success', 'Transaction Deleted', `"${tx.title}" was removed.`);
    };

    App.ui.openConfirmModal({
      title: 'Delete Transaction?',
      description: 'This transaction will be permanently removed from your local ledger.',
      confirmLabel: 'Delete',
      previewHTML: `
        <div>
          <strong>${escape(tx.title)}</strong>
          <div style="font-size:0.75rem;color:var(--text-muted);">${escape(tx.category)} · ${escape(App.utils.formatDate(tx.date))}</div>
        </div>
        <span class="${isIncome ? 'amount-income' : 'amount-expense'}" style="font-family:var(--font-mono);font-weight:700;">
          ${prefix}${App.utils.formatCurrency(tx.amount)}
        </span>
      `,
    });
  }

  function requestClearAll() {
    if (state.transactions.length === 0) {
      App.ui.showToast('info', 'Already Empty', 'There are no transactions to clear.');
      return;
    }

    const count = state.transactions.length;
    state.pendingConfirmAction = () => {
      state.transactions = [];
      resetAllFilters(false);
      saveAndRender();
      App.ui.showToast('success', 'All Data Cleared', `Removed ${count} transactions from LocalStorage.`);
    };

    App.ui.openConfirmModal({
      title: 'Clear All Transactions?',
      description: `This will permanently delete all ${count} saved transactions from your browser.`,
      confirmLabel: 'Clear All',
      previewHTML: null,
    });
  }

  function handleExportCSV() {
    const periodTransactions = getPeriodTransactions();
    const visibleTransactions = getFilteredAndSortedTransactions(periodTransactions);

    if (!visibleTransactions.length) {
      App.ui.showToast('error', 'Nothing to Export', 'No transactions match the current view.');
      return;
    }

    App.utils.exportTransactionsToCSV(visibleTransactions);
    App.ui.showToast(
      'success',
      'CSV Exported',
      `Downloaded ${visibleTransactions.length} ${visibleTransactions.length === 1 ? 'transaction' : 'transactions'}.`
    );
  }

  function handleLoadDemoData() {
    const existingIds = new Set(state.transactions.map((t) => t.id));
    const seeded = App.getSeedTransactions();
    let added = 0;

    seeded.forEach((item) => {
      if (!existingIds.has(item.id)) {
        state.transactions.push(item);
        added += 1;
      }
    });

    if (added === 0) {
      App.ui.showToast('info', 'Demo Data Present', 'Sample transactions are already loaded.');
      return;
    }

    resetAllFilters(false);
    saveAndRender();
    App.ui.showToast('success', 'Sample Data Loaded', `Added ${added} sample transactions.`);
  }

  function resetAllFilters(shouldRender = true) {
    state.filters = {
      year: 'all',
      month: 'all',
      search: '',
      type: 'all',
      category: 'all',
      sort: 'date-desc',
    };

    document.getElementById('yearFilter').value = 'all';
    document.getElementById('monthFilter').value = 'all';
    document.getElementById('searchInput').value = '';
    document.getElementById('categoryFilter').value = 'all';
    document.getElementById('sortFilter').value = 'date-desc';

    document.querySelectorAll('.type-filter-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.typeFilter === 'all');
    });

    if (shouldRender) renderDashboard();
  }

  function bindEvents() {
    // Theme toggle
    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      App.storage.saveTheme(state.theme);
      App.ui.applyTheme(state.theme);
    });

    // Global Period Filters
    document.getElementById('yearFilter').addEventListener('change', (e) => {
      state.filters.year = e.target.value;
      renderDashboard();
    });

    document.getElementById('monthFilter').addEventListener('change', (e) => {
      state.filters.month = e.target.value;
      renderDashboard();
    });

    // Search, Type Pills, Category, Sort
    document.getElementById('searchInput').addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      renderDashboard();
    });

    document.querySelectorAll('.type-filter-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.type = btn.dataset.typeFilter || 'all';
        document.querySelectorAll('.type-filter-pills .pill-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderDashboard();
      });
    });

    document.getElementById('categoryFilter').addEventListener('change', (e) => {
      state.filters.category = e.target.value;
      renderDashboard();
    });

    document.getElementById('sortFilter').addEventListener('change', (e) => {
      state.filters.sort = e.target.value;
      renderDashboard();
    });

    // Header & Empty State Buttons
    document.getElementById('addTransactionBtn').addEventListener('click', () => App.ui.openTransactionModal(null));
    document.getElementById('emptyAddBtn').addEventListener('click', () => App.ui.openTransactionModal(null));
    document.getElementById('exportCsvBtn').addEventListener('click', handleExportCSV);
    document.getElementById('clearAllBtn').addEventListener('click', requestClearAll);
    document.getElementById('loadDemoDataBtn').addEventListener('click', handleLoadDemoData);
    document.getElementById('emptyDemoBtn').addEventListener('click', handleLoadDemoData);
    document.getElementById('emptyResetFiltersBtn').addEventListener('click', () => resetAllFilters(true));

    // Transaction List Delegated Edit/Delete
    document.getElementById('transactionList').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === 'edit') {
        const tx = state.transactions.find((item) => item.id === id);
        if (tx) App.ui.openTransactionModal(tx);
      } else if (action === 'delete') {
        requestDeleteTransaction(id);
      }
    });

    // Modal Controls
    document.querySelectorAll('.type-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        App.ui.setModalType(btn.dataset.type, true);
      });
    });

    document.getElementById('transactionForm').addEventListener('submit', handleFormSubmit);
    document.getElementById('closeModalBtn').addEventListener('click', () => App.ui.closeTransactionModal());
    document.getElementById('cancelModalBtn').addEventListener('click', () => App.ui.closeTransactionModal());

    document.getElementById('transactionModal').addEventListener('click', (e) => {
      if (e.target.id === 'transactionModal') {
        App.ui.closeTransactionModal();
      }
    });

    // Confirm Modal Controls
    document.getElementById('confirmCancelBtn').addEventListener('click', () => {
      state.pendingConfirmAction = null;
      App.ui.closeConfirmModal();
    });

    document.getElementById('confirmProceedBtn').addEventListener('click', () => {
      const action = state.pendingConfirmAction;
      state.pendingConfirmAction = null;
      App.ui.closeConfirmModal();
      if (typeof action === 'function') action();
    });

    document.getElementById('confirmModal').addEventListener('click', (e) => {
      if (e.target.id === 'confirmModal') {
        state.pendingConfirmAction = null;
        App.ui.closeConfirmModal();
      }
    });

    // Escape key closes open modals
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const txModal = document.getElementById('transactionModal');
      const confirmModal = document.getElementById('confirmModal');
      if (confirmModal && !confirmModal.classList.contains('hidden')) {
        state.pendingConfirmAction = null;
        App.ui.closeConfirmModal();
      } else if (txModal && !txModal.classList.contains('hidden')) {
        App.ui.closeTransactionModal();
      }
    });
  }

  function init() {
    state.theme = App.storage.loadTheme();
    state.transactions = App.storage.loadTransactions();

    App.ui.populateCategorySelects();
    App.charts.init();
    App.ui.applyTheme(state.theme);
    bindEvents();
    renderDashboard();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
