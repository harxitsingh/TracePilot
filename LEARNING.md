# TracePilot — Learning & Interview Guide

This guide explains how **TracePilot (Phase 1)** works in simple English so you can understand every file and confidently explain it during placements and software engineering interviews.

---

## 1. How React Components Work

In React, the UI is split into small, reusable JavaScript functions called **components** that return JSX (HTML-like syntax).

- **Example (`MetricCard.jsx`)**: Instead of copy-pasting the same KPI card HTML 4 times on the Overview page, we created one `<MetricCard />` component and pass different **props** (`title`, `value`, `delta`, `icon`).
- **Example (`DataTable.jsx`)**: Accepts `columns` and `rows` as props so Overview, Live Requests, Endpoints, Performance, Database, and Deployments all share the exact same clean dark table styling.
- **State (`useState`)**: Stores data that changes over time—like search text, selected filters, open modals, or whether a password is visible. Whenever state updates, React re-renders only the parts of the screen that changed.

---

## 2. How Routing Works (`React Router DOM`)

Routing lets users switch pages without reloading the browser (Single Page Application).

In `src/main.jsx`, we wrap `<App />` inside `<BrowserRouter>`. Then in `src/App.jsx`:
- `<Route path="/" element={<Home />} />` renders the landing page.
- `<Route path="/login" element={<Login />} />` renders the login page.
- `<Route path="/dashboard" element={<Sidebar />}>` uses a **nested layout route**. The `Sidebar` component renders the sidebar and topbar once, and `<Outlet />` inside `Sidebar.jsx` swaps in whichever child page is active (`Overview`, `LiveRequests`, `Endpoints`, etc.).

---

## 3. How Authentication Context Works (`AuthContext.jsx`)

Passing user info, active project, and time range down through 10 components using props is called **prop drilling**. React's **Context API** (`createContext` + `useContext`) solves this cleanly without needing Redux or Zustand.

`AuthContext.jsx` stores:
- `user` (only non-sensitive demo details: name, email, role, demo token)
- `projects` & `selectedProjectId` (so switching from **ShopAPI** to another project updates the entire dashboard)
- `timeRange` (`1h`, `24h`, `7d`, `30d`)

**Important security rule:** Passwords are **never** stored in `localStorage`. In Phase 1, `login()` and `register()` are mock functions simulating network delay.

---

## 4. How Mock Data Works (`mockData.js`)

All fake telemetry is kept in **one central file**: `src/data/mockData.js`.
Why is this good design?
1. Components stay small and focused on UI, not huge hardcoded arrays.
2. When you add a backend in Phase 2, you won't have to hunt through 15 pages to remove sample arrays.
3. The helper `getMetricsByRange(range, projectId)` deterministically computes KPIs and chart series for `1h`, `24h`, `7d`, and `30d` so filters feel genuinely alive.

---

## 5. How Charts Work (`Charts.jsx` with Recharts)

Every graph uses **Recharts**, wrapped in `<ResponsiveContainer width="100%" height="100%">` so charts resize automatically on mobile and desktop.

- **AreaChart**: Request volume over time & CPU/memory trends.
- **LineChart**: Response time (Avg, P95, P99) & event loop delay.
- **BarChart**: Error rate spikes, collection query times, and Deployment Version comparisons.
- **PieChart (Donut)**: HTTP status distribution (`2xx`, `3xx`, `4xx`, `5xx`).

We created one reusable `ChartTooltip` component so hovering any chart displays a consistent dark tooltip using JetBrains Mono for numbers.

---

## 6. How `useEffect` Simulates Live Requests (`LiveRequests.jsx`)

In `LiveRequests.jsx`, we use React's `useEffect` hook with JavaScript's `setInterval`:

```js
useEffect(() => {
  if (isPaused) return;

  const intervalId = setInterval(() => {
    const nextRequest = createSimulatedRequest();
    setRequests((prev) => [nextRequest, ...prev.slice(0, 99)]);
  }, 2200);

  // Cleanup function runs when paused or leaving the page
  return () => clearInterval(intervalId);
}, [isPaused]);
```

