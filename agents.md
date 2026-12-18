# IETP Group 74 — Agent Playbook

> **Put this file in the project root** (rename to `CLAUDE.md` or `AGENTS.md` if your agent reads that automatically).
> It is the single source of truth for what to build, how it must look, and in what order.

---

## 0. How the agent must use this file

You are an AI coding agent working inside this repository. Follow this protocol exactly.

1. **Read this entire file before writing any code.** Then reply with a short summary (max 10 lines) of what you understood and list any questions.
2. **Work on exactly one phase at a time.** The human will say `Start Phase N`. Do not begin another phase on your own, and do not "get ahead".
3. **Inside a phase, work in small steps.** After each step run the code or tests and look at the real output. Never claim something works without running it.
4. **At the end of every phase:**
   - run all tests and the app,
   - update `docs/PROGRESS.md` (create it in Phase 1) with: phase name, date, what was done, files created/changed, how it was verified, open issues, `TODO-CONFIRM` items found,
   - print a **Phase Report** (what was built, how to verify it by hand in 3–6 steps, what is left),
   - **STOP and wait** for the human to say `Start Phase N+1`.
5. **Ask instead of guessing** when something is ambiguous. Record decisions in `docs/DECISIONS.md`.
6. Mark every assumption or placeholder in code with `// ASSUMPTION:` or `// TODO-CONFIRM:` so they can be found with grep and closed later.
7. Keep your explanations short and concrete. The human is a student who must be able to explain every file at the final defence, so prefer clear code over clever code and add brief comments explaining **why**.

### Commands the human may use

| Command | Meaning |
|---|---|
| `Start Phase N` | Do exactly Phase N from this file, then stop. |
| `Redo Phase N step X` | Fix or redo one step of a phase. |
| `Explain <file>` | Explain the file to a second-year student and list 5 examiner questions with short answers. |
| `Review` | Review the current diff like a strict reviewer (secrets, dead code, hard-coded values, missing tests). Report first, fix only what is approved. |
| `Status` | Show what is done, what is next, and open `TODO-CONFIRM` items. |

---

## 1. Project context

**Project:** Smart Electricity-Free Water Pump (Hydro-Cycling Pressure Loop™), IETP Group 74, Ethiopia.

A mechanical pump uses flowing stream water and trapped air in PVC chambers to lift water to a farm. The pumping mechanism needs no electricity. A small **monitoring unit** does need power: an **ESP32 DevKit V1** on a 5 V solar/battery pack reads:

- a **YF-S201 water-flow sensor** (pulse counting, GPIO 27),
- a **0–1.2 MPa pressure transducer** (analog input, GPIO 34, through a 10 kΩ/20 kΩ voltage divider),

and sends the readings over Wi-Fi.

### What we (software) build — the only scope of this file

1. **Hydraulic pipe-sizing calculator** (web page).
2. **Live water-flow and chamber-pressure dashboard** (web page).
3. **Backend** that receives ESP32 readings, validates and stores them, tracks device online/offline state, and pushes live updates to the dashboard.

The **ESP32 firmware belongs to the Electrical team.** We only define and document the data contract they must follow.

### Architecture

```
ESP32 --(HTTP POST /api/telemetry, Wi-Fi)--> Node/Express backend
                                              |-- validates, stores (MongoDB or in-memory)
                                              |-- Socket.IO --> React dashboard (live)
                                              '-- REST (history, latest, status) --> React dashboard
React calculator: runs fully in the browser, no backend needed.
```

React never talks to the ESP32 or to the database directly.

### Who the users are

A **farmer or system operator** on a **phone**, often with a weak connection, who wants to know in two seconds: *is water coming out, and is the pump healthy?* Plus an **advisor/examiner** on a laptop who wants to see clear engineering reasoning.

---

## 2. Non-negotiable rules

1. A sensor that is disconnected or invalid is **never shown as zero**. Sensor health is a separate field from the value.
2. Thresholds, units, time zone, calibration constants, device IDs and server URLs are **configuration**, never magic numbers inside logic or components.
3. **Secrets** (`MONGODB_URI`, `DEVICE_API_KEY`, `ADMIN_KEY`) exist only in `backend/.env`. Provide `.env.example` with fake values. `.env` must be in `.gitignore`. Nothing secret in frontend code.
4. Every incoming reading is **validated** on the backend.
5. Calculator results are **preliminary**. They are labelled as such in the UI and in code comments.
6. Server time is authoritative. The ESP32 has no real-time clock.
7. Keep functions small and pure where possible. Business logic (status derivation, hydraulics, validation) lives in plain JS modules with unit tests, not inside React components or route handlers.
8. No dependencies outside the stack below without asking.
9. No Kubernetes, microservices, auth providers, ML or large cloud infrastructure. This is a prototype.
10. The pressure threshold (0.30 bar), its meaning (gauge vs absolute) and the sensor calibration are **unconfirmed** with the Electrical team. Make them configurable and mark them `TODO-CONFIRM`.

---

## 3. Stack and repository layout

| Area | Technology |
|---|---|
| Frontend | React + Vite (JavaScript), react-router-dom, Recharts, socket.io-client |
| Backend | Node.js (LTS), Express, Socket.IO, Mongoose/MongoDB, dotenv, cors, helmet, express-rate-limit |
| Tests | Vitest + React Testing Library (frontend), `node:test` or Jest + supertest (backend) |
| Styling | Plain CSS with design tokens (`src/styles/tokens.css`). No UI framework. |

```
/backend
  src/{config,models,controllers,routes,services,sockets,middleware,utils}
  src/server.js
  tests/{unit,integration}
  .env.example
/frontend
  src/{components,pages,hooks,services,utils,styles}
  .env.example
/docs
  API_CONTRACT.md  ESP32_CONTRACT.md  DECISIONS.md  PROGRESS.md  TEST_LOG.md  HARDWARE_TEST_PLAN.md
  report-material/
/tools
  simulator.js  smoke.js
README.md
```

