# CST3144 After-School Classes - Frontend

Vue 3 + Vite Single-Page Application (SPA) for the **CST3144 After-School Classes & Activities** coursework.

## Live Deployment Links

- **Live Frontend (GitHub Pages):** https://Major-101.github.io/cst3144-after-school-frontend/
- **Live Backend API (Render — Lessons Endpoint):** https://m01086577-after-school.onrender.com/lessons

---

## Features

- **Lesson Catalog Grid (`LessonCard.vue`)**: Displays all available classes from MongoDB Atlas with lesson icons, `topic`, `location`, `price`, and live `space` tracking.
- **Live "Search as You Type"**: Debounced (`250ms`) search bar connected to `GET /search?q=...` that searches across subject, location, price, and spaces while preserving active cart reservations.
- **Non-Mutating Sorting Controls**: Sort by **Subject**, **Location**, **Price**, or **Spaces** in **Ascending** or **Descending** order via a computed `sortedLessons` property.
- **Toggleable Shopping Cart (`CartView.vue`)**: Switch between the Lesson Catalog and Shopping Cart views; remove individual spaces with immediate catalog stock restoration.
- **Validated Checkout & Persistence**: Validates Customer Name (letters and spaces only) and Phone (numbers only), submits orders via `POST /orders`, persists updated lesson spaces via `PUT /lessons/:id`, and displays an order confirmation banner.
- **Accessible & Responsive UI**: Includes loading skeletons, retry banners, `aria-live` announcements, `role="alert"` validation/API messages, `:focus-visible` keyboard outlines, and mobile breakpoints.

---

## Native `fetch` API Architecture

This frontend uses **strictly native browser `fetch`** (zero Axios or third-party HTTP libraries), centralized in two modules:

1. **`src/config/api.js`**:
   ```js
   export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
   ```
   - During local development (`npm run dev`), Vite loads `.env` (`http://localhost:3000`).
   - During production builds (`npm run build`), Vite loads `.env.production` (`https://m01086577-after-school.onrender.com`).

2. **`src/services/apiService.js`**:
   - `fetchLessons()` → `GET ${API_BASE_URL}/lessons`
   - `searchLessons(query)` → `GET ${API_BASE_URL}/search?q=${encodeURIComponent(query)}`
   - `createOrder(orderData)` → `POST ${API_BASE_URL}/orders`
   - `updateLessonSpaces(lessonId, space)` → `PUT ${API_BASE_URL}/lessons/${lessonId}`
   - `getLessonImageUrl(imageFilename)` → `${API_BASE_URL}/images/${imageFilename}`

---

## Project Structure

```text
frontend/
├── public/                     # Static public assets (if any)
├── src/
│   ├── components/
│   │   ├── CartView.vue        # Shopping cart items, summary, and validated checkout form
│   │   └── LessonCard.vue      # Individual lesson card with image fallback and Add to Cart
│   ├── config/
│   │   └── api.js              # Centralized API_BASE_URL resolution
│   ├── services/
│   │   └── apiService.js       # Native fetch wrappers for REST endpoints
│   ├── utils/
│   │   └── imageFallback.js    # Shared inline SVG fallback on image load errors
│   ├── App.vue                 # Root app state, header, search, sort, and view toggling
│   └── main.js                 # Vue 3 mount entrypoint
├── .env                        # Local API URL (ignored by git)
├── .env.example                # Environment template
├── .env.production             # Production Render API URL for GitHub Pages builds
├── index.html
├── package.json
└── vite.config.js              # Configured with base: './' for GitHub Pages
```

---

## Local Development Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- Running local or remote backend API (see `../backend`)

### Steps
```bash
# 1. Navigate into the frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Create your local .env from .env.example (defaults to http://localhost:3000)
cp .env.example .env

# 4. Start the Vite development server
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## GitHub Pages Deployment Instructions

`vite.config.js` sets `base: './'` so all compiled JS/CSS bundle paths in `dist/index.html` resolve cleanly from the GitHub Pages subpath (`/cst3144-after-school-frontend/`).

### 1. Build the Production Bundle
When you run `npm run build`, Vite automatically uses `.env.production` (`VITE_API_BASE_URL=https://m01086577-after-school.onrender.com`):
```bash
cd frontend
npm run build
```
Preview the production build locally if desired:
```bash
npm run preview
```

### 2. Deploy `dist/` to GitHub Pages
Option A — **Using `gh-pages` (`npx`)**:
```bash
npx gh-pages -d dist
```

Option B — **Manual `gh-pages` branch or GitHub Actions**:
- Ensure GitHub repository **Settings → Pages** is configured to serve from the `gh-pages` branch (root `/`) or a GitHub Actions workflow deploying the `dist/` artifact.
- Once published, verify the live application at:
  - Frontend: https://Major-101.github.io/cst3144-after-school-frontend/
  - Backend API: https://m01086577-after-school.onrender.com/lessons