- Every 2.2 seconds, a new mock API request is added to the front of the array.
- `.slice(0, 99)` caps the list at 100 items so browser memory never grows forever.
- Returning `() => clearInterval(intervalId)` prevents **memory leaks** and duplicate timers when the user pauses the stream or navigates away.

---

## 7. How the Frontend Will Connect to Express Later (Phase 2)

Look at `src/services/api.js`. We already configured an **Axios instance** (`apiClient`) with `baseURL` and a request interceptor that attaches the `Authorization` header.

Currently, helper functions like `fetchEndpoints()` return data from `mockData.js`. In Phase 2, you simply swap the inside of each function:

```js
// Phase 1 (Now)
export async function fetchEndpoints() {
  return initialEndpoints;
}

// Phase 2 (With Express Backend)
export async function fetchEndpoints() {
  const response = await apiClient.get('/endpoints');
  return response.data;
}
```

And the future `@tracepilot/express` middleware will hook into `res.on('finish', ...)` to record request latency without slowing down the user's API response.

---

## 8. Important Interview Questions & Short Answers

**Q1: Why did you choose Context API instead of Redux?**
> Our global state is small (demo session, selected project, and time range). Context API + `useState` is built into React, avoids extra boilerplate and dependencies, and keeps the app easy to maintain.

**Q2: What is the difference between Average latency and P95/P99 latency?**
> Average can hide slow outliers. P95 latency means 95% of requests finished faster than that number—so P95 and P99 expose the worst user experiences.

**Q3: Why do you return a cleanup function from `useEffect` in `LiveRequests.jsx`?**
> Without `clearInterval(intervalId)`, timers keep running after a component unmounts or re-runs, causing memory leaks, wasted CPU, and duplicate requests appearing in state.

**Q4: What is `COLLSCAN` in MongoDB monitoring?**
> `COLLSCAN` means MongoDB scanned every document in the collection because no matching index existed. Adding a compound index usually drops query time dramatically.

**Q5: How does the Deployment Comparison page detect regressions?**
> For each endpoint, it computes `diffMs = targetMs - baseMs` and percentage change. Negative diffs (faster) render green as **improved**; positive diffs (slower) render red as **degraded**.

**Q6: How did you structure your API layer so switching from mock data to a real backend is easy?**
> All data access is separated into `src/services/api.js` using Axios, and sample data lives in `src/data/mockData.js`. UI components stay decoupled from where the data comes from.

**Q7: Why shouldn't you store passwords in `localStorage`?**
> Anything in `localStorage` can be read by JavaScript on the page, making it vulnerable to XSS attacks. Real auth should hash passwords with bcrypt on the backend and issue short-lived tokens (ideally inside `HttpOnly` cookies).

**Q8: How would you prevent your monitoring SDK from slowing down the user's Express app in Phase 2?**
> Measure elapsed time inside `res.on('finish')` (after the response is already sent to the client), buffer events in memory, and flush batches asynchronously in the background.


---

# Phase 2: Backend, MongoDB & Real User Authentication

Phase 2 adds a real **Node.js + Express.js + MongoDB** backend inside `TracePilot/server/` and replaces mock login/register with real **HTTP-only JWT cookie authentication**.

---

## 9. Core Backend Concepts (Simple English)

