# DriveNPark – Smart Parking Marketplace

DriveNPark is a full-stack, peer-to-peer parking marketplace that connects drivers searching for real-time parking with property owners who want to monetize unused spaces, governed by administrative oversight.

---

## 👥 Core Marketplace Roles

1. **FINDER (Driver)**
   - Search and discover verified parking spaces near destination
   - Compare hourly and daily rates
   - Reserve spots instantly or in advance
   - Manage booking history and receipts

2. **PROVIDER (Host / Space Owner)**
   - List residential driveways, commercial garages, and private lots
   - Configure availability calendars and dynamic hourly/daily pricing
   - Manage incoming reservations and monitor earnings

3. **ADMIN (Platform Administrator)**
   - Audit and approve parking space listings
   - Manage marketplace users and enforce platform guidelines
   - Resolve booking and payment disputes
   - Monitor platform revenue and transaction metrics

---

## 🛠️ Technology Stack

### Frontend (`/client`)
- **Framework**: React.js 18 (bootstrapped with Vite)
- **Language**: JavaScript (ES Modules)
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **HTTP Client**: Axios

### Backend (`/server`)
- **Runtime**: Node.js (v20+)
- **Framework**: Express.js
- **Architecture**: MVC (Model-View-Controller)
- **Language**: JavaScript (ES Modules, `"type": "module"`)
- **Database**: MongoDB Atlas via Mongoose ODM
- **CORS & Parser**: `cors`, `express.json`

### Authentication Architecture *(Upcoming Phase)*
- Custom manual JWT implementation (Access + Refresh tokens)
- Password hashing with `bcryptjs`
- Custom auth & role authorization middlewares
- Strict prohibition of self-registration as ADMIN

---

## 📂 Project Structure

```text
DriveNPark/
├── client/                     # Frontend React + Vite application
│   ├── public/
│   ├── src/
│   │   ├── assets/             # Static assets (images, icons)
│   │   ├── components/         # Reusable UI components (Navbar, Footer, etc.)
│   │   ├── context/            # React context providers (AuthContext, etc.)
│   │   ├── hooks/              # Custom React hooks
│   │   ├── layouts/            # Page layouts (MainLayout)
│   │   ├── pages/              # Route views (LandingPage, NotFoundPage)
│   │   ├── routes/             # Client routing definitions (AppRoutes)
│   │   ├── services/           # Axios API instance & HTTP services
│   │   ├── App.jsx             # Root React component
│   │   ├── index.css           # Tailwind CSS directives
│   │   └── main.jsx            # React DOM entry point
│   ├── .env.example            # Client environment template
│   ├── index.html              # Vite HTML entry point
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── server/                     # Backend Node.js + Express API
│   ├── src/
│   │   ├── config/             # DB & service configurations (db.js)
│   │   ├── controllers/        # Request handlers (health.controller.js)
│   │   ├── middleware/         # Custom middlewares (errorHandler, notFound)
│   │   ├── models/             # Mongoose schemas & data models
│   │   ├── routes/             # Express API routes (health.routes.js)
│   │   ├── services/           # Business logic layer
│   │   ├── utils/              # Helper utilities
│   │   ├── validators/         # Request validation schemas
│   │   ├── app.js              # Express app setup, CORS, and middleware
│   │   └── server.js           # Server entry point & DB bootstrap
│   ├── tests/                  # Integration & unit test files
│   ├── .env.example            # Backend environment template
│   └── package.json
│
├── .gitignore                  # Root Git ignore rules
└── README.md                   # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher
- **MongoDB Atlas Account**: [Create free MongoDB Atlas Cluster](https://www.mongodb.com/cloud/atlas)

---

### 1. Backend Setup (`server`)

1. Open a terminal and navigate to the backend directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Open `.env` and set your MongoDB Atlas connection URI:
     ```env
     PORT=5000
     NODE_ENV=development
     MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.yourdomain.mongodb.net/drivenpark?retryWrites=true&w=majority
     CLIENT_URL=http://localhost:5173
     JWT_SECRET=your_jwt_secret_key_here
     JWT_ACCESS_EXPIRES_IN=15m
     JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_here
     JWT_REFRESH_EXPIRES_IN=7d
     ```

4. Start the backend development server:
   ```bash
   npm run dev
   ```
   *The server starts on `http://localhost:5000` with nodemon auto-reload.*

---

### 2. Frontend Setup (`client`)

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd client
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Ensure the API URL matches your backend:
     ```env
     VITE_API_BASE_URL=http://localhost:5000/api
     ```

4. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The client starts on `http://localhost:5173`.*

---