### Environment variables (backend)

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `5000` | HTTP port |
| `MONGODB_URI` | *(empty)* | If empty, the in-memory store is used |
| `DEVICE_API_KEY` | *(required)* | Secret the ESP32 sends in `x-api-key` |
| `ADMIN_KEY` | *(required)* | Protects debug endpoints |
| `DEVICE_ID` | `IETP-G74-ESP32` | Comma-separated list of accepted device IDs |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origin (CORS and Socket.IO) |
| `LOW_PRESSURE_BAR` | `0.30` | Low-pressure level — `TODO-CONFIRM` |
| `DEVICE_OFFLINE_SECONDS` | `30` | Seconds without data before device counts as offline |
| `MAX_FLOW_LPM` | `100` | Sanity limit for flow values |
| `ACCEPT_NUMERIC_STRINGS` | `false` | Tolerate `"18.5"` instead of `18.5` |

### Environment variables (frontend)

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | Backend base URL |
| `VITE_TIMEZONE` | `Africa/Addis_Ababa` | Display time zone |

---

## 4. Design system (applies to every page)

The product must look **calm, trustworthy and technical** — like a good instrument panel — and be readable outdoors on a phone.

### 4.1 Colour tokens (`src/styles/tokens.css`)

```css
:root {
  /* brand */
  --color-primary:       #12355B;   /* deep blue: header, headings, pressure line */
  --color-accent:        #0E7C86;   /* teal: links, flow line, focus ring accents */
  /* surfaces */
  --color-bg:            #F5F8FB;   /* page background */
  --color-surface:       #FFFFFF;   /* cards */
  --color-border:        #D9E2EC;
  --color-text:          #1F2933;
  --color-text-muted:    #52606D;
  /* status (each has a strong colour and a soft background) */
  --status-normal:       #1B8A5A;   --status-normal-bg:  #E3F6EC;
  --status-low:          #C62828;   --status-low-bg:     #FDE8E8;
  --status-fault:        #6B3FA0;   --status-fault-bg:   #F0E8FA;
  --status-offline:      #616E7C;   --status-offline-bg: #EDF0F3;
  --status-warning:      #B7791F;   --status-warning-bg: #FFF4D6;
  /* charts */
  --chart-flow:          #0E7C86;
  --chart-pressure:      #12355B;
  --chart-threshold:     #C62828;   /* dashed */
  --chart-grid:          #E4EAF0;
  /* geometry */
  --radius-card: 14px;  --radius-control: 10px;
  --shadow-card: 0 1px 2px rgba(18,53,91,.06), 0 4px 14px rgba(18,53,91,.06);
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 48px;
}
```

Colour is **never the only signal**: every status also has a text label and an icon/shape.

### 4.2 Typography

- Font stack: `Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` (no external font required; system fallback must look fine).
- Sizes: page title 28 px / 22 px mobile, section title 18 px, body 16 px, helper text 14 px, **metric value 56 px (desktop) / 44 px (mobile), bold, tabular numerals** (`font-variant-numeric: tabular-nums`), metric unit 18 px muted.
- Line-height 1.5 for text, 1.1 for metric values.

### 4.3 Layout and spacing

- Max content width 1200 px, centred, horizontal padding 24 px (16 px on mobile).
- Cards: white surface, 1 px border, 14 px radius, soft shadow, 20–24 px inner padding.
- Grid gap 16 px (mobile) / 24 px (desktop).
- Breakpoints: **mobile < 640 px**, **tablet 640–1023 px**, **desktop ≥ 1024 px**.
- Minimum touch target 44 × 44 px. Visible focus ring: 3 px `--color-accent` outline with 2 px offset.

### 4.4 Shared components

| Component | Look |
|---|---|
| `AppHeader` | Deep-blue bar, white text. Left: small water-drop logo (inline SVG) + "Hydro-Cycling Monitor". Right: nav links "Dashboard" and "Calculator" (active link has a 3 px teal underline). On mobile the nav becomes a 2-item segmented control under the title. |
| `Card` | White surface as in 4.3, optional title row (18 px semibold) and optional right-aligned action. |
| `StatusPill` | Rounded pill, soft background + strong text + small icon (check, arrow-down, plug-off, wifi-off). |
| `Banner` | Full-width rounded rectangle, soft background, 4 px strong-colour left border, icon + bold title + one sentence of detail. |
| `Button` | Primary: deep blue fill, white text. Secondary: white with blue border. 44 px height, 10 px radius. Disabled: 50 % opacity and `aria-disabled`. |
| `Skeleton` | Soft grey animated block for loading states (respect `prefers-reduced-motion`). |
| `EmptyState` | Centred muted icon, one-line title, one-line help text. |
| `ErrorState` | Red-tinted card, message in plain language, **Retry** button. |

### 4.5 Icons

Inline SVG only (no icon library). Needed: drop (logo), gauge, flow, check-circle, arrow-down-circle (low pressure), plug-off (sensor disconnected), wifi-off (offline), refresh, chevron, info, warning-triangle.

### 4.6 Accessibility

- Contrast at least 4.5:1 for text.
- Status banner has `role="status"` and `aria-live="polite"`.
- Every input has a `<label>`; errors are linked with `aria-describedby`.
- Charts have a text summary above them ("Flow between 16.1 and 19.8 L/min in the last 5 minutes").
- Everything is keyboard operable.

---

## 5. Page specifications

### 5.1 Dashboard page (`/`)

**Purpose:** answer in two seconds — *how much water is being delivered?* and *is the pressure healthy?*

#### Desktop layout (≥ 1024 px)