- **Node.js**: A JavaScript runtime built on Chrome's V8 engine that lets us run JavaScript on the server (outside the browser).
- **Express.js**: A lightweight web framework for Node.js that helps us define routes (`GET /api/health`, `POST /api/auth/login`), parse JSON, attach middleware, and return HTTP responses cleanly.
- **MongoDB**: A NoSQL document database that stores data as flexible JSON-like documents (inside collections) instead of rigid SQL rows and tables.
- **Mongoose**: An ODM (Object Data Modeling) library for MongoDB. It lets us define schemas (rules like `required`, `unique`, `minlength`), run hooks (`pre('save')`), and query MongoDB cleanly in JavaScript.
- **MVC Architecture**: Stands for **Model – View – Controller**.
  - **Model (`models/User.js`)**: Defines data structure, validation, password hashing, and database rules.
  - **View (React `client/`)**: Displays the UI to the user.
  - **Controller (`controllers/authController.js`)**: Contains the business logic for each route (validate input, check password, issue cookie, return response).
  - **Routes (`routes/authRoutes.js`)**: Maps URLs + HTTP methods to controller functions.
- **Middleware**: A function with `(req, res, next)` that runs *between* receiving a request and sending a response. TracePilot uses middleware for JSON parsing, cookies, CORS, CSRF origin checking, rate limiting, JWT authentication (`protect`), and centralized error handling.

---

## 10. Security Concepts: JWT, bcryptjs & HTTP-Only Cookies

- **bcryptjs (Password Hashing)**:
  - We NEVER store plaintext passwords in MongoDB.
  - Before saving a user, `bcrypt.genSalt(10)` creates a random salt and `bcrypt.hash(password, salt)` turns `"Password123"` into an irreversible hash like `"$2a$10$..."`.
  - On login, `bcrypt.compare(enteredPassword, storedHash)` checks if they match without ever reversing the hash.
- **JWT (JSON Web Token)**:
  - A signed string proving *who* the user is (it stores only `{ id: user._id }`, never passwords).
  - Signed with `process.env.JWT_SECRET` so attackers cannot forge or edit it.
  - Expires automatically after 7 days (`expiresIn: '7d'`).
- **HTTP-Only Cookies vs `localStorage`**:
  - Storing JWT in `localStorage` exposes it to XSS (malicious JavaScript on the page could read `localStorage.getItem('token')`).
  - Storing JWT in an **`httpOnly: true` cookie** means the browser automatically sends it with API requests, **while JavaScript cannot read it at all**.
  - `secure: true` (in production) ensures the cookie is only sent over HTTPS.
  - `sameSite` + our `verifyOrigin` middleware protect state-changing requests (`POST`, `PUT`, `DELETE`) against CSRF attacks.
- **Invalidating Old Sessions on Password Change**:
  - When a user changes their password, `user.passwordChangedAt = new Date()` is saved.
  - `authMiddleware.js` compares the JWT's issued-at timestamp (`decoded.iat`) against `passwordChangedAt`. Any older token is immediately rejected with `401 Unauthorized`.

---

## 11. Step-by-Step Authentication Flows

### Registration (`POST /api/auth/register`)
1. React sends `{ name, email, password }` via Axios (`withCredentials: true`).
2. `authLimiter` checks this IP hasn't exceeded 25 attempts in 15 minutes.
3. `register` controller trims input, lowercases email, and validates length/format.
4. Checks `User.findOne({ email })` — returns `409 Conflict` if already registered.
5. Calls `User.create(...)` → Mongoose `pre('save')` hashes the password with `bcryptjs`.
6. Backend signs a JWT and attaches it in an HTTP-only cookie (`tracepilot_token`).
7. Returns `201 Created` with sanitized user data (`toSafeObject()`, never password).
8. React stores the returned user object in `AuthContext` state (no JWT in `localStorage`).

### Login (`POST /api/auth/login`)
1. React sends `{ email, password, remember }`.
2. Backend queries `User.findOne({ email }).select('+password')` (because `password` has `select: false`).
3. If user doesn't exist OR `comparePassword` returns `false`, returns the **same generic error**: `"Invalid email or password."` (prevents attackers from discovering valid emails).
4. Signs JWT, sets HTTP-only cookie, returns `200 OK` with sanitized user info.

### Complete Authentication Request Flow