## 🌐 MongoDB Atlas Setup Guide

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com).
2. Create a free **M0 Sandbox** cluster (or use an existing cluster).
3. Under **Security > Database Access**:
   - Create a database user (e.g., `drivenpark_admin`) with a secure password.
   - Assign the **Read and write to any database** privilege.
4. Under **Security > Network Access**:
   - Click **Add IP Address**.
   - For development, select **Allow Access from Anywhere** (`0.0.0.0/0`) or add your current IP.
5. Under **Database > Deployment > Databases**:
   - Click **Connect** next to your cluster.
   - Select **Drivers** (Node.js).
   - Copy the connection string.
   - Replace `<password>` with the user password you created.
   - Replace `<database_name>` with `drivenpark`.
   - Paste the finalized string into `server/.env` under `MONGODB_URI`.

---

## 🩺 Testing the Health-Check Endpoint

### Using cURL:
```bash
curl http://localhost:5000/api/health
```

### Expected JSON Response:
```json
{
  "success": true,
  "status": "healthy",
  "message": "DriveNPark – Smart Parking Marketplace API is operational",
  "timestamp": "2026-11-21T17:30:00.000Z",
  "uptimeSeconds": 12,
  "environment": "development",
  "services": {
    "server": {
      "status": "online",
      "port": 5000
    },
    "database": {
      "provider": "MongoDB Atlas (Mongoose)",
      "status": "connected",
      "readyState": 1,
      "connected": true
    }
  },
  "version": "1.0.0"
}
```

*Note: If `MONGODB_URI` has not yet been set with live credentials, the server still boots and returns `status: "disconnected"` for the database, allowing development and testing to proceed smoothly.*

---

## 🛡️ Architectural Principles & Rules Followed

- ❌ No Supabase or Firebase.
- ❌ No MongoDB alternatives — all persistence strictly uses Mongoose ODM.
- 🔒 Passwords will be securely hashed with `bcryptjs` (never stored in plain text).
- 🚫 Strict role policy: Users will **never** be permitted to register with the `ADMIN` role.
- 🔑 All sensitive keys and credentials reside in `.env` files.
- 🧩 Strict frontend-backend isolation with clean RESTful separation.
- ⚡ 100% Modern JavaScript (ES Modules).

---

## 🗺️ Google Maps Platform Setup & Security Guide (Phase 8)

DriveNPark utilizes Google Maps Platform for real-time geospatial parking discovery, address geocoding, interactive map pins, and route calculations.

### 1. Google Cloud Console Setup

1. **Create or Select a Cloud Project**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/).
   - Create a project named `DriveNPark` (or select your existing project).

2. **Enable Required APIs**:
   In the Cloud Console navigation menu, go to **APIs & Services > Library**, search for and enable each of the following:
   - **Maps JavaScript API**: Powers the interactive client map, custom markers, and infowindows.
   - **Places API (New)**: Powers location autocomplete and place search.
   - **Geocoding API**: Translates user search addresses into geographic `[longitude, latitude]` coordinates on the backend.
   - **Routes API**: Calculates road travel distance, estimated durations, and route polylines.

3. **Billing Account**:
   - Google Maps Platform requires an active billing account linked to your project. Google provides a **$200 monthly credit** covering thousands of free map loads, geocodes, and route computations every month.

### 2. API Key Generation & Security Restrictions

Never use a single unrestricted API key across both frontend and backend. Always create two dedicated keys:

#### Key 1: Backend Server API Key (`GOOGLE_MAPS_API_KEY`)
- **Location**: `server/.env`
- **Application Restriction**: Select **None** or **IP addresses** (add your production backend server IPs). *Do NOT use HTTP referrers restriction on backend keys because Node.js server requests do not send browser referrers.*
- **API Restriction**: Select **Restrict key** and check ONLY:
  - `Geocoding API`
  - `Routes API`

#### Key 2: Frontend Browser API Key (`VITE_GOOGLE_MAPS_API_KEY`)
- **Location**: `client/.env`
- **Application Restriction**: Select **Websites (HTTP referrers)** and add allowed domains:
  - `http://localhost:5173/*`
  - `http://127.0.0.1:5173/*`
  - `https://your-production-domain.com/*`
- **API Restriction**: Select **Restrict key** and check ONLY:
  - `Maps JavaScript API`
  - `Places API (New)`

### 3. Environment Placeholders

**Backend (`server/.env`):**
```env
GOOGLE_MAPS_API_KEY=AIzaSyYourPrivateBackendKeyHere
```

**Frontend (`client/.env`):**
```env
VITE_GOOGLE_MAPS_API_KEY=AIzaSyYourRestrictedBrowserKeyHere
```

