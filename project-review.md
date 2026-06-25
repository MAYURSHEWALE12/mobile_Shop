# Project Review: Mobile Billing SaaS

Full-stack, multi-tenant SaaS platform for Indian mobile phone retail stores — POS billing, IMEI-tracked inventory, customers, vendors, purchase orders, expenses, reports, subscriptions, and super admin management.

**Tech Stack:** React 19 + Vite 8 + Tailwind CSS v4 | Node.js + Express + Mongoose 8 (MongoDB) | JWT auth

---

## 1. Testing & Reliability — CRITICAL GAP

| Finding | Detail |
|---|---|
| **Zero test infrastructure** | No test files, no test frameworks (no Jest, Vitest, Mocha, etc.), no test scripts in any package.json, no CI/CD config |
| **No error boundaries** | React app has no error boundary — a single render crash blows up the whole UI |
| **~20+ silent catch blocks** | Frontend uses `.catch(() => {})` everywhere — all API errors silently swallowed |
| **Race conditions in data fetching** | `useEffect` blocks have no AbortController — rapid navigation/period changes cause stale data overwrites |
| **No cleanup in effects** | No component unmount cleanup — can call `setState` on unmounted component |

---

## 2. Security

| Severity | Issue | Location |
|---|---|---|
| **High** | `User.password` has no `select: false` — any errant query leaks password hashes | `backend/src/models/User.js:7` |
| **High** | All `$regex` search inputs have no sanitization — ReDoS and NoSQL injection risk | `customerController.js:62-63`, `inventoryController.js:135-137` |
| **High** | Bank account numbers stored in plaintext, returned in profile API | `backend/src/models/Client.js:12-13`, `storeController.js:9` |
| **Medium** | Refresh token secret is derivable from access secret (`JWT_SECRET + '_refresh'`) | `authController.js:15` |
| **Medium** | JWT decoded client-side with no signature verification (`atob`) | `frontend/src/context/AuthContext.jsx:13` |
| **Medium** | Tokens stored in `localStorage` (XSS-vulnerable) | `AuthContext.jsx:21-22` |
| **Medium** | No token revocation — logout just logs it | `authController.js:50-56` |
| **Low** | 7-day access token expiry (should be 15-60 min) | `backend/src/config/index.js:8` |
| **Low** | CORS defaults to `*` if `FRONTEND_URL` env var not set | `backend/server.js:27` |
| **Low** | `Math.random()` for invoice/PO numbers (not crypto-safe) | `backend/src/utils/generators.js:15-22` |

---

## 3. Backend Code Quality & Architecture

### Good
- Clean model definitions, good schema design
- Well-organized file structure (models / controllers / routes / middleware / utils)
- Multi-tenant isolation via `clientId` is consistently applied
- Audit logging on every mutation is thorough

### Issues

| Issue | Details |
|---|---|
| **40+ identical try/catch blocks** | Every single controller handler repeats `try { ... } catch { res.status(500).json({ message: error.message }) }` — use `express-async-errors` or a `catchAsync` wrapper |
| **Mass assignment everywhere** | `await Model.create({ ...req.body, clientId })` — attackers can set `totalPurchases`, `role`, `outstandingBalance`, etc. via request body |
| **No service layer** | Controllers are 90+ line monoliths mixing HTTP concerns with business logic and DB queries |
| **No transactions** | Multi-step writes (sale + inventory + payment + audit) are not atomic |
| **N+1 query problem** | Customer list does 50+1 queries to fetch invoice numbers for each customer |
| **Duplicate routes** | `/` and `/list`, `POST /` and `POST /add` — ~10 duplicate endpoint pairs |
| **Inconsistent response shapes** | Some endpoints return `{ items, total, page }`, others return bare arrays, some use `{ success: true, data }` |
| **`express-validator` installed but never used** | Zero validation on any route |
| **Indexes dropped on every server start** | `server.js:123-139` drops unique indexes on startup (migration in wrong place) |
| **Dynamic `import()` inside request handler** | `dashboardController.js` does `await import('../models/Product.js')` on every request |
| **Date-filter pattern duplicated 6x** | Same `startDate`/`endDate` filter construction repeated across controllers |
| **Pagination code duplicated** | Pagination math repeated in inventory, billing, customer controllers |
| **`pdf.js` Promise anti-pattern** | `new Promise(async (resolve, reject) => { ... })` — async executor is an anti-pattern |
| **`numberToWords` defined inside request handler** | Re-created on every PDF generation |
| **Naming inconsistencies** | Mix of `add*`/`create*`, `update*`/`edit*`; role enum uses underscores stripped in middleware |
| **Inline route logic** | `brand.js` and `audit.js` have logic directly in route files (no controllers) |

---

## 4. Frontend Code Quality & UX