```
+----------------------------------------------------------------------------------+
| (drop) Hydro-Cycling Monitor                           [Dashboard]  Calculator   |  <- AppHeader (deep blue)
+----------------------------------------------------------------------------------+
|  (●) DEVICE ONLINE      Last updated 10:25:00 · 3 s ago        Server: connected |  <- ConnectionBar
+----------------------------------------------------------------------------------+
| [✓] NORMAL — Pump readings are within the expected range.                        |  <- StatusBanner (green)
+---------------------------------------+------------------------------------------+
|  WATER FLOW RATE                      |  CHAMBER PRESSURE                        |
|                                       |                                          |
|   18.5  L/min                         |   0.42  bar                              |  <- MetricCards, 56px numbers
|   ▲ +0.4 vs 1 min ago                 |   ▼ -0.02 vs 1 min ago                   |
|   min 16.1 · max 19.8 (last 5 min)    |   Low-pressure level: 0.30 bar           |
+---------------------------------------+------------------------------------------+
|  FLOW HISTORY            [5 min][1 h][24 h]                                      |
|  (line chart, teal, area softly shaded, y-axis L/min, x-axis local time)         |
+----------------------------------------------------------------------------------+
|  PRESSURE HISTORY        [5 min][1 h][24 h]                                      |
|  (line chart, deep blue, dashed red horizontal line at 0.30 bar labelled         |
|   "Low-pressure level 0.30 bar")                                                 |
+---------------------------------------+------------------------------------------+
|  DEVICE INFO                          |  DEVICE HEALTH (added in Phase 6)        |
|  Device ID  IETP-G74-ESP32            |  Readings last hour   1 782              |
|  Wi-Fi      -61 dBm (Good)            |  Rejected readings    0                  |
|  Uptime     1 h 02 min                |  Device restarts      0                  |
|  Session    312 readings              |  Wi-Fi trend (sparkline)                 |
+---------------------------------------+------------------------------------------+
| About this dashboard ▾   (units, colour meanings)      Server: http://…:5000     |  <- footer
+----------------------------------------------------------------------------------+
```

#### Tablet (640–1023 px)
Same order. The two metric cards stay side by side; the two charts are full width; the two info cards stack.

#### Mobile (< 640 px) — design this first

```
+--------------------------------+
| (drop) Hydro-Cycling Monitor   |
| [ Dashboard | Calculator ]     |
+--------------------------------+
| (●) ONLINE · updated 3 s ago   |
+--------------------------------+
| [✓] NORMAL                     |
| Readings within expected range |
+--------------------------------+
| WATER FLOW RATE                |
|  18.5 L/min                    |
+--------------------------------+
| CHAMBER PRESSURE               |
|  0.42 bar                      |
|  Low-pressure level 0.30 bar   |
+--------------------------------+
| FLOW HISTORY  [5m][1h][24h]    |
| (chart, 200 px high)           |
+--------------------------------+
| PRESSURE HISTORY [5m][1h][24h] |
| (chart, 200 px high)           |
+--------------------------------+
| Device info ▾  (collapsible)   |
| Device health ▾ (collapsible)  |
+--------------------------------+
```

On mobile the two metric numbers are **above the fold** along with the status banner.

#### Components in detail

**ConnectionBar**
- Left: `●` green + "DEVICE ONLINE", or grey `●` + "DEVICE OFFLINE" (after `DEVICE_OFFLINE_SECONDS` without data).
- Centre: "Last updated 10:25:00 · 3 s ago" where the "x s ago" part ticks every second (client-side). Time formatted in `VITE_TIMEZONE`.
- Right: "Server: connected" (green) or "Reconnecting to server…" (amber, with spinner). **This is the browser↔backend connection and is different from the device being offline.**

**StatusBanner** — computed by the pure function `deriveSystemStatus(reading, status, thresholds)`; priority order:

| Priority | State | Condition | Colour | Title | Detail sentence |
|---|---|---|---|---|---|
| 1 | `OFFLINE` | `status.deviceOnline === false` | grey | "Device offline" | "No data for 45 s. Last reading 10:24:15." |
| 2 | `SENSOR_FAULT` | any of `flowSensorOk`, `pressureSensorOk` is `false` | purple | "Sensor fault" | "Pressure sensor not responding. Check the cable." (names which sensor) |
| 3 | `LOW_PRESSURE` | `pressure < lowPressureBar` | red | "Low pressure" | "Chamber pressure 0.24 bar is below 0.30 bar. Inspect the pump chamber and connections." |
| 4 | `NORMAL` | otherwise | green | "Normal" | "Readings are within the expected range." |
| — | `NO_DATA` | no reading received yet | grey | "Waiting for data" | "No reading received yet." |

**MetricCard (Flow, Pressure)**
- Title in small caps muted ("WATER FLOW RATE").
- Value: 56 px bold, unit beside it in 18 px muted. Flow 1 decimal, pressure 2 decimals.
- Under value: trend line "▲ +0.4 vs 1 min ago" (neutral colour, not red/green — a change is not good or bad by itself) and "min / max over the selected range".
- Pressure card also shows "Low-pressure level: 0.30 bar".
- **Value colour:** normal text colour. Pressure value turns `--status-low` when below the threshold.
- **Faulty sensor:** replace the number with a plug-off icon and the text **"Sensor disconnected"** (24 px, purple) and a muted line "Last valid value: 0.42 bar at 10:21:08". **Never 0.**
- **Offline device:** keep the last values but grey them and add "Last known value".
- **Loading:** skeleton block. **No data yet:** "—".

**Charts (Recharts `LineChart`)**
- Height 280 px desktop, 200 px mobile; responsive width.
- Range selector: segmented control **5 min / 1 h / 24 h** (default 5 min). Changing it reloads `/history` with `from`/`to`.
- X axis: local time (`HH:mm`, or `HH:mm:ss` for 5 min). Y axis starts at a sensible value (flow: 0; pressure: 0) with units in the axis label.
- Line 2 px, no dots (dots appear on hover), soft gradient fill under flow line.
- Tooltip: time, value + unit, and "Sensor fault" for null points.
- **Null values create gaps** (`connectNulls={false}`).
- Pressure chart has a **dashed red horizontal `ReferenceLine`** at the threshold with a small label.
- Downsample (e.g. min/max or LTTB) when > 600 points.
- Text summary above each chart for screen readers.
- Empty state: "No readings in this time range."

**DeviceInfo card** — Device ID, Wi-Fi RSSI with a word (Excellent ≥ −55, Good −56…−67, Fair −68…−75, Weak < −75), uptime formatted `1 h 02 min`, readings this session.

**DeviceHealth card (Phase 6)** — last seen, readings in the last hour, rejected readings count, device restarts, RSSI sparkline.