*Note: If `VITE_GOOGLE_MAPS_API_KEY` is omitted or empty, the frontend runs in an interactive visual radar fallback mode with full search, radius filtering, spot selection, and directions calculation support.*

---

## 🤝 Price Negotiation Engine (Phase 9)

DriveNPark includes a peer-to-peer hourly rate price negotiation engine allowing Finders to propose discounted rates on approved parking spots, and Providers to review, accept, counteroffer, or decline before reservation confirmation.

### 1. Key Negotiation Features
- **Finder Price Offers**: Submit custom hourly rate offers for specific reservation time windows on approved listings.
- **Provider Counteroffers & Actions**: Hosts can accept an offer directly, counter with a revised rate, or reject with a mandatory explanation.
- **Immutable Audit Trail**: Every action (OFFER, COUNTER, ACCEPT, REJECT, WITHDRAW) appends an audit entry recording the actor, role, amount, optional message, and timestamp.
- **Dynamic 24h Expiry**: Configurable offer validity (`NEGOTIATION_EXPIRY_HOURS=24`). Offers that pass their expiry timestamp are dynamically flagged as `EXPIRED` without requiring background cron daemons or WebSockets.
- **Booking & Mock Payment Integration**: When an offer is `ACCEPTED`, the driver can book using `negotiationId`. The booking locks `hourlyRateAtBooking` to the agreed price, marks `isNegotiated: true`, preserves the original listing price snapshot, links the negotiation ID, and automatically flows into the Mock Payment Gateway at the discounted total.
- **Zero Marketplace Contamination**: The original listing's `hourlyRate` remains 100% untouched for other marketplace searchers.

### 2. REST API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/negotiations` | `FINDER` | Submit a new price offer on an approved listing |
| `GET` | `/api/negotiations/my` | `FINDER` | Retrieve all price offers submitted by the current finder |
| `GET` | `/api/negotiations/incoming` | `PROVIDER` | Retrieve all incoming offers across the provider's listings |
| `GET` | `/api/negotiations/:id` | `FINDER`, `PROVIDER`, `ADMIN` | Fetch negotiation status, terms, and complete audit history |
| `POST/PATCH` | `/api/negotiations/:id/accept` | `PROVIDER` (for pending) / `FINDER` (for counter) | Accept active offer/counteroffer and lock `agreedHourlyRate` |
| `POST/PATCH` | `/api/negotiations/:id/counter` | `PROVIDER` | Propose counter hourly rate with optional message |
| `POST/PATCH` | `/api/negotiations/:id/reject` | `PROVIDER` / `FINDER` | Reject offer with mandatory reason |
| `POST/PATCH` | `/api/negotiations/:id/withdraw` | `FINDER` | Withdraw pending/countered offer before finalization |
| `POST` | `/api/bookings` (with `negotiationId`) | `FINDER` | Book parking space at agreed negotiated rate |

### 3. Environment Configuration
Add to `server/.env`:
```env
NEGOTIATION_EXPIRY_HOURS=24
```

---

## ⚡ Realtime Functionality & Socket.IO Integration (Phase 10)

DriveNPark incorporates a secure, realtime notification and event delivery engine powered by Socket.IO, backed by persistent MongoDB notification records and authenticated room isolation.

### 1. Architectural Highlights
- **Strict JWT Handshake Authentication**: Sockets are authenticated during handshake via `auth.token` or `Authorization` header against `JWT_SECRET`. Unauthenticated connections, expired tokens, or deactivated accounts are rejected before connection establishment.
- **Private Room Isolation (`user:${userId}`)**: Upon successful handshake, each socket is automatically bound to its private user notification room. Clients are strictly forbidden from joining foreign user rooms.
- **Database-First Guarantee**: Notifications are persisted in MongoDB before any socket event emission is attempted. If a database operation fails, zero notifications or socket events are dispatched.
- **Offline Resilience**: Offline drivers and providers receive their full notification history and accurate unread counts through REST APIs upon re-login.
- **REST as Source of Truth**: Socket.IO delivers non-blocking realtime updates (`notification:new`, `notification:read`, `notification:all_read`, `notification:count`) without replacing standard REST endpoints.

### 2. Notification REST API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated | Retrieve paginated notifications in descending creation order (`?page=1&limit=20&unreadOnly=true`) |
| `GET` | `/api/notifications/unread-count` | Authenticated | Get total count of unread notifications |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark a single owned notification as read |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all user notifications as read |

### 3. Realtime Events Dispatched