```text
React Form (Login.jsx)
  -> Axios (client/src/services/api.js, withCredentials: true)
  -> Express (server/server.js: express.json -> cookieParser -> cors -> verifyOrigin)
  -> Rate Limiter (server/routes/authRoutes.js)
  -> Controller (server/controllers/authController.js)
  -> Mongoose Model (server/models/User.js -> MongoDB)
  -> HTTP-Only Cookie Set-Cookie: tracepilot_token=<jwt>; HttpOnly; SameSite=Lax
  -> React AuthContext updates `user` state -> redirects to /dashboard
```

### How Protected Routes & Page Refresh Work
- On every page load, `AuthContext` calls `GET /api/auth/me` (unless in Demo Mode).
- The browser automatically sends the HTTP-only cookie.
- `protect` middleware verifies the cookie and returns the user, keeping you logged in across refreshes.
- `ProtectedRoute.jsx` shows a loading spinner while `authLoading` is `true`, allows access if `user` exists OR `isDemo` is `true`, and otherwise redirects to `/login`.

### How Real Users & Demo Users Stay Isolated
- **Demo Mode** sets a non-sensitive `sessionStorage` flag (`tracepilot_demo_mode = 'true'`), skips `GET /api/auth/me`, shows mock ShopAPI data, and disables real profile/password updates.
- **Real Users** authenticate against MongoDB and see a clean empty workspace with **Create Your First Project (Phase 3)**—never fake monitoring statistics.

---

## 12. Purpose of Every Backend File

| File | Purpose |
| --- | --- |
| `server/server.js` | Entry point: loads `.env`, sets up Express middleware, CORS, `/api/health`, routes, error handlers, and connects MongoDB before listening. |
| `server/config/db.js` | Reusable Mongoose connection helper (`connectDB`) that never logs credentials. |
| `server/models/User.js` | User schema (`name`, `email`, `password`, `passwordChangedAt`, timestamps), bcrypt `pre('save')` hook, `comparePassword`, and `toSafeObject`. |
| `server/controllers/authController.js` | Handlers for `register`, `login`, `logout`, `getCurrentUser`, `updateProfile`, and `changePassword`. |
| `server/middleware/authMiddleware.js` | `protect` (verifies JWT cookie & password change timestamp) and `verifyOrigin` (CSRF origin guard). |
| `server/middleware/errorMiddleware.js` | `notFound` (404) and centralized `errorHandler` converting Mongoose/JWT errors into clean JSON. |
| `server/routes/authRoutes.js` | Defines `/api/auth/*` routes and applies `express-rate-limit` to `/register` and `/login`. |
| `server/.env.example` | Template listing required environment variables without secrets. |

---

## 13. Phase 2 Interview Questions & Short Answers

**Q1: Why is `withCredentials: true` required in Axios?**
> Because the frontend (`localhost:5173`) and backend (`localhost:5000`) are different origins. Browsers only send and save cookies across origins when the client sets `withCredentials: true` and the server enables `cors({ origin: CLIENT_URL, credentials: true })`.

**Q2: Why do we use `select: false` on the `password` field in Mongoose?**
> So normal queries like `User.findById(id)` automatically omit the password hash, preventing accidental exposure in API responses. We only opt back in via `.select('+password')` during login and password change.

**Q3: Why return `"Invalid email or password."` for both missing user and wrong password?**
> To prevent *user enumeration*. If you returned `"Email not found"`, attackers could discover which email addresses have accounts on your platform.

**Q4: How do you invalidate an existing JWT cookie if a user changes their password?**
> Since JWTs are stateless, we store `passwordChangedAt` on the `User` document and compare it with the token's `iat` claim inside auth middleware. Any token issued before `passwordChangedAt` is rejected with `401`.

**Q5: Why should the server start listening only AFTER `connectDB()` succeeds?**
> If Express starts accepting requests before MongoDB is ready, every database route will fail or hang. Awaiting `connectDB()` first guarantees the API is actually healthy when it binds to port 5000.