**Demo mode** — a small toggle in the footer. When on, a sticky badge **"SIMULATED DATA"** (amber) appears at the top of the page and the app generates fake readings locally. It must be impossible to mistake demo data for real data.

**Footer** — "About this dashboard" expandable section explaining: flow in L/min, pressure in bar (1 MPa = 10 bar), meaning of each status colour, and the note "Pressure readings are gauge pressure (to be confirmed)". Shows the backend URL in use.

#### States the page must handle

| Situation | What the user sees |
|---|---|
| First load | Skeletons in cards and charts |
| Backend unreachable | ErrorState card "Cannot reach the server" + Retry; banner grey; Demo mode toggle highlighted |
| Backend reachable, no readings yet | Banner "Waiting for data", cards show "—" |
| Normal | Green banner, live updates |
| Low pressure | Red banner, red pressure value, chart crosses the dashed line |
| Flow or pressure sensor fault | Purple banner, affected card shows "Sensor disconnected", chart gap |
| Device offline | Grey banner, values greyed, "Last known value" |
| Browser socket drops | Amber "Reconnecting to server…", automatic recovery and history re-sync |

---

### 5.2 Calculator page (`/calculator`)

**Purpose:** turn site conditions into a **preliminary** PVC pipe recommendation and **explain why**. It runs entirely in the browser.

#### Desktop layout (two columns)

```
+----------------------------------------------------------------------------------+
| (drop) Hydro-Cycling Monitor                            Dashboard  [Calculator]  |
+----------------------------------------------------------------------------------+
| [i] Preliminary estimate. Must be reviewed by the Civil Engineering team         |
|     before construction.                                                         |  <- permanent amber banner
+----------------------------------+-----------------------------------------------+
| 1  FLOW AND LIFT                 |  RECOMMENDATION                               |
|  Target flow rate     [ 20  ] L/min |  +-----------------------------------------+ |
|  Static elevation head[ 5   ] m     |  |  Recommended pipe                       | |
|  Target velocity      [ 1.0 ] m/s   |  |   32 mm PVC (internal Ø 26.0 mm)        | |
|  Stream depth         [ 0.5 ] m     |  |  Velocity 0.63 m/s  · Total head 5.4 m  | |
|                                  |  |  ≈ 0.53 bar required                     | |
| 2  PIPE AND FITTINGS             |  +-----------------------------------------+ |
|  Pipe length          [ 20  ] m  |  WARNINGS (if any, amber cards)               |
|  90° elbows  [ 3 ]  K [ 0.9 ]    |  ⚠ Velocity below 0.6 m/s: sediment risk      |
|  Valves      [ 1 ]  K [ 0.2 ]    |                                               |
|  Tees        [ 0 ]  K [ 1.8 ]    |  WHY THIS SIZE (plain language, 2–3 sentences)|
|                                  |                                               |
| ▸ Advanced                       |  COMPARISON                                   |
|   Roughness [0.0015] mm          |  Size   ID    V     hf    Htotal  P   Note    |
|                                  |  25 mm  20.4  1.06  …     …       …   too small|
| [ Reset ]   [ Calculate ]        |  ►32 mm 26.0  0.63  …     …       …   PREFERRED|
|                                  |  40 mm  32.6  0.40  …     …       …   larger  |
|                                  |                                               |
|                                  |  ▾ Show calculation steps                     |
|                                  |   Step 1 Unit conversion …                    |
|                                  |   …                                           |
|                                  |  [ Copy results ]  [ Print ]                  |
+----------------------------------+-----------------------------------------------+
```

(The numbers above only illustrate the layout; real numbers come from the calculation module.)

#### Mobile
Single column: banner → inputs (section 1, section 2, collapsed Advanced) → sticky bottom **Calculate** button → results (summary card, warnings, explanation, comparison table that scrolls horizontally inside its own container, steps accordion).

#### Input fields

| Field | Unit | Default | Allowed | Notes |
|---|---|---|---|---|
| Target flow rate Q | L/min | 20 | > 0, ≤ 1000 | |
| Static elevation head H | m | 5 | ≥ 0, ≤ 200 | Vertical lift |
| Pipe length L | m | 20 | > 0, ≤ 10 000 | |
| Target velocity V | m/s | 1.0 | 0.5 – 2.5 | Warn outside 0.6 – 1.5 |
| Stream depth | m | 0.5 | > 0 | **No formula** — recorded only (see below) |
| 90° elbows (count + K) | – | 0 / 0.9 | count ≥ 0 | K `TODO-CONFIRM` |
| Valves (count + K) | – | 0 / 0.2 | count ≥ 0 | K `TODO-CONFIRM` |
| Tees (count + K) | – | 0 / 1.8 | count ≥ 0 | K `TODO-CONFIRM` |
| Pipe roughness e (Advanced) | mm | 0.0015 | > 0 | PVC |

Each input shows: label above, unit as a suffix inside the field, helper text below (14 px muted), inline error text in red with an icon (linked via `aria-describedby`). Invalid or empty fields **block the calculation** and the Calculate button explains why. Results recalculate when **Calculate** is pressed (not on every keystroke) and the result panel keeps the inputs that produced it visible ("Based on: Q 20 L/min, H 5 m …").

**Stream depth note** (visible under the field): *"Stream depth is recorded for the design file. How it affects the pump model must be defined by the Civil Engineering team."* Leave a clearly marked extension point in code. **Do not invent a formula.**

#### Result panel

1. **Summary card** — recommended nominal size + internal diameter (large), actual velocity, total head, equivalent pressure in bar.
2. **Warnings** — each an amber card with icon: low/high velocity, total head ≫ static head (likely undersized), Reynolds number in transition zone (2000–4000), no standard size large enough, very long pipe, inputs near/outside validated range.
3. **Why this size** — 2–3 sentences generated from the numbers, e.g. *"For 20 L/min at about 1 m/s the ideal internal diameter is 20.6 mm. The smallest standard PVC pipe with at least that internal diameter is 32 mm (26.0 mm inside)…"*
4. **Comparison table** — three rows (next size down, recommended, next size up). Columns: nominal size, internal Ø (mm), velocity (m/s), Reynolds number, friction head loss (m), minor losses (m), total head (m), pressure (bar), note. Preferred row highlighted (soft teal background, bold). Horizontal scroll on mobile.
5. **Calculation steps** — accordion "Show calculation steps": each step shows *name → formula → numbers substituted → result with units*.
6. **Actions** — *Copy results* (plain text for the report) and *Print* (print stylesheet: hide header/buttons, black on white, include inputs + steps).