| Event Name | Recipient | Trigger / Lifecycle Stage |
|---|---|---|
| `notification:new` | Target User Room | Dispatched when a new booking request, status change, price offer, counteroffer, acceptance, rejection, or withdrawal occurs |
| `notification:read` | Target User Room | Dispatched when a notification is marked read, syncing unread counts |
| `notification:all_read` | Target User Room | Dispatched when "Mark all read" is executed |
| `notification:count` | Target User Room | Emits synchronized unread badge count |

### 4. Client Notification UI
- **Navbar Bell Badge**: Displays live unread count badge with realtime pulsing indicator.
- **Notification Dropdown Panel**: Displays notification type icon (🅿️ booking, 🤝 negotiation, 🔔 system), title, message, relative timestamp (`2m ago`), and unread indicator dot.
- **Contextual Redirection**: Clicking a notification marks it as read and redirects to the relevant screen (`/listings` or `/provider/dashboard`).

---

## 🛡️ Reviews, Complaints, Disputes & Safety Management (Phase 11)

DriveNPark Phase 11 establishes a safety and trust framework spanning peer reviews, incident and dispute reporting, private evidence encryption, administrative moderation, user and listing suspensions, and an immutable audit trail.

### 1. Key Capabilities
- **Peer Reviews & Ratings**:
  - Mutual rating (1 to 5 stars) and written feedback for completed bookings.
  - Finders review Providers; Providers review Finders.
  - Enforced single review per participant per booking (`{ booking: 1, reviewer: 1 }` unique index).
  - Uncompleted, requested, or cancelled bookings cannot be reviewed. Self-reviews are forbidden.
  - Aggregated ratings dynamically computed for listings and users.
  - Review ownership enforced: users can only update their own reviews.
- **Safety Incident & Dispute Reporting**:
  - Finders and Providers can report issues across standardized categories: `SPACE_UNAVAILABLE`, `VEHICLE_DAMAGE`, `UNAUTHORIZED_ACCESS`, `MISLEADING_LISTING`, `SAFETY_CONCERN`, `PAYMENT_DISPUTE`, `HOST_CONDUCT`, `FINDER_CONDUCT`, `OTHER`.
  - Linked to bookings with participant validation.
  - Optional multi-file private supporting evidence (PDF / JPEG / PNG / WEBP, 10MB limit) stored in private Cloudinary storage.
  - Short-lived signed download URLs restrict evidence access strictly to the reporter and authorized administrators.
- **Administrative Moderation & Investigations**:
  - Admin dashboard queue with status and category filtering.
  - Internal investigation notes attached to complaints with moderator identification.
  - Status lifecycle tracking: `OPEN`, `UNDER_REVIEW`, `WAITING_FOR_INFORMATION`, `RESOLVED`, `REJECTED`, `CLOSED`.
  - Resolution and rejection require official documented notes and notify the reporter via realtime Socket.IO.
- **User & Listing Suspensions**:
  - Admin can suspend user accounts (`isActive = false`) or listings (`status = 'SUSPENDED'`) with mandatory documented reasons.
  - Suspended users are barred from standard authenticated APIs with HTTP 403.
  - Admin reinstatement restores accounts or approved listing status with reasons.
- **Suspension Appeals Engine**:
  - Suspended users can submit appeals explaining why suspension should be reconsidered via `POST /api/appeals`.
  - Duplicate pending appeals are rejected (409 Conflict).
  - Admin can review, approve, or reject appeals, optionally reinstating the user automatically.
- **Immutable Moderation Audit Log**:
  - Dedicated `ModerationAudit` collection logs all administrative actions: `USER_SUSPENDED`, `USER_REINSTATED`, `LISTING_SUSPENDED`, `LISTING_REINSTATED`, `COMPLAINT_STATUS_UPDATED`, `COMPLAINT_RESOLVED`, `COMPLAINT_REJECTED`, `INVESTIGATION_NOTE_ADDED`, `APPEAL_APPROVED`, `APPEAL_REJECTED`.
  - Immutable records: contains `createdAt` only, with no update or deletion endpoints exposed.

