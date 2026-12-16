/**
 * FlowLedger — UI Rendering, Animations, Modals, and Toasts
 */
(function (global) {
  'use strict';

  const App = (global.FlowLedger = global.FlowLedger || {});

  const counterStates = new WeakMap();

  function animateValue(el, targetValue) {
    if (!el) return;
    const target = Number(targetValue) || 0;
    const prev = counterStates.has(el) ? counterStates.get(el).current : 0;

    const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || Math.abs(target - prev) < 0.01) {
      counterStates.set(el, { current: target, rafId: null });
      el.textContent = App.utils.formatCurrency(target);
      return;
    }

    const existing = counterStates.get(el);
    if (existing && existing.rafId) {
      cancelAnimationFrame(existing.rafId);
    }

    const startTime = performance.now();
    const duration = 420;
    const state = { current: prev, rafId: null };
    counterStates.set(el, state);

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = prev + (target - prev) * eased;
      state.current = val;
      el.textContent = App.utils.formatCurrency(val);

      if (t < 1) {
        state.rafId = requestAnimationFrame(tick);
      } else {
        state.current = target;
        state.rafId = null;
        el.textContent = App.utils.formatCurrency(target);
      }
    };

    state.rafId = requestAnimationFrame(tick);
  }

  function getCategoryMeta(category) {
    return App.CATEGORIES[category] || App.CATEGORIES.Other;
  }

  App.ui = {
    populateCategorySelects() {
      const formSelect = document.getElementById('transactionCategory');
      const filterSelect = document.getElementById('categoryFilter');

      if (formSelect) {
        formSelect.innerHTML = App.CATEGORY_LIST.map(
          (cat) => `<option value="${App.utils.escapeHTML(cat)}">${App.utils.escapeHTML(cat)}</option>`
        ).join('');
      }

      if (filterSelect) {
        const options = App.CATEGORY_LIST.map(
          (cat) => `<option value="${App.utils.escapeHTML(cat)}">${App.utils.escapeHTML(cat)}</option>`
        ).join('');
        filterSelect.innerHTML = `<option value="all">All Categories</option>${options}`;
      }
    },

    populateYearFilter(transactions, currentYearSelection) {
      const yearSelect = document.getElementById('yearFilter');
      if (!yearSelect) return;

      const yearSet = new Set([new Date().getFullYear()]);
      transactions.forEach((tx) => {
        const parsed = App.utils.parseISODate(tx.date);
        if (parsed) yearSet.add(parsed.year);
      });

      const sortedYears = Array.from(yearSet).sort((a, b) => b - a);
      yearSelect.innerHTML =
        '<option value="all">All Years</option>' +
        sortedYears.map((y) => `<option value="${y}">${y}</option>`).join('');

      const targetVal = String(currentYearSelection);
      if (targetVal === 'all' || sortedYears.includes(Number(targetVal))) {
        yearSelect.value = targetVal;
      } else {
        yearSelect.value = 'all';
      }
    },

    applyTheme(theme) {
      const normalized = theme === 'light' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', normalized);
      const toggleBtn = document.getElementById('themeToggleBtn');
      if (toggleBtn) {
        toggleBtn.setAttribute(
          'aria-label',
          normalized === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
        );
      }
      if (App.charts) {
        App.charts.redrawForTheme();
      }
    },

    updateKPIs(metrics, periodLabel, savingsLabel) {
      const balanceEl = document.getElementById('totalBalanceValue');
      const incomeEl = document.getElementById('totalIncomeValue');
      const expenseEl = document.getElementById('totalExpenseValue');
      const savingsEl = document.getElementById('monthlySavingsValue');

      animateValue(balanceEl, metrics.balance);
      animateValue(incomeEl, metrics.totalIncome);
      animateValue(expenseEl, metrics.totalExpenses);
      animateValue(savingsEl, metrics.monthlySavings);

      const balanceStatus = document.getElementById('balanceStatusBadge');
      if (balanceStatus) {
        balanceStatus.textContent = metrics.balance >= 0 ? 'Positive' : 'Deficit';
        balanceStatus.className = 'kpi-pill ' + (metrics.balance >= 0 ? 'kpi-pill-income' : 'kpi-pill-expense');
      }

      const incomeCount = document.getElementById('incomeCountBadge');
      if (incomeCount) {
        incomeCount.textContent = `${metrics.incomeCount} ${metrics.incomeCount === 1 ? 'entry' : 'entries'}`;
      }

      const expenseCount = document.getElementById('expenseCountBadge');
      if (expenseCount) {
        expenseCount.textContent = `${metrics.expenseCount} ${metrics.expenseCount === 1 ? 'entry' : 'entries'}`;
      }

      const savingsBadge = document.getElementById('savingsRateBadge');
      if (savingsBadge) {
        const rate = metrics.savingsRate;
        savingsBadge.textContent = `${rate}% saved`;
        savingsBadge.className = 'kpi-pill ' + (rate >= 0 ? 'kpi-pill-cyan' : 'kpi-pill-expense');
      }

      const savingsSubtext = document.getElementById('savingsSubtext');
      if (savingsSubtext) {
        savingsSubtext.textContent = savingsLabel;
      }

      const contextText = document.getElementById('periodContextText');
      if (contextText) {
        contextText.textContent = periodLabel;
      }

      const expSub = document.getElementById('expenseChartSubtitle');
      const cmpSub = document.getElementById('comparisonChartSubtitle');
      const catSub = document.getElementById('categoryBreakdownSubtitle');
      if (expSub) expSub.textContent = periodLabel;
      if (cmpSub) cmpSub.textContent = periodLabel;
      if (catSub) catSub.textContent = periodLabel;
    },

    renderRecentTransactions(transactions) {
      const container = document.getElementById('recentTransactionsList');
      if (!container) return;

      const recent = transactions.slice(0, 5);
      if (!recent.length) {
        container.innerHTML = '<div class="sidebar-empty">No recent transactions in this period.</div>';
        return;
      }

      const escape = App.utils.escapeHTML;
      container.innerHTML = recent
        .map((tx) => {
          const meta = getCategoryMeta(tx.category);
          const isIncome = tx.type === 'income';
          const prefix = isIncome ? '+' : '-';
          return `
            <div class="recent-item">
              <div class="recent-left">
                <div class="cat-avatar" style="background:${meta.bg};color:${meta.color};" aria-hidden="true">
                  ${meta.icon}
                </div>
                <div class="recent-info">
                  <div class="recent-title" title="${escape(tx.title)}">${escape(tx.title)}</div>
                  <div class="recent-date">${escape(tx.category)} · ${escape(App.utils.formatDate(tx.date))}</div>
                </div>
              </div>
              <div class="recent-amount ${isIncome ? 'amount-income' : 'amount-expense'}">
                ${prefix}${App.utils.formatCurrency(tx.amount)}
              </div>
            </div>
          `;
        })
        .join('');
    },

    renderCategoryBreakdown(transactions) {
      const container = document.getElementById('categoryBreakdownList');
      if (!container) return;

      const expenses = transactions.filter((tx) => tx.type === 'expense');
      const totalExpense = expenses.reduce((sum, tx) => sum + tx.amount, 0);

      if (!expenses.length || totalExpense <= 0) {
        container.innerHTML = '<div class="sidebar-empty">No expense breakdown available yet.</div>';
        return;
      }

      const totalsByCat = {};
      expenses.forEach((tx) => {
        totalsByCat[tx.category] = (totalsByCat[tx.category] || 0) + tx.amount;
      });

      const ranked = Object.entries(totalsByCat)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6);

      const escape = App.utils.escapeHTML;
      container.innerHTML = ranked
        .map(([category, amount]) => {
          const meta = getCategoryMeta(category);
          const pct = Math.round((amount / totalExpense) * 100);
          return `
            <div class="breakdown-row">
              <div class="breakdown-top">
                <span class="breakdown-label">
                  <span class="breakdown-dot" style="background:${meta.color};" aria-hidden="true"></span>
                  ${escape(category)}
                </span>
                <span class="breakdown-stats">${App.utils.formatCurrency(amount)} · ${pct}%</span>
              </div>
              <div class="breakdown-track" aria-hidden="true">
                <div class="breakdown-fill" style="width:${Math.max(4, pct)}%;background:${meta.color};"></div>
              </div>
            </div>
          `;
        })
        .join('');
    },

    renderTransactionHistory(filteredTransactions, totalCount, hasActiveFilters) {
      const listEl = document.getElementById('transactionList');
      const emptyEl = document.getElementById('historyEmptyState');
      const countBadge = document.getElementById('filteredCountBadge');

      if (countBadge) {
        countBadge.textContent = String(filteredTransactions.length);
      }

      if (!listEl || !emptyEl) return;

      if (!filteredTransactions.length) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
        emptyEl.classList.remove('hidden');

        const titleEl = document.getElementById('emptyStateTitle');
        const descEl = document.getElementById('emptyStateDesc');
        const addBtn = document.getElementById('emptyAddBtn');
        const demoBtn = document.getElementById('emptyDemoBtn');
        const resetBtn = document.getElementById('emptyResetFiltersBtn');

        if (totalCount === 0) {
          if (titleEl) titleEl.textContent = 'No transactions yet';
          if (descEl) descEl.textContent = 'Add your first income or expense transaction to unlock live insights and visual charts.';
          if (addBtn) addBtn.classList.remove('hidden');
          if (demoBtn) demoBtn.classList.remove('hidden');
          if (resetBtn) resetBtn.classList.add('hidden');
        } else {
          if (titleEl) titleEl.textContent = 'No matching transactions';
          if (descEl) descEl.textContent = hasActiveFilters
            ? 'Try adjusting your search query, category, or date period filters.'
            : 'No transactions recorded for this period.';
          if (addBtn) addBtn.classList.remove('hidden');
          if (demoBtn) demoBtn.classList.add('hidden');
          if (resetBtn) resetBtn.classList.toggle('hidden', !hasActiveFilters);
        }
        return;
      }

      emptyEl.classList.add('hidden');
      listEl.classList.remove('hidden');

      const escape = App.utils.escapeHTML;
      listEl.innerHTML = filteredTransactions
        .map((tx, idx) => {
          const meta = getCategoryMeta(tx.category);
          const isIncome = tx.type === 'income';
          const prefix = isIncome ? '+' : '-';
          const delay = Math.min(idx * 22, 220);

          const typeIcon = isIncome
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="7" x2="17" y2="17"/><polyline points="17 7 17 17 7 17"/></svg>';

          return `
            <div class="tx-row" role="listitem" data-id="${escape(tx.id)}" style="animation-delay:${delay}ms;">
              <div class="tx-main">
                <div class="cat-avatar" style="background:${meta.bg};color:${meta.color};" aria-hidden="true">
                  ${meta.icon}
                </div>
                <div class="tx-details">
                  <div class="tx-title" title="${escape(tx.title)}">${escape(tx.title)}</div>
                  <div class="tx-sub">
                    <span class="tx-category-tag">${escape(tx.category)}</span>
                    <span aria-hidden="true">·</span>
                    <time datetime="${escape(tx.date)}">${escape(App.utils.formatDate(tx.date))}</time>
                  </div>
                </div>
              </div>

              <span class="tx-type-badge ${isIncome ? 'income' : 'expense'}">
                ${typeIcon}
                ${isIncome ? 'Income' : 'Expense'}
              </span>

              <div class="tx-amount ${isIncome ? 'amount-income' : 'amount-expense'}">
                ${prefix}${App.utils.formatCurrency(tx.amount)}
              </div>

              <div class="tx-actions">
                <button
                  type="button"
                  class="action-btn edit"
                  data-action="edit"
                  data-id="${escape(tx.id)}"
                  aria-label="Edit ${escape(tx.title)}"
                  title="Edit transaction"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button
                  type="button"
                  class="action-btn delete"
                  data-action="delete"
                  data-id="${escape(tx.id)}"
                  aria-label="Delete ${escape(tx.title)}"
                  title="Delete transaction"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                    <path d="M10 11v6"/>
                    <path d="M14 11v6"/>
                  </svg>
                </button>
              </div>
            </div>
          `;
        })
        .join('');
    },

    openTransactionModal(txToEdit) {
      const modal = document.getElementById('transactionModal');
      const titleHeading = document.getElementById('modalTitle');
      const subtitleEl = document.getElementById('modalSubtitle');
      const saveBtn = document.getElementById('saveTransactionBtn');

      const idInput = document.getElementById('transactionId');
      const titleInput = document.getElementById('transactionTitle');
      const amountInput = document.getElementById('transactionAmount');
      const dateInput = document.getElementById('transactionDate');
      const catInput = document.getElementById('transactionCategory');

      this.clearFormErrors();

      if (txToEdit) {
        titleHeading.textContent = 'Edit Transaction';
        subtitleEl.textContent = 'Update transaction details below';
        saveBtn.textContent = 'Update Transaction';

        idInput.value = txToEdit.id;
        titleInput.value = txToEdit.title;
        amountInput.value = Number(txToEdit.amount).toFixed(2);
        dateInput.value = txToEdit.date;
        catInput.value = txToEdit.category;
        this.setModalType(txToEdit.type, false);
      } else {
        titleHeading.textContent = 'Add Transaction';
        subtitleEl.textContent = 'Record a new income or expense entry';
        saveBtn.textContent = 'Save Transaction';

        idInput.value = '';
        titleInput.value = '';
        amountInput.value = '';
        dateInput.value = App.utils.getTodayISO();
        catInput.value = 'Food';
        this.setModalType('expense', false);
      }

      modal.classList.remove('hidden');
      setTimeout(() => titleInput.focus(), 40);
    },

    closeTransactionModal() {
      const modal = document.getElementById('transactionModal');
      modal.classList.add('hidden');
      this.clearFormErrors();
    },

    setModalType(type, autoSwitchCategory) {
      const normalized = type === 'income' ? 'income' : 'expense';
      const hiddenType = document.getElementById('transactionType');
      if (hiddenType) hiddenType.value = normalized;

      document.querySelectorAll('.type-option').forEach((btn) => {
        const active = btn.dataset.type === normalized;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (autoSwitchCategory) {
        const catSelect = document.getElementById('transactionCategory');
        if (catSelect) {
          const current = catSelect.value;
          if (normalized === 'income' && current !== 'Salary' && current !== 'Freelancing' && current !== 'Other') {
            catSelect.value = 'Salary';
          } else if (normalized === 'expense' && (current === 'Salary' || current === 'Freelancing')) {
            catSelect.value = 'Food';
          }
        }
      }
    },

    showFormErrors(errors) {
      this.clearFormErrors();
      const map = {
        title: ['transactionTitle', 'titleError'],
        amount: ['transactionAmount', 'amountError'],
        date: ['transactionDate', 'dateError'],
        category: ['transactionCategory', 'categoryError'],
      };

      Object.entries(errors).forEach(([field, message]) => {
        const pair = map[field];
        if (!pair) return;
        const inputEl = document.getElementById(pair[0]);
        const errEl = document.getElementById(pair[1]);
        if (inputEl) inputEl.classList.add('invalid');
        if (errEl) errEl.textContent = message;
      });
    },

    clearFormErrors() {
      ['transactionTitle', 'transactionAmount', 'transactionDate', 'transactionCategory'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('invalid');
      });
      ['titleError', 'amountError', 'dateError', 'categoryError'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
      });
    },

    openConfirmModal(options) {
      const modal = document.getElementById('confirmModal');
      const titleEl = document.getElementById('confirmTitle');
      const descEl = document.getElementById('confirmDesc');
      const previewEl = document.getElementById('confirmPreview');
      const proceedBtn = document.getElementById('confirmProceedBtn');

      titleEl.textContent = options.title || 'Are you sure?';
      descEl.textContent = options.description || 'This action cannot be undone.';
      proceedBtn.textContent = options.confirmLabel || 'Delete';

      if (options.previewHTML) {
        previewEl.innerHTML = options.previewHTML;
        previewEl.classList.remove('hidden');
      } else {
        previewEl.innerHTML = '';
        previewEl.classList.add('hidden');
      }

      modal.classList.remove('hidden');
      setTimeout(() => proceedBtn.focus(), 40);
    },

    closeConfirmModal() {
      const modal = document.getElementById('confirmModal');
      modal.classList.add('hidden');
    },

    showToast(type, title, message) {
      const container = document.getElementById('toastContainer');
      if (!container) return;

      const icons = {
        success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
        error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
      };

      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      toast.setAttribute('role', 'status');
      const escape = App.utils.escapeHTML;
      toast.innerHTML = `
        ${icons[type] || icons.info}
        <div class="toast-body">
          <div class="toast-title">${escape(title)}</div>
          ${message ? `<div class="toast-message">${escape(message)}</div>` : ''}
        </div>
        <button type="button" class="toast-close" aria-label="Dismiss notification">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      `;

      const removeToast = () => {
        if (toast.classList.contains('leaving')) return;
        toast.classList.add('leaving');
        setTimeout(() => toast.remove(), 210);
      };

      toast.querySelector('.toast-close').addEventListener('click', removeToast);
      container.appendChild(toast);

      setTimeout(removeToast, 3600);
    },
  };
})(window);