---

### 5.3 App shell

- Routes: `/` Dashboard, `/calculator` Calculator, `/dev` hidden developer page (Phase 6, not linked), `*` friendly 404 with link back.
- Page `<title>` per route ("Dashboard – Hydro-Cycling Monitor").
- Favicon: simple drop.
- No login. No settings page. Keep it simple.

---

## 6. Data contract (single source of truth; also written to `docs/API_CONTRACT.md` in Phase 1)

### 6.1 Reading shape

```json
{
  "deviceId": "IETP-G74-ESP32",
  "flowRate": 18.5,
  "pressure": 0.42,
  "flowSensorOk": true,
  "pressureSensorOk": true,
  "uptimeSec": 3600,
  "wifiRssi": -61,
  "deviceTime": "2026-12-15T10:30:00Z",
  "receivedAt": "2026-12-18T10:30:00.000Z"
}
```

- `flowRate` — litres per minute, `≥ 0`, **`null` if the flow sensor is invalid**.
- `pressure` — bar (gauge), `0 – 12`, **`null` if the pressure sensor is invalid**. (1 MPa = 10 bar; sensor range 0–1.2 MPa = 0–12 bar.)
- If a sensor flag is `false`, its value **must** be `null`.
- `deviceTime` — optional, never trusted. `receivedAt` — server time, authoritative, ISO 8601 UTC.
- ESP32 sends only `deviceId, flowRate, pressure, flowSensorOk, pressureSensorOk` (+ optional `uptimeSec`, `wifiRssi`, `deviceTime`).

### 6.2 Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | none | `{status:"ok", uptimeSec}` |
| `POST` | `/api/telemetry` | `x-api-key` | Device posts a reading. `201 {ok:true}`, `400 {ok:false, errors:[…]}`, `401`, `429`. |
| `GET` | `/api/telemetry/latest` | none | Newest reading, `404` if none yet |
| `GET` | `/api/telemetry/history?from=&to=&limit=` | none | Array, **oldest first**. Default last 200, max 2000. |
| `GET` | `/api/system/status` | none | `{deviceOnline, lastSeenAt, secondsSinceLastReading, thresholds:{lowPressureBar}}` |
| `GET` | `/api/telemetry/raw-log?limit=50` | `ADMIN_KEY` | Last raw payloads and validation results (Phase 6) |

### 6.3 Socket.IO (server → browser)

| Event | Payload |
|---|---|
| `telemetry:new` | one reading |
| `status:update` | same shape as `/api/system/status` |

On connection the server immediately sends the latest reading and the current status.

### 6.4 Validation rules (backend)

| Check | Result |
|---|---|
| Body missing / not an object | 400 |
| `deviceId` missing or not in `DEVICE_ID` list | 400 |
| `flowRate` not a finite number, `< 0`, or `> MAX_FLOW_LPM` (when not null) | 400 |
| `pressure` not a finite number, `< 0` or `> 12` (when not null) | 400 |
| `flowSensorOk` / `pressureSensorOk` missing or not boolean | 400 |
| A flag is `false` but its value is not `null` | 400 |
| `deviceTime` present but invalid | ignored (never trusted) |
| Wrong/missing `x-api-key` | 401 |

---

## 7. Phases

> Remember the protocol in section 0: one phase at a time, run everything, update `docs/PROGRESS.md`, print the Phase Report, **stop**.

---

### Phase 1 — Repository, scaffolding and documents

**Goal:** a clean structure, running empty apps, and the documents other people will read.

**Tasks**
1. Create the layout from section 3, root `README.md` (install, env vars, how to start backend, frontend and simulator), and a root `.gitignore` (`node_modules`, `.env`, `dist`, OS files).
2. **Backend:** `npm init`; install `express cors helmet dotenv socket.io mongoose express-rate-limit`. `src/server.js` starts Express, attaches Socket.IO to the same HTTP server, exposes `GET /api/health`. Central config in `src/config/env.js` (defaults from section 3, clear error for missing required values). Provide `backend/.env.example`.
3. **Frontend:** create with Vite (React); install `react-router-dom recharts socket.io-client`; dev: `vitest @testing-library/react @testing-library/jest-dom jsdom`. Build `AppHeader`, routes `/` and `/calculator` with placeholder pages, 404 page. Create `src/styles/tokens.css` exactly as in section 4.1 and a base stylesheet (typography, layout helpers, `Card`, `Button`, `Banner`, `StatusPill`, `Skeleton`, `EmptyState`, `ErrorState`). Add `frontend/.env.example`.
4. Write `docs/API_CONTRACT.md` from section 6 (with example requests/responses and the validation table).
5. Write `docs/ESP32_CONTRACT.md` — a plain-language page for the Electrical team: send interval (default every 2 s), URL and headers, payload, what to send when a sensor looks disconnected (`null` + flag `false`), Wi-Fi retry behaviour, a short Arduino/ESP32 `HTTPClient` + `ArduinoJson` example, and this list at the end:
   - Is 0.30 bar gauge or absolute pressure?
   - What is the transducer's output-voltage range and transfer function?
   - What is the YF-S201 calibration (pulses per litre) after testing?
   - What does the voltage divider output at full scale (must be ≤ 3.3 V)?
   - How is a disconnected sensor detected?
6. Create `docs/DECISIONS.md`, `docs/PROGRESS.md`, `docs/TEST_LOG.md` (empty table template).

**Do not** implement telemetry logic or real pages yet.

**Acceptance criteria**
- `npm run dev` works in both `/backend` and `/frontend`; `GET /api/health` returns `{status:"ok"}`.
- The app shell renders the header, navigation works, 404 works, tokens are applied.
- `npm test` runs (one trivial test) in the frontend.
- The three docs exist and are readable.

---