### 2. Phase 11 REST API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/reviews` | Authenticated | Submit review for completed booking (`bookingId`, `rating`, `comment`) |
| `GET` | `/api/reviews/my` | Authenticated | Retrieve reviews given or received by the user |
| `GET` | `/api/reviews/listing/:listingId` | Public | View reviews and aggregate rating for a parking listing |
| `GET` | `/api/reviews/user/:userId` | Public | View reviews and aggregate rating for a user |
| `PATCH` | `/api/reviews/:id` | Authenticated | Update own review feedback or rating |
| `PATCH` | `/api/bookings/:id/complete` | `FINDER` | Mark confirmed booking as completed |
| `PATCH` | `/api/provider/bookings/:id/complete` | `PROVIDER` | Mark confirmed booking as completed |
| `POST` | `/api/complaints` / `/api/incidents` | Authenticated | Submit incident or complaint with optional private evidence files |
| `GET` | `/api/complaints/my` | Authenticated | View own submitted complaints and resolution status |
| `GET` | `/api/complaints/:id` | Reporter / Target / Admin | View complaint details and investigation history |
| `GET` | `/api/complaints/:id/evidence/:evidenceId/access` | Reporter / Admin | Generate short-lived signed access URL for private evidence |
| `POST` | `/api/appeals` | Suspended User | Submit appeal explaining why suspension should be reconsidered |
| `GET` | `/api/appeals/my` | Suspended User | View personal appeal status and administrative decision |
| `GET` | `/api/admin/complaints` | `ADMIN` | List and filter all complaints across the platform |
| `GET` | `/api/admin/complaints/:id` | `ADMIN` | Inspect full complaint record with booking & evidence |
| `POST` | `/api/admin/complaints/:id/notes` | `ADMIN` | Add internal investigation note to complaint |
| `PATCH` | `/api/admin/complaints/:id/status` | `ADMIN` | Update complaint status with optional note |
| `PATCH` | `/api/admin/complaints/:id/resolve` | `ADMIN` | Resolve complaint with official resolution explanation |
| `PATCH` | `/api/admin/complaints/:id/reject` | `ADMIN` | Reject complaint with official rejection reason |
| `PATCH` | `/api/admin/users/:id/suspend` | `ADMIN` | Suspend user account with mandatory reason |
| `PATCH` | `/api/admin/users/:id/reinstate` | `ADMIN` | Reinstate suspended user account |
| `PATCH` | `/api/admin/listings/:id/suspend` | `ADMIN` | Suspend listing and remove from public view |
| `PATCH` | `/api/admin/listings/:id/reinstate` | `ADMIN` | Reinstate listing back to APPROVED status |
| `GET` | `/api/admin/appeals` | `ADMIN` | View appeals queue with status filtering |
| `PATCH` | `/api/admin/appeals/:id/decide` | `ADMIN` | Approve or reject appeal with decision note and optional reinstatement |
| `GET` | `/api/admin/moderation/audit-logs` | `ADMIN` | Inspect immutable audit log of administrative actions |

---

## 🤖 Phase 12: Google Gemini AI Integration

### 1. Overview & Capabilities

DriveNPark Phase 12 integrates Google Gemini AI (`@google/genai`) into the marketplace architecture to provide automated document verification analysis, dynamic market-aware parking price recommendations, and administrative incident investigation summaries.

All AI capabilities are strictly advisory and human-in-the-loop: AI cannot make moderation decisions, alter verification statuses, resolve complaints, or automatically update listing prices.

### 2. Core Architectural Pillars

- **Centralized Service Architecture (`gemini.service.js`)**:
  - Built with the official `@google/genai` SDK targeting `gemini-2.5-flash`.
  - Secure credential management: `GEMINI_API_KEY` stored exclusively in `server/.env` and never leaked to frontend clients or logs.
  - Resilient offline fallback: `isConfigured()` check with `_heuristicPriceFallback` to estimate parking rates based on Indian city tiers (Tier-1 vs Regional), parking types, and amenities if the Gemini API key is absent or unreachable.
  - Test hermeticity: `setMockAdapter()` mock injection hook allows 100% offline, zero-cost automated testing.

- **AI-Assisted Provider Document Verification**:
  - Endpoint: `POST /api/admin/documents/:id/ai-analysis` (`ADMIN` only).
  - Generates a short-lived signed Cloudinary URL to inspect provider verification documents.
  - Extracts holder names, document identifiers, validity periods, address matches, and observations.
  - **Enforced Boundary**: AI output is strictly advisory. Document `verificationStatus` remains unchanged (`PENDING`). Only human admins can approve or reject documents.

- **Smart Parking Listing Price Suggestions**:
  - Endpoint: `POST /api/provider/listings/ai-price-suggestion` (`PROVIDER` only).
  - Analyzes geographical city tier, parking space type (covered, garage, commercial, open), supported vehicle types, and amenities (EV charging, CCTV, 24/7 access).
  - Provides suggested hourly and daily rates in INR, pricing ranges, and market explanations.
  - **Enforced Boundary**: Pricing is purely advisory. Database listing rates remain completely untouched. Providers must explicitly choose whether to apply suggested rates via Provider Studio.
  - Provider ownership check: Providers are forbidden from probing metadata or requesting AI suggestions for listings owned by other providers (403 Forbidden).

