# FlowLedger — Premium Expense Tracker Dashboard

A modern, responsive, local-first personal finance & expense tracker dashboard built with semantic **HTML5**, **CSS3**, and **Vanilla JavaScript** — zero external dependencies, instant **LocalStorage** persistence, and custom high-DPI interactive charts.

## Features

- **Dashboard Overview**: Live animated KPI summary cards for Total Balance, Total Income, Total Expenses, and Monthly Savings with savings rate indicator.
- **Interactive Visual Analytics**:
  - **Monthly Expense Overview** bar & trendline chart with interactive hover tooltips and peak spend badge.
  - **Income vs Expense** grouped comparison chart with net cashflow breakdown on hover.
  - **Category Breakdown** distribution bars across spending categories.
- **Full Transaction Management**:
  - Add, edit, and delete income/expense transactions with strict input validation.
  - Confirmation modal before deleting transactions or clearing data.
  - Real-time search, type filter (`All` / `Income` / `Expense`), category filter, year/month period filters, and sorting.
- **10 Built-in Categories**: Food, Shopping, Transport, Education, Entertainment, Healthcare, Bills, Salary, Freelancing, and Other — each with a bespoke icon and color token.
- **LocalStorage Persistence & Export**: Automatic saving across page refreshes, one-click **CSV Export**, empty-state SVG illustrations, toast notifications, and **Light / Dark mode** toggle.

## Project Structure

```text
├── index.html          # Semantic dashboard markup & modals
├── css/
│   └── styles.css      # Design tokens, dark/light themes, animated background, responsive grid
├── js/
│   ├── constants.js    # Categories, icons, and sample dataset
│   ├── utils.js        # Currency/date formatting, validation, CSV export
│   ├── storage.js      # LocalStorage persistence layer
│   ├── charts.js       # Custom high-DPI Canvas chart engine
│   ├── ui.js           # DOM rendering, animated counters, modals, toasts
│   └── app.js          # State management & event orchestration
└── README.md
```

## Deployment

### GitHub Pages / Vercel
This project uses pure static HTML, CSS, and JavaScript with zero build step required.
- **Vercel**: Import the GitHub repository in Vercel and deploy with default settings (`Framework Preset: Other`, `Output Directory: ./`).
- **Local Preview**: Open `index.html` directly in any modern browser or run `npx serve .`.

---

Designed & Developed by **Mohd Tanveer**