### Good
- Strong visual design with consistent UI language
- Good use of Lucide icons and Tailwind for layout
- Good UX details (skeleton loading in Reports, period spinner in Reports)
- Dark mode support via ThemeContext

### Code Quality Issues

| Issue | Details |
|---|---|
| **CustomSelect copy-pasted 3x** | `Inventory.jsx`, `Billing.jsx`, `PurchaseOrder.jsx` — identical 40-line component duplicated |
| **KpiCard & StatusBadge duplicated** | Different implementations in `Dashboard.jsx` and `Admin.jsx` with different props |
| **~8 non-functional buttons** | "Add Custom Item", "Filter Logs", "Export CSV", WhatsApp/Email buttons, "Bulk Import CSV", "Invite Team Member", "Save Preferences" — all have empty `onClick` |
| **Scanner.jsx ships mock data** | `scanHistory` is hardcoded, `handleSimulateScan` simulates fake camera — production code with debugging artifacts |
| **PDF URL malformed** | `handleDownloadPDF(successInvoice._id + '?template=thermal')` — query param appended to ID, not as actual query string |
| **PurchaseOrder.jsx unused state** | `step` state declared but never updated, stepper always shows Step 1 |
| **~20+ silent catch blocks** | `.catch(() => {})` in every page component |
| **Dead code / unused imports** | In Scanner.jsx, Billing.jsx, Audit.jsx, Customers.jsx |
| **`initials()` logic duplicated 3x** | In Layout.jsx, Sidebar.jsx, Customers.jsx |
| **`fmt()` currency formatting duplicated** | In Reports.jsx, Finance.jsx |

### Performance Issues

| Issue | Details |
|---|---|
| **No `React.lazy()`** | All 12 pages eagerly imported in `App.jsx` — entire app bundle loads before user sees anything |
| **Recharts ~300KB** for a single area chart on Dashboard |
| **No useMemo/useCallback** | Filtered/computed arrays derived on every render, fetch functions recreated every render |
| **Race conditions** | No AbortController on data-fetching useEffects |
| **No component memoization** | Form spreads cause full re-render on every keystroke |

### Accessibility — 25+ violations

| Issue | Examples |
|---|---|
| No `aria-label` on icon-only buttons | Layout search/bell, Inventory actions, Audit eye icon |
| No `role="dialog"` or focus trap on modals | Customer invoice preview, Admin wizard |
| No keyboard navigation on CustomSelect | Arrow keys, Escape, Enter all unhandled |
| No `role="switch"` on toggle | Settings notification toggle |
| Search bar hidden on mobile | `hidden sm:block` |
| No label associations on inputs | Placeholder-only labeling in Inventory, several other pages |
| Color-only indicators | Some rely on color alone (mitigated by text labels in most cases) |

### CSS & Theming Issues

| Issue | Details |
|---|---|
| **CSS `@theme` variables defined but never used** | Colors hardcoded inline everywhere instead of `bg-brand-primary`, `text-brand-dark`, etc. |
| **~50% Tailwind / ~50% inline styles** | Severe consistency problem — `style={{ border: '1px solid #E8E5FF', borderRadius: 12 }}` repeated in 50+ places instead of using `brand-card` class |
| **Changing brand color requires editing every file** | `#4338CA` hardcoded directly in every component |

---

## 5. Summary & Priority Actions

| Priority | Area | Action |
|---|---|---|
| **P0** | Testing | Install Vitest + RTL + Supertest; write at least integration tests for critical billing flow |
| **P0** | Security | Add `select: false` to password field, sanitize all `$regex` inputs |
| **P0** | Security | Remove bank plaintext storage or add encryption |
| **P1** | Architecture | Extract try/catch boilerplate (express-async-errors), add service layer |
| **P1** | Architecture | Add MongoDB transactions for multi-step writes (sale, purchase) |
| **P1** | Quality | Extract duplicated components (CustomSelect, KpiCard, StatusBadge) |
| **P1** | Quality | Remove duplicate API routes, standardize response format |
| **P1** | Performance | Add `React.lazy()` for route-based code splitting |
| **P2** | Security | Implement refresh token rotation, shorter access token expiry |
| **P2** | Quality | Fix mass assignment (whitelist fields, don't spread `req.body`) |
| **P2** | UX | Fix non-functional buttons — implement or hide them |
| **P2** | Quality | Add express-validator validation to all routes |
| **P2** | UX | Add AbortController to all data-fetching effects |
| **P3** | Accessibility | Add ARIA labels, roles, keyboard navigation across all components |
| **P3** | Quality | Remove index-dropping from server startup |
| **P3** | Quality | Use CSS variables (defined but unused) instead of inline colors |

---

*Review generated on 2026-06-10*