- **AI-Assisted Complaint & Incident Summaries**:
  - Endpoint: `POST /api/admin/complaints/:id/ai-summary` (`ADMIN` only).
  - Summarizes incident reports, grievances, and investigation chronologies.
  - Highlights key events, safety alerts, missing evidence, and suggested clarification questions for moderators.
  - **Prompt Injection Defense**: User content is quarantined as untrusted data; hostile instructions within complaint text cannot alter system directives or moderation actions.
  - **Enforced Boundary**: Advisory only. AI cannot resolve, reject, or modify complaint status. `complaint.status` remains unchanged (`OPEN`).

### 3. Phase 12 REST API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/admin/documents/:id/ai-analysis` | `ADMIN` | Analyze provider verification document with Gemini AI (advisory only) |
| `POST` | `/api/provider/listings/ai-price-suggestion` | `PROVIDER` | Request AI-driven market price suggestion for parking listing or location |
| `POST` | `/api/admin/complaints/:id/ai-summary` | `ADMIN` | Generate structured AI investigation summary for complaint or safety incident |

---

## 🎨 Phase 13: Complete Frontend Development, UI/UX Design & Full API Integration

DriveNPark Phase 13 delivers the complete, production-grade frontend web application. Designed around a modern mobility platform visual language (crisp white `#FFFFFF`, soothing mint `#E5F3E9`, forest green `#287C4B`, and dark slate typography `#202B24`), it connects every backend API across all 12 prior phases into responsive user journeys for Finders, Providers, and Administrators.

### 1. Design System & Visual Identity
- **Color Architecture**:
  - **Primary Mobility Brand**: `brand-500` (`#287C4B`), `brand-600` (`#1E5E38`), `brand-dark` (`#193D2B`)
  - **Soft Mint Backgrounds & Accents**: `brand-100` (`#E5F3E9`), `brand-300` (`#A8D5B5`), `brand-50` (`#F0F8F3`)
  - **Surfaces & Borders**: `surface-primary` (`#FFFFFF`), `surface-secondary` (`#F6FAF7`), `surface-border` (`#E5ECE7`)
  - **Typography**: `content-primary` (`#202B24`), `content-secondary` (`#718078`), `content-muted` (`#9CAAA2`)
- **Brand Identity**:
  - Custom SVG Monogram (`drivenpark-icon.svg`): stylized map pin with nested vehicle silhouette and 'P' monogram.
  - Full Brand Vector (`drivenpark-logo.svg`): icon + typography + "Smart Parking Marketplace" tagline.
  - Reusable React `<Logo />` component supporting configurable sizes (`sm`, `md`, `lg`, `xl`) and theme variations.
- **Component Design System (`client/src/components/common/`)**:
  - `Button.jsx`: Primary, secondary, outline, danger, ghost variants with integrated loading spinners.
  - `Badge.jsx`: Semantic status badges (`success`, `warning`, `error`, `info`, `purple`, `neutral`).
  - `Card.jsx`: Mobility surface cards with subtle border treatments and interactive hover elevations.
  - `Modal.jsx`: Accessible modal dialogs with Escape key listeners, scroll-locking, and backdrop dismissal.
  - `EmptyState.jsx` & `LoadingSkeleton.jsx`: Standardized empty listings/bookings states and pulse placeholders.

### 2. State & Security Infrastructure
- **Centralized Authentication Context (`AuthContext.jsx`)**:
  - Tracks `currentUser`, `token`, `role`, `isAuthenticated`, `isSuspended`, and `loading`.
  - Secure token rotation with Axios request/response interceptors automatically refreshing access tokens on HTTP 401.
  - Demo switcher: Preconfigured one-click credentials for instant evaluation as Finder, Provider, or Admin.
- **Role-Based Route Guards (`ProtectedRoute.jsx`)**:
  - Declares allowed roles per route (`roles={['FINDER']}`, `roles={['PROVIDER']}`, `roles={['ADMIN']}`).
  - Deactivated or suspended accounts are automatically intercepted and routed to the Suspension Appeals portal (`/suspended`).
  - Unauthorized role access redirects to the 403 Forbidden screen (`/forbidden`).
- **Global Toast Notification Engine (`ToastContext.jsx`)**:
  - Responsive, dismissible alerts for action confirmations, errors, and system warnings.