**Q6: What is the difference between `401 Unauthorized` and `403 Forbidden`?**
> `401` means the server doesn't know who you are (missing, invalid, or expired auth cookie). `403` means the request is understood but blocked by a policy or permission rule (for example, our CSRF origin check rejecting an unknown origin).

**Q7: What happens when a user submits an invalid `Origin` header on a `POST` request?**
> `verifyOrigin` middleware checks `req.headers.origin` against `CLIENT_URL` and responds `403 Forbidden`, adding defense-in-depth alongside `SameSite` cookies against CSRF attacks.


---

## 14. Axios, CORS & Frontend-to-Backend Communication

- **Axios (`client/src/services/api.js`)**: A Promise-based HTTP client configured with:
  - `baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'`
  - `withCredentials: true` (required so the browser attaches/accepts HTTP-only cookies across ports)
- **CORS (Cross-Origin Resource Sharing)**:
  - Because React (`http://localhost:5173`) and Express (`http://localhost:5000`) run on different ports, browsers treat them as different **origins** and block cookie requests unless Express explicitly allows `CLIENT_URL` with `credentials: true`:
    ```js
    app.use(cors({ origin: CLIENT_URL, credentials: true }));
    ```
  - You cannot use `origin: '*'` when `credentials: true` is enabled — you must name the exact frontend origin.
- **How Frontend & Backend Stay Connected**:
  1. User submits a form (e.g., Login or Settings) in React.
  2. Component calls a helper in `AuthContext.jsx`.
  3. `AuthContext` calls a function in `client/src/services/api.js` using Axios.
  4. Express parses JSON/cookies, checks CORS & `Origin`, runs rate limiter & JWT `protect` middleware, talks to MongoDB via Mongoose, and sends JSON + `Set-Cookie` back.
  5. React updates state and displays loading indicators, validation errors, or the updated dashboard.
- **Important Interview Tip — Refreshing the Page**:
  - React state resets on F5/refresh. Our `AuthContext` solves this by calling `GET /api/auth/me` once on startup. The browser automatically attaches the HTTP-only cookie, Express verifies the JWT and returns the user, and the user stays logged in without ever storing a token in `localStorage`.


---

## 15. Verified Phase 2 Completion Status

Phase 2 is **complete and verified** against live **MongoDB Atlas** (`db: tracepilot`):

- **Database & Runtime**: Connected to MongoDB Atlas using `mongoose@9.13.6` with `{ dbName: 'tracepilot' }` enforced in `server/config/db.js`.
- **Health Check**: `GET /api/health` returns `HTTP 200` with `status: "ok"`.
- **Authentication Verified (18/18 checks passed)**:
  - Registration normalizes email, enforces 8+ character password, hashes password with `bcryptjs` via Mongoose 9 async `pre('save')` hook, and sets an `HttpOnly; SameSite=Lax` cookie (`tracepilot_token`).
  - Duplicate email (`409`), invalid email (`400`), weak password (`400`), wrong login (`401` generic message), unauthorized `/me` (`401`), and cross-origin CSRF `POST` (`403`) are all rejected properly.
  - Profile updates persist directly in Atlas (`tracepilot.users`).
  - Password changes re-hash the password, clear the cookie, and invalidate previous JWT tokens via `passwordChangedAt`.
  - Temporary test accounts were deleted after verification.
- **Demo Isolation**: Demo Mode uses **ShopAPI** mock data and stays strictly separated from real MongoDB user accounts.
- **Security Audit**: Resolved all 4 backend advisories cleanly without `npm audit fix --force` (`mongoose` upgraded to `^9.13.6` and `minimatch` overridden to `^11.0.21`). Both `server/` and `client/` report **`0 vulnerabilities`**.
- **Phase 3 (Next)**: Real project management, API keys, `@tracepilot/express` middleware SDK, and live telemetry ingestion (*not started yet*).