### Phase 2 — Backend telemetry pipeline

**Goal:** every reading follows the same path: authenticate → validate → store → broadcast.

**Tasks**
1. `src/models/Telemetry.js` (Mongoose) with the fields from 6.1 plus indexed `receivedAt`; document the retention (e.g. 30-day TTL index).
2. `src/services/telemetryStore.js` with `save()`, `latest()`, `history({from,to,limit})`. Two implementations: MongoDB, and an **in-memory ring buffer (last 5000)** used automatically when `MONGODB_URI` is empty. Log which one is active at startup.
3. Middleware: `deviceAuth` (constant-time compare of `x-api-key`), rate limit on `POST /api/telemetry` (≈120/min per IP), JSON error handler, body size limit.
4. `src/utils/validateTelemetry.js` — **pure function** implementing section 6.4, returning a list of human-readable errors that name the field.
5. `telemetryController`: `POST /api/telemetry` (validate → stamp `receivedAt` → save → update in-memory `deviceState` → emit `telemetry:new` → `201`), `GET /latest` (404 if none), `GET /history` (validate/clamp query, oldest first), `GET /api/system/status`.
6. `deviceMonitor` service: every 5 s, compute online/offline from `DEVICE_OFFLINE_SECONDS`; emit `status:update` on every change and every 10 s.
7. `sockets/telemetrySocket.js`: on connect, send the latest reading and status.
8. Tests (supertest + unit): valid reading → 201; missing/wrong key → 401; negative flow → 400; pressure 15 → 400; flag false with non-null value → 400; history order and limit; latest returns newest; status flips to offline after the timeout (injectable clock). Unit tests for `validateTelemetry`.

**Acceptance criteria**
- `npm test` all green.
- A `curl` POST with a valid reading returns 201 and appears in `/latest` and `/history`.
- A `curl` POST with an invalid reading returns 400 listing the errors.
- With the in-memory store the app works with no database installed.

---

### Phase 3 — ESP32 simulator

**Goal:** test everything without hardware, and reproduce special situations on demand.

**Tasks** — `tools/simulator.js` (Node, built-in `fetch`, no extra dependencies):
1. Reads `BACKEND_URL` (default `http://localhost:5000`), `DEVICE_API_KEY`, `DEVICE_ID` from env or CLI flags.
2. Sends `POST /api/telemetry` every 2 s (`--interval` to change) using the exact contract payload.
3. Scenarios via `--scenario`:

| Scenario | Behaviour |
|---|---|
| `normal` | Flow ≈ 18 ± 2 L/min, pressure ≈ 0.45 ± 0.05 bar, small noise |
| `low-pressure` | Normal → pressure ramps below 0.30 over ~20 s → stays low ~30 s → recovers above 0.35 → loops |
| `flapping` | Pressure oscillates between 0.28 and 0.32 |
| `flow-sensor-fault` | `flowSensorOk=false`, `flowRate=null` for ~30 s, then healthy |
| `pressure-sensor-fault` | Same for pressure |
| `offline` | Stops sending for 60 s, then resumes |
| `invalid` | Sometimes sends malformed payloads (negative flow, strings, wrong key) |

4. One console line per request (time, scenario, payload summary, HTTP status). If the backend is down: log and retry, never crash.
5. npm scripts: `sim:normal`, `sim:low`, `sim:flap`, `sim:fault`, `sim:offline`, `sim:invalid`. Document in README.

**Acceptance criteria**
- `sim:normal`: `GET /api/telemetry/latest` changes between calls.
- `sim:invalid`: backend returns 400/401 and keeps running.
- `sim:fault`: stored readings have `null` value and flag `false`.

---

### Phase 4 — Live dashboard

**Goal:** build the page described in **section 5.1**, exactly.

**Tasks**
1. `src/services/api.js` (fetch wrappers with timeout and clear errors, reads `VITE_API_URL`) and `src/services/socket.js` (single shared `socket.io-client` instance, auto-reconnect).
2. `src/utils/status.js` with `deriveSystemStatus` (priority table in 5.1) and `src/utils/format.js` (number, time-in-time-zone, "x s ago", uptime, RSSI label).
3. Hook `useTelemetry(range)`: loads `/history` on mount and when the range changes; subscribes to `telemetry:new` and `status:update`; keeps a capped array (max 2000); sorts by `receivedAt` and drops duplicates; cleans up listeners on unmount; exposes `{latest, history, status, serverConnection, loading, error, retry}`. Re-syncs history after a socket reconnect.
4. Components, one file each: `ConnectionBar`, `StatusBanner`, `MetricCard` (used as `FlowCard` and `PressureCard`), `FlowChart`, `PressureChart`, `RangeSelector`, `DeviceInfo`, `ErrorState` usage, `DemoModeToggle` + `SimulatedBadge`.
5. Follow section 5.1 for layout, states, copy text, sizes and colours at all three breakpoints. Throttle chart re-renders to at most 1/second while updating cards immediately.
6. Demo mode: local fake readings when the backend is unreachable, with the prominent **SIMULATED DATA** badge.
7. Tests: `deriveSystemStatus` (every state and the priority order); cards show "Sensor disconnected" (never 0) for faulty flags; `useTelemetry` handles a `telemetry:new` event and respects the cap; formatting helpers.

**Acceptance criteria** (backend + simulator running; describe how each was checked)
- `sim:normal`: cards and charts update live without a page refresh.
- `sim:low`: banner turns red below 0.30, pressure value turns red, the chart crosses the dashed line.
- `sim:fault`: card shows "Sensor disconnected", chart shows a gap, banner purple.
- `sim:offline`: badge turns offline after the timeout, grey banner, "Last known value"; recovers when data resumes.
- Stopping the backend shows the amber "Reconnecting to server…" and recovers by itself.
- At 390 px width nothing overflows; both metrics and the status banner are visible without scrolling.

---

### Phase 5 — Pipe-sizing calculator

**Goal:** build the page described in **section 5.2**, with the maths in a pure module.