### 3. Navigation & App Shell
- **Dynamic Navigation Bar (`Navbar.jsx`)**:
  - Context-aware navigation links adjusting automatically based on role (`/listings`, `/finder/dashboard`, `/provider/dashboard`, `/admin/dashboard`).
  - Realtime Socket.IO notification bell badge displaying live unread count with a one-click dropdown panel.
  - Responsive mobile drawer menu for mobile and tablet form factors.
- **Global Footer (`Footer.jsx`)**:
  - Marketplace navigation columns (Drivers, Hosts, Administration, Platform Architecture).
  - System status indicator and technology stack badges.

### 4. Marketplace & Finder Experience
- **Hero Discovery Portal (`LandingPage.jsx`)**:
  - Interactive hero with instant location search input, dynamic statistics bar, quick-filter city pills (Bangalore, Mumbai, Delhi NCR, Hyderabad, Pune, Chennai), 4-step workflow, and host call-to-action.
- **Interactive Parking Discovery (`ListingsPage.jsx`)**:
  - **Dual Map & List View**: Google Maps integration with custom marker pins, info windows, and an interactive radar fallback mode if Maps API keys are omitted.
  - **Geospatial Proximity**: Geocodes address searches or grabs live device coordinates with HTML5 Geolocation.
  - **Search Radius Slider**: Dynamically filters spots between 1 km and 50 km.
  - **Multi-Factor Filters**: Filter by vehicle type (2W, 4W, EV, SUV), covered/gated, CCTV security, 24/7 access, instant booking, and price sorting (Lowest Price, Top Rated).
  - **Instant Booking Engine**: Modal calculating reservation duration in hours and total price in real time, validating vehicle numbers and creating reservations via `POST /api/bookings`.
  - **Price Negotiation Drawer**: Submit custom hourly rate offers for specific reservation windows (`POST /api/negotiations`).
  - **"My Price Offers" Slide-Over**: Drawer enabling finders to inspect active offers, counteroffers, decline terms, or directly book accepted rates.
  - **Turn-by-Turn Route Calculator**: Drawer invoking Google Routes API to render road distance, estimated travel time, and polyline directions to the selected parking spot.
- **Finder Management Suite**:
  - **Finder Dashboard (`FinderDashboardPage.jsx`)**: Driver metrics (active reservations, completed trips, active price offers), quick action cards, and recent booking feeds.
  - **Bookings Manager (`FinderBookingsPage.jsx`)**: Filter bookings by status (`ALL`, `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`). Integrated actions: **Pay Now**, **Mark Completed**, **Cancel Booking**, **Leave Review**, and **Report Issue**.
  - **Simulated Checkout Gateway (`CheckoutPage.jsx`)**: Realistic payment processing supporting UPI (GPay/PhonePe), Credit/Debit Cards, and Net Banking with outcome simulation toggles.
  - **Payment Audit History (`PaymentHistoryPage.jsx`)**: Chronological audit trail of all transactions with downloadable mock receipts.
  - **User Profile (`ProfilePage.jsx`)**: Personal details, role badge, security settings, and public reviews history.

### 5. Provider Studio
- **Consolidated Host Management (`ProviderDashboardPage.jsx`)**:
  - Real metrics header: Total spaces listed, approved active listings, listings under review, and incoming driver booking requests.
  - 4 tabbed workspaces:
    1. **My Parking Spaces**:
       - Create new listing modal (`POST /api/provider/listings`) with full validation (location coordinates, address, parking types, vehicle types, facilities, pricing).
       - One-click "Submit for Review" (`POST /api/provider/listings/:id/submit`) and "Delete" for draft spaces.
       - Photo management: Multi-photo upload to Cloudinary with thumbnail previews and primary cover photo switcher (`POST /api/provider/listings/:id/photos`, `PATCH .../primary`).
       - **Gemini Smart Pricing Advisor**: Analyzes location, city tier, amenities, and parking type using Google Gemini AI, offering a one-click "Apply Rates" button to update database rates (`POST /api/provider/listings/ai-price-suggestion`, `PUT /api/provider/listings/:id`).
    2. **Driver Bookings**:
       - Review incoming reservation requests with driver details, vehicle number, and scheduled times.
       - Accept reservations (`PATCH /api/provider/bookings/:id/accept`) or Decline with mandatory cancellation reason modal (`PATCH /api/provider/bookings/:id/reject`).
       - Mark confirmed bookings as completed (`PATCH /api/provider/bookings/:id/complete`).
    3. **Price Negotiations**:
       - Review driver price offers with original rate vs proposed rate comparisons.
       - Accept offer (`POST /api/negotiations/:id/accept`), Counter with custom rate modal (`POST /api/negotiations/:id/counter`), or Decline with mandatory reason (`POST /api/negotiations/:id/reject`).
    4. **Verification Documents**:
       - Upload government ID, property deed, or utility bill to private Cloudinary storage with document type selectors (`POST /api/provider/documents`).
       - Live verification status tracking (`PENDING`, `VERIFIED`, `REJECTED`) with rejection feedback notes.

