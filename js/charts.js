/**
 * FlowLedger — Interactive High-DPI Canvas Charts (Zero Dependencies)
 */
(function (global) {
  'use strict';

  const App = (global.FlowLedger = global.FlowLedger || {});

  function drawRoundedTopRect(ctx, x, y, w, h, r) {
    if (h <= 0 || w <= 0) return;
    const radius = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  }

  function getThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      grid: styles.getPropertyValue('--chart-grid').trim() || 'rgba(148,163,184,0.1)',
      label: styles.getPropertyValue('--chart-label').trim() || '#94a3b8',
      textPrimary: styles.getPropertyValue('--text-primary').trim() || '#f8fafc',
      income: '#10b981',
      incomeTop: '#34d399',
      expense: '#f43f5e',
      expenseTop: '#fb7185',
      indigo: '#6366f1',
    };
  }

  function niceMaxValue(rawMax) {
    if (rawMax <= 0) return 100;
    const exp = Math.floor(Math.log10(rawMax));
    const base = Math.pow(10, exp);
    const frac = rawMax / base;
    let niceFrac = 1;
    if (frac <= 1.2) niceFrac = 1.2;
    else if (frac <= 1.5) niceFrac = 1.5;
    else if (frac <= 2) niceFrac = 2;
    else if (frac <= 3) niceFrac = 3;
    else if (frac <= 5) niceFrac = 5;
    else if (frac <= 8) niceFrac = 8;
    else niceFrac = 10;
    return niceFrac * base;
  }

  class InteractiveBarChart {
    constructor(canvasId, tooltipId, emptyId, mode) {
      this.canvas = document.getElementById(canvasId);
      this.tooltip = document.getElementById(tooltipId);
      this.emptyEl = document.getElementById(emptyId);
      this.mode = mode; // 'single-expense' | 'grouped-comparison'
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.data = [];
      this.hoveredIndex = -1;
      this.animProgress = 1;
      this.rafId = null;
      this.hitBoxes = [];

      if (this.canvas) {
        this.bindEvents();
      }
    }

    bindEvents() {
      this.canvas.addEventListener('mousemove', (e) => this.handlePointerMove(e));
      this.canvas.addEventListener('mouseleave', () => this.clearHover());

      if (typeof global.ResizeObserver === 'function') {
        const observer = new ResizeObserver(() => this.draw(this.animProgress));
        observer.observe(this.canvas.parentElement);
      } else {
        global.addEventListener('resize', () => this.draw(this.animProgress));
      }
    }

    setData(items) {
      this.data = Array.isArray(items) ? items : [];
      this.hoveredIndex = -1;
      this.hideTooltip();

      const hasData = this.data.some((d) =>
        this.mode === 'single-expense' ? d.expense > 0 : d.income > 0 || d.expense > 0
      );

      if (this.emptyEl) {
        this.emptyEl.classList.toggle('hidden', hasData);
      }
      if (this.canvas) {
        this.canvas.style.opacity = hasData ? '1' : '0';
      }

      if (!hasData) {
        this.clearCanvas();
        return;
      }

      this.animateIn();
    }

    animateIn() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        this.animProgress = 1;
        this.draw(1);
        return;
      }

      const start = performance.now();
      const duration = 520;

      const step = (now) => {
        const elapsed = now - start;
        const t = Math.min(1, elapsed / duration);
        // Ease-out cubic
        this.animProgress = 1 - Math.pow(1 - t, 3);
        this.draw(this.animProgress);
        if (t < 1) {
          this.rafId = requestAnimationFrame(step);
        } else {
          this.rafId = null;
        }
      };

      this.rafId = requestAnimationFrame(step);
    }

    clearCanvas() {
      if (!this.ctx || !this.canvas) return;
      const dpr = global.devicePixelRatio || 1;
      const rect = this.canvas.getBoundingClientRect();
      this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    draw(progress = 1) {
      if (!this.ctx || !this.canvas || !this.data.length) return;

      const hasData = this.data.some((d) =>
        this.mode === 'single-expense' ? d.expense > 0 : d.income > 0 || d.expense > 0
      );
      if (!hasData) return;

      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;

      const dpr = global.devicePixelRatio || 1;
      this.canvas.width = Math.floor(rect.width * dpr);
      this.canvas.height = Math.floor(rect.height * dpr);

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);

      const width = rect.width;
      const height = rect.height;
      const pad = { top: 18, right: 14, bottom: 34, left: 64 };
      const plotW = Math.max(40, width - pad.left - pad.right);
      const plotH = Math.max(40, height - pad.top - pad.bottom);

      const colors = getThemeColors();
      const rawMax = Math.max(
        ...this.data.map((d) =>
          this.mode === 'single-expense' ? d.expense : Math.max(d.income, d.expense)
        ),
        0
      );
      const maxVal = niceMaxValue(rawMax);
      const tickCount = 4;

      // Gridlines & Y-axis labels
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      for (let i = 0; i <= tickCount; i++) {
        const ratio = i / tickCount;
        const y = pad.top + plotH - ratio * plotH;
        const val = maxVal * ratio;

        ctx.strokeStyle = colors.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = colors.label;
        ctx.fillText(App.utils.formatCompactCurrency(val), pad.left - 8, y);
      }

      // Draw bars
      const count = this.data.length;
      const slotW = plotW / count;
      this.hitBoxes = [];

      const linePoints = [];

      this.data.forEach((item, idx) => {
        const slotX = pad.left + idx * slotW;
        const isHovered = idx === this.hoveredIndex;

        if (isHovered) {
          ctx.fillStyle = colors.grid;
          ctx.beginPath();
          ctx.roundRect
            ? ctx.roundRect(slotX + 2, pad.top, slotW - 4, plotH, 8)
            : ctx.rect(slotX + 2, pad.top, slotW - 4, plotH);
          ctx.fill();
        }

        if (this.mode === 'single-expense') {
          const barW = Math.min(34, Math.max(8, slotW * 0.54));
          const barX = slotX + (slotW - barW) / 2;
          const barH = (item.expense / maxVal) * plotH * progress;
          const barY = pad.top + plotH - barH;

          const grad = ctx.createLinearGradient(0, barY, 0, pad.top + plotH);
          grad.addColorStop(0, isHovered ? '#fb7185' : '#f43f5e');
          grad.addColorStop(1, isHovered ? '#8b5cf6' : 'rgba(99, 102, 241, 0.72)');

          ctx.fillStyle = grad;
          drawRoundedTopRect(ctx, barX, barY, barW, barH, 6);
          ctx.fill();

          linePoints.push({ x: slotX + slotW / 2, y: barY });
        } else {
          const groupW = Math.min(44, Math.max(12, slotW * 0.68));
          const gap = Math.max(3, groupW * 0.14);
          const singleW = (groupW - gap) / 2;
          const startX = slotX + (slotW - groupW) / 2;

          // Income bar
          const incH = (item.income / maxVal) * plotH * progress;
          const incY = pad.top + plotH - incH;
          const incGrad = ctx.createLinearGradient(0, incY, 0, pad.top + plotH);
          incGrad.addColorStop(0, isHovered ? '#6ee7b7' : colors.incomeTop);
          incGrad.addColorStop(1, colors.income);
          ctx.fillStyle = incGrad;
          drawRoundedTopRect(ctx, startX, incY, singleW, incH, 5);
          ctx.fill();

          // Expense bar
          const expH = (item.expense / maxVal) * plotH * progress;
          const expY = pad.top + plotH - expH;
          const expGrad = ctx.createLinearGradient(0, expY, 0, pad.top + plotH);
          expGrad.addColorStop(0, isHovered ? '#fda4af' : colors.expenseTop);
          expGrad.addColorStop(1, colors.expense);
          ctx.fillStyle = expGrad;
          drawRoundedTopRect(ctx, startX + singleW + gap, expY, singleW, expH, 5);
          ctx.fill();
        }

        // X-axis label
        ctx.fillStyle = isHovered ? colors.textPrimary : colors.label;
        ctx.font = isHovered
          ? '700 11px "Plus Jakarta Sans", sans-serif'
          : '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(item.label, slotX + slotW / 2, pad.top + plotH + 10);

        this.hitBoxes.push({
          idx,
          x: slotX,
          y: pad.top,
          w: slotW,
          h: plotH,
          centerX: slotX + slotW / 2,
          item,
        });
      });

      // Subtle smooth trend line on Monthly Expense Overview
      if (this.mode === 'single-expense' && linePoints.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.72)';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        linePoints.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();

        linePoints.forEach((pt, i) => {
          ctx.fillStyle = i === this.hoveredIndex ? '#ffffff' : '#06b6d4';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, i === this.hoveredIndex ? 4.5 : 2.6, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      ctx.restore();
    }

    handlePointerMove(event) {
      if (!this.hitBoxes.length) return;
      const rect = this.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      const hit = this.hitBoxes.find(
        (box) => x >= box.x && x <= box.x + box.w && y >= box.y - 10 && y <= box.y + box.h + 24
      );

      if (!hit) {
        this.clearHover();
        return;
      }

      if (this.hoveredIndex !== hit.idx) {
        this.hoveredIndex = hit.idx;
        this.draw(1);
      }

      this.showTooltip(hit, rect.width);
    }

    clearHover() {
      if (this.hoveredIndex !== -1) {
        this.hoveredIndex = -1;
        this.draw(1);
      }
      this.hideTooltip();
    }

    showTooltip(hit, stageWidth) {
      if (!this.tooltip) return;
      const item = hit.item;
      const escape = App.utils.escapeHTML;
      const fmt = App.utils.formatCurrency;

      if (this.mode === 'single-expense') {
        this.tooltip.innerHTML = `
          <div class="tooltip-title">${escape(item.fullLabel || item.label)}</div>
          <div class="tooltip-row">
            <span>Expenses</span>
            <strong>${fmt(item.expense)}</strong>
          </div>
          <div class="tooltip-row">
            <span>Transactions</span>
            <strong>${item.count || 0}</strong>
          </div>
        `;
      } else {
        const net = item.income - item.expense;
        const netPrefix = net >= 0 ? '+' : '-';
        this.tooltip.innerHTML = `
          <div class="tooltip-title">${escape(item.fullLabel || item.label)}</div>
          <div class="tooltip-row">
            <span>Income</span>
            <strong class="amount-income">${fmt(item.income)}</strong>
          </div>
          <div class="tooltip-row">
            <span>Expense</span>
            <strong class="amount-expense">${fmt(item.expense)}</strong>
          </div>
          <div class="tooltip-row">
            <span>Net</span>
            <strong>${netPrefix}${fmt(Math.abs(net))}</strong>
          </div>
        `;
      }

      const clampedX = Math.max(76, Math.min(stageWidth - 76, hit.centerX));
      this.tooltip.style.left = `${clampedX}px`;
      this.tooltip.style.top = '54px';
      this.tooltip.classList.add('visible');
      this.tooltip.setAttribute('aria-hidden', 'false');
    }

    hideTooltip() {
      if (!this.tooltip) return;
      this.tooltip.classList.remove('visible');
      this.tooltip.setAttribute('aria-hidden', 'true');
    }
  }

  App.charts = {
    expenseChart: null,
    comparisonChart: null,

    init() {
      this.expenseChart = new InteractiveBarChart(
        'monthlyExpenseChart',
        'expenseChartTooltip',
        'expenseChartEmpty',
        'single-expense'
      );
      this.comparisonChart = new InteractiveBarChart(
        'incomeExpenseChart',
        'comparisonChartTooltip',
        'comparisonChartEmpty',
        'grouped-comparison'
      );
    },

    update(transactions, period) {
      if (!this.expenseChart || !this.comparisonChart) return;

      const series = this.buildSeries(transactions, period);
      this.expenseChart.setData(series);
      this.comparisonChart.setData(series);

      // Peak badge for Monthly Expense Overview
      const peakEl = document.getElementById('expenseChartPeak');
      if (peakEl) {
        const maxExpense = series.reduce((max, s) => Math.max(max, s.expense), 0);
        peakEl.textContent = `Peak: ${App.utils.formatCurrency(maxExpense)}`;
      }
    },

    buildSeries(transactions, period) {
      // When a specific month is selected, group into weekly buckets (W1–W5)
      if (period.month !== 'all') {
        const mIdx = Number(period.month);
        const mName = App.MONTH_NAMES[mIdx] || '';
        const buckets = [
          { label: 'Days 1-7', fullLabel: `${mName} 1–7`, income: 0, expense: 0, count: 0 },
          { label: 'Days 8-14', fullLabel: `${mName} 8–14`, income: 0, expense: 0, count: 0 },
          { label: 'Days 15-21', fullLabel: `${mName} 15–21`, income: 0, expense: 0, count: 0 },
          { label: 'Days 22-31', fullLabel: `${mName} 22–31`, income: 0, expense: 0, count: 0 },
        ];

        transactions.forEach((tx) => {
          const parsed = App.utils.parseISODate(tx.date);
          if (!parsed) return;
          const bIdx = Math.min(3, Math.floor((parsed.day - 1) / 7));
          if (tx.type === 'income') {
            buckets[bIdx].income += tx.amount;
          } else {
            buckets[bIdx].expense += tx.amount;
            buckets[bIdx].count += 1;
          }
        });

        return buckets;
      }

      // Otherwise group across all 12 months
      const months = App.MONTH_SHORT.map((short, idx) => ({
        label: short,
        fullLabel: period.year !== 'all' ? `${App.MONTH_NAMES[idx]} ${period.year}` : App.MONTH_NAMES[idx],
        income: 0,
        expense: 0,
        count: 0,
      }));

      transactions.forEach((tx) => {
        const parsed = App.utils.parseISODate(tx.date);
        if (!parsed) return;
        const bucket = months[parsed.month];
        if (!bucket) return;
        if (tx.type === 'income') {
          bucket.income += tx.amount;
        } else {
          bucket.expense += tx.amount;
          bucket.count += 1;
        }
      });

      return months;
    },

    redrawForTheme() {
      if (this.expenseChart) this.expenseChart.draw(1);
      if (this.comparisonChart) this.comparisonChart.draw(1);
    },
  };
})(window);