**Architecture**
- `frontend/src/utils/hydraulicConstants.js` — constants with a one-line source comment each (g = 9.81 m/s², ν = 1.004e-6 m²/s at ~20 °C, ρ·g for head→bar, default K values).
- `frontend/src/utils/pvcSizes.js` — configurable table of standard PVC sizes.
- `frontend/src/utils/hydraulicCalculations.js` — **pure, no React**. The page only collects inputs and renders results.

**Maths reference**

| Step | Formula |
|---|---|
| Discharge | `Q[m³/s] = Q[L/min] / 60000` |
| Ideal internal diameter | `D = sqrt(4Q / (π V))` |
| Actual velocity | `V = 4Q / (π D²)` |
| Reynolds number | `Re = V·D / ν` |
| Friction factor | `f = 64 / Re` if `Re < 2000`; otherwise Swamee–Jain `f = 0.25 / [log10( e/(3.7 D) + 5.74 / Re^0.9 )]²` |
| Friction head loss (Darcy–Weisbach) | `hf = f · (L/D) · V² / (2g)` |
| Minor losses | `hm = (ΣK) · V² / (2g)` |
| Total head | `H_total = H_static + hf + hm` |
| Pressure equivalent | `P[bar] = 0.0980665 × H[m of water]` |

**Hand check (must be a test):** `Q = 20 L/min`, `V = 1 m/s` → `D ≈ 20.6 mm` (tolerance 0.1 mm).

**PVC size table (starting values — every row `TODO-CONFIRM` against the local supplier catalogue; internal diameter depends on wall thickness / pressure class)**

| Nominal OD (mm) | Wall (mm) | Internal Ø (mm) |
|---|---|---|
| 20 | 1.9 | 16.2 |
| 25 | 2.3 | 20.4 |
| 32 | 3.0 | 26.0 |
| 40 | 3.7 | 32.6 |
| 50 | 4.6 | 40.8 |
| 63 | 5.8 | 51.4 |
| 75 | 6.8 | 61.4 |
| 90 | 8.2 | 73.6 |

(Illustrative SDR 11 values. Keep them in the config file so the Civil team can correct them without touching logic.)

**Tasks**
1. Implement the calculation module returning an object with: `valid`, `errors`, `inputsEcho`, `steps[]` (each `{name, formula, substituted, result, unit}`), `candidates[]` (next size down, recommended, next size up, each with velocity, Re, regime, f, hf, hm, H_total, pressure), `recommended`, `warnings[]`, `explanation` (2–3 sentence string built from the numbers).
2. Selection: smallest standard size whose internal diameter ≥ ideal diameter. Handle "larger than the largest size" (no recommendation, clear warning) and "smaller than the smallest".
3. Warnings: velocity < 0.6 (sediment) or > 1.5 (erosion / water hammer), `H_total` much greater than `H_static` (e.g. losses > 30 % of static), Re in 2000–4000, no standard size, pipe length > 500 m, any input near the limits.
4. Build the page per 5.2: two columns on desktop, single column on mobile with a sticky Calculate button, permanent amber "Preliminary estimate" banner, stream-depth note, Copy results, Print stylesheet.
5. Tests (Vitest): hand check above; longer pipe ⇒ larger `hf`; larger diameter ⇒ lower velocity and `hf`; laminar case uses `64/Re` (tiny flow); invalid inputs return errors and never `NaN`; unit conversions (L/min→m³/s, metres→bar); selection picks the next size up and handles "too large"; one worked example computed **independently by hand in the test comments**.
6. Component tests: valid input shows results; invalid input shows inline errors and blocks calculation; warnings render.

**Acceptance criteria**
- All tests pass; the hand check passes.
- The page matches section 5.2 at desktop and mobile widths; keyboard-only use works; labels are linked to inputs.
- Print preview shows inputs, recommendation and steps on one clean page.
- List every `TODO-CONFIRM` created in this phase in `docs/PROGRESS.md` so the Civil team can close them.

---

### Phase 6 — Real ESP32 integration and device health

**Goal:** make the system robust to real hardware behaviour. Most problems here are networking, not code.

**Notes for the human (include in README):** during development run the backend on a laptop connected to the **same Wi-Fi** as the ESP32 (ESP32 needs **2.4 GHz**) and use the laptop's LAN IP, e.g. `http://192.168.1.20:5000`. Nothing above 3.3 V may be connected to an ESP32 GPIO — the Electrical team confirms wiring.

**Tasks**
1. `GET /api/telemetry/raw-log?limit=50` protected by `ADMIN_KEY`: last raw request bodies + validation result, in memory only, API key redacted.
2. `ACCEPT_NUMERIC_STRINGS` flag; validation messages always name the field.
3. **Duplicate / restart detection:** identical reading with the same `uptimeSec` ⇒ `200 {ok:true, duplicate:true}`, store nothing; `uptimeSec` going backwards ⇒ record a "device restarted" event and expose a restart counter via `/api/system/status`.
4. **Optional calibration (OFF by default):** if the device sends `rawFlowPulses` / `rawPressureVoltage`, convert with `PULSES_PER_LITRE`, `PRESSURE_V_MIN`, `PRESSURE_V_MAX`, `PRESSURE_MAX_BAR`. Formulas in one commented file with unit tests; placeholder values marked `TODO-CONFIRM`.
5. **Dashboard additions:** the Device Health card from 5.1 (last seen, readings in last hour, rejected count, restarts, RSSI sparkline) and a hidden `/dev` page (not linked) showing the last 20 raw messages received, socket state and latency between `receivedAt` and arrival in the browser.
6. Extend `docs/ESP32_CONTRACT.md` with a **bring-up procedure**: (1) network test with fixed values, (2) flow sensor only, (3) pressure sensor only, (4) both sensors, (5) low-pressure behaviour check on the dashboard.
7. README troubleshooting table (symptom → likely cause → fix): 401 wrong key; connection refused = wrong IP or firewall; ESP32 on a 5 GHz network; values always 0 = sensor wiring; device shows offline = send interval longer than the offline timeout; HTTPS page calling an HTTP backend is blocked by the browser.
8. Tests for duplicates, restarts, calibration conversions, raw-log redaction.