### 6. Admin Control Center
- **Mission Control Dashboard (`AdminDashboardPage.jsx`)**:
  - Live platform statistics header: Pending verification documents, listings in moderation queue, active safety complaints, pending suspension appeals, and total audit logs.
  - 7 operational moderation modules:
    1. **Provider Verification**: Review submitted documents with short-lived signed Cloudinary CDN URLs, Gemini AI automated document analysis (`POST /api/admin/documents/:id/ai-analysis`), and Approve or Reject with feedback.
    2. **Listing Moderation**: Inspect pending parking spaces, view photos/amenities/location, Approve (`PATCH /api/admin/listings/:id/approve`) or Reject with reasons. Emergency listing suspension/reinstatement tool.
    3. **User Moderation**: Directory of all marketplace users with role/status filters, suspend user with mandatory reason (`PATCH /api/admin/users/:id/suspend`), and reinstate accounts.
    4. **Payments & Refunds**: Platform-wide transaction ledger with refund issuance tool (`POST /api/admin/payments/:id/refund`).
    5. **Disputes & Safety**: Dispute queue with category filters, Gemini AI incident chronologies (`POST /api/admin/complaints/:id/ai-summary`), internal investigation notes log (`POST /api/admin/complaints/:id/notes`), official resolution, and rejection workflows.
    6. **Suspension Appeals**: Queue of submitted user appeals, detailed review drawer, approve or reject decisions, and optional one-click automatic account reinstatement.
    7. **Moderation Audit Trail**: Immutable chronological log of all administrative actions recording timestamp, admin user, action type, target ID, and reason metadata.

### 7. Client Folder Structure
```text
client/src/
├── assets/
│   ├── drivenpark-icon.svg       # Monogram vector asset
│   └── drivenpark-logo.svg       # Full brand logo vector
├── components/
│   ├── common/
│   │   ├── Badge.jsx             # Semantic status badge
│   │   ├── Button.jsx            # Multi-variant button with spinner
│   │   ├── Card.jsx              # Elevated mobility surface
│   │   ├── EmptyState.jsx        # Standardized empty states
│   │   ├── LoadingSkeleton.jsx   # Content pulse placeholders
│   │   ├── Logo.jsx              # Reusable responsive SVG logo
│   │   ├── Modal.jsx             # Accessible dismissible dialog
│   │   └── ProtectedRoute.jsx   # Role-based route authorization
│   ├── Footer.jsx                # Global responsive footer
│   ├── GoogleMapComponent.jsx    # Interactive map / radar component
│   ├── Navbar.jsx                # Dynamic header with live notifications
│   ├── ReportIncidentModal.jsx   # Safety dispute submission modal
│   └── ReviewModal.jsx           # 5-star rating & review modal
├── context/
│   ├── AuthContext.jsx           # Authentication, role & token state
│   ├── SocketContext.jsx         # Socket.IO connection & event stream
│   └── ToastContext.jsx          # User notification toast alerts
├── layouts/
│   └── MainLayout.jsx            # Shell container with health check
├── pages/
│   ├── AdminDashboardPage.jsx    # 7-module administrative control center
│   ├── CheckoutPage.jsx          # Mock payment simulation gateway
│   ├── ForbiddenPage.jsx         # 403 Access Denied screen
│   ├── LandingPage.jsx           # Marketplace discovery hero & search
│   ├── ListingsPage.jsx          # Geospatial search, booking & offers
│   ├── LoginPage.jsx             # Authentication & demo role switcher
│   ├── NotFoundPage.jsx          # 404 Route Not Found screen
│   ├── PaymentHistoryPage.jsx    # Driver transaction audit ledger
│   ├── ProfilePage.jsx           # User profile & public review history
│   ├── ProviderDashboardPage.jsx # 4-workspace provider management suite
│   ├── RegisterPage.jsx          # Account registration with role toggle
│   ├── SuspendedPage.jsx         # Account suspension & appeals portal
│   └── finder/
│       ├── FinderBookingsPage.jsx # Driver reservation lifecycle manager
│       └── FinderDashboardPage.jsx# Driver overview & statistics
├── routes/
│   └── AppRoutes.jsx             # Route definitions & security hierarchy
└── services/
    ├── api.js                    # Axios instance with auth interceptors
    └── socket.js                 # Authenticated Socket.IO factory
```