**Acceptance criteria**
- Tests pass; the dashboard still works with the simulator.
- A deliberately malformed payload appears in the raw-log with a clear error message.
- A real ESP32 (when available) posts a reading and it shows on the dashboard.

---

### Phase 7 — Testing, hardening, deployment and report evidence

**Tasks**
1. **Security review (prototype level):** no secrets in git history or frontend bundle (search for key patterns); helmet on; CORS restricted to `CLIENT_ORIGIN`; rate limits on write endpoints; body size limit; debug endpoint requires `ADMIN_KEY`; run `npm audit` and summarise. Report findings first, then fix.
2. **Testing:** `npm test` at the repo root runs everything; component tests for `StatusBanner` (all states), `MetricCard` (valid / null / faulty), Calculator page; accessibility pass with `jest-axe` on both pages (fix serious issues); `tools/smoke.js` end-to-end script (start backend in test mode, post normal / low-pressure / faulty readings, check API and status, exit non-zero on failure). Pre-fill `docs/TEST_LOG.md` (ID, test, scenario, expected, actual, pass/fail, date, evidence).
3. **Hardware test plan** `docs/HARDWARE_TEST_PLAN.md`: flow sensor vs measuring bucket (volume over fixed time vs reported litres, % error, 3 runs); pressure sensor vs reference gauge at 3+ points; Wi-Fi drop and recovery; ESP32 power cycle; sensor unplugged; low-pressure status on the dashboard.
4. **Deployment** (explain both in README):
   - **Option A (recommended for the demo):** everything on a laptop hotspot; exact steps, how to find the LAN IP, firewall note, `npm run build && npm run preview` for the frontend.
   - **Option B:** free tiers (Render/Railway/Fly for the backend, MongoDB Atlas free cluster, Vercel/Netlify for the frontend). List env vars and build commands. Note that free tiers may sleep (affects the ESP32 and the offline logic) and that an HTTPS page can only call an HTTPS backend.
5. **Performance:** history endpoint indexed and capped; dashboard stays smooth with 2000 points at a 2 s update rate for 10 minutes; a server restart does not break connected dashboards. Report the production bundle size and remove unused dependencies.
6. **Report material** in `docs/report-material/`: architecture diagram (Mermaid), sequence diagram ESP32 → backend → dashboard (Mermaid), API table, status-derivation rules and why faults are never shown as zero, calculator description (inputs, equations, assumptions, limitations), list of every `ASSUMPTION` / `TODO-CONFIRM` in the code (grep), limitations and future work (single device, prototype security, calibration status, low-pressure accuracy, internet dependency).
7. **Final walkthrough** of the demo script below, listing what to prepare for each step.

**Demo script**
1. Open the calculator, enter parameters, show the recommendation and the explanation.
2. Start the pump; show the ESP32 values appearing on the dashboard.
3. Show live charts updating and change the time range.
4. Create a controlled pressure drop; show the LOW PRESSURE status and the dashed threshold line.
5. Restore pressure; show the status return to NORMAL.
6. Unplug a sensor; show "Sensor disconnected" instead of zero.
7. Show history and the test results.

**Acceptance criteria**
- A teammate can clone the repo, follow the README and run the demo with the simulator in under 15 minutes.
- `docs/TEST_LOG.md` is filled with real results; report material exists.

---

## 8. Open questions to close with other teams (list in `docs/PROGRESS.md`)

| Team | Question | Why it matters |
|---|---|---|
| Electrical | Is 0.30 bar gauge or absolute pressure? | Meaning of the low-pressure level |
| Electrical | Transducer output range and transfer function? | Voltage → bar conversion |
| Electrical | Pulses per litre after calibration (YF-S201 nominal ≈ 450)? | Flow accuracy |
| Electrical | How is a disconnected sensor detected? | Sensor-fault logic |
| Electrical | Send interval and Wi-Fi network for the demo? | Offline timeout and deployment |
| Civil | Acceptable velocity range, fitting K values, PVC pressure class and internal diameters? | Calculator correctness |
| Civil | How should stream depth affect the recommendation? | Input listed in the proposal |
| Mechanical | Expected normal operating pressure and flow range? | Chart ranges and status levels |
| Supervisor | Is a cloud deployment required for the demo? | Deployment option |

> The pump's mechanical performance and the calculator's recommendations must be validated by the Mechanical and Civil teams. The software reports **measured** behaviour and must never imply that the pump is already proven to work.

---

## 9. Helper prompts for the human

Copy any of these into the agent when needed.

**When the agent says "done"**
> Prove it. Run the tests and the app, paste the exact commands and outputs, and list anything you did not verify. Do not say something works unless you ran it.

**Before presenting code**
> Explain `<file>` to a second-year student: what problem it solves, the data flow, the edge cases it handles, and 5 questions an examiner might ask about it, with short answers.

**When something breaks**
> Here is the error and the steps to reproduce. First list 3 hypotheses ranked by likelihood and how to test each. Then fix the most likely one with the smallest possible change and add a regression test.

**Scope check**
> List what is not built yet from my deliverables (calculator, dashboard, backend, report material). Propose the minimum remaining work to meet the acceptance criteria and mark anything optional.

**Before a commit**
> Review the diff like a strict reviewer. Check for secrets, `console.log`s, dead code, missing tests, unclear names, and any hard-coded threshold, unit or URL. Give me a list, then fix only what I approve.

**Turning Figma into code** (attach exports)
> The attached Figma frames override the layout details in section 5. Build the component structure first (names and props), wait for my OK, then implement each component to match spacing, colours and typography. Keep colours in `tokens.css`.

---

## 10. Progress-report evidence checklist

- Git log screenshot showing a commit per phase.
- Dashboard screenshots: normal, low pressure, sensor fault, offline, phone layout.
- Calculator screenshot with the worked example and the unit-test run.
- Backend test output and a `curl` example of a valid and an invalid reading.
- `docs/TEST_LOG.md` with real measured numbers (bucket test, reference-gauge comparison).
- A short list of what is complete, what uses simulated data, and what is still planned. Reports are stronger when they separate **completed** work from **planned** work.

---

**When you have read this file, reply with your summary and questions, then wait for `Start Phase 1`.**