# Phase Progress

## Phase 1 - Repository, Scaffolding and Documents

**Date:** 2026-12-18

**Done**
- Added backend and frontend environment examples and expanded root ignore rules.
- Added backend environment configuration and shared HTTP/Socket.IO server skeleton.
- Added Express helmet, CORS, JSON body limit, and `GET /api/health`.
- Added React Router app shell, placeholder dashboard/calculator routes, 404 route, design tokens, and base CSS.
- Added Vitest and Testing Library setup plus application-shell tests.
- Added API contract, ESP32 contract, decisions, test log, and README documentation.

**Files created or changed**
- `backend/src/config/env.js`
- `backend/src/server.js`
- `backend/.env.example`
- `frontend/src/App.jsx`
- `frontend/src/main.jsx`
- `frontend/src/styles/tokens.css`
- `frontend/src/styles/base.css`
- `frontend/src/App.test.jsx`
- `frontend/src/test/setup.js`
- `frontend/vite.config.js`
- `frontend/.env.example`
- `docs/API_CONTRACT.md`
- `docs/ESP32_CONTRACT.md`
- `docs/DECISIONS.md`
- `docs/TEST_LOG.md`
- `README.md`
- `.gitignore`

**Verification**
- `cd frontend && npm test`: 1 test file passed, 2 tests passed.
- `cd frontend && npm run build`: 23 modules transformed and production build completed.
- `cd backend && npm test`: Node test runner completed with 0 tests, exit code 0.
- Backend dev server started on `http://localhost:5000`.
- `GET http://localhost:5000/api/health`: `{"status":"ok","uptimeSec":14}`.
- Frontend dev server started on `http://localhost:5173/`; `/` returned HTTP 200.

**Open issues**
- None introduced in Phase 1.

**TODO-CONFIRM**
- Electrical team: 0.30 bar gauge or absolute pressure.
- Electrical team: transducer transfer function and voltage range.
- Electrical team: YF-S201 pulses per litre.
- Electrical team: disconnected-sensor detection.
- Civil team: fitting coefficients and local PVC dimensions.

## Phase 2 - Backend Telemetry Pipeline

**Date:** 2026-12-18

**Done**
- Added Mongoose telemetry schema with receivedAt indexing and 30-day TTL.
- Added in-memory ring buffer and optional MongoDB telemetry store implementations.
- Added constant-time device API-key authentication and telemetry rate limiting.
- Added pure telemetry validation for device ID, sensor values, flags, and optional fields.
- Added latest, history, system status, and telemetry POST controller behavior.
- Added Socket.IO latest/status connection behavior and live telemetry/status broadcasts.
- Added device offline monitor with configurable timeout and injected-clock support.
- Added unit and Supertest integration coverage.

**Files created or changed**
- `backend/src/models/Telemetry.js`
- `backend/src/services/telemetryStore.js`
- `backend/src/middleware/deviceAuth.js`
- `backend/src/utils/validateTelemetry.js`
- `backend/src/controllers/telemetryController.js`
- `backend/src/routes/telemetryRoutes.js`
- `backend/src/services/deviceMonitor.js`
- `backend/src/sockets/telemetrySocket.js`
- `backend/src/server.js`
- `backend/tests/unit/validateTelemetry.test.js`
- `backend/tests/integration/telemetry.test.js`
- `backend/package.json`

**Verification**
- `cd backend && npm test`: 12 tests passed.
- Live server logged: in-memory ring buffer active.
- Valid POST `201`, reading appeared in `/latest` and `/history`.
- Negative flow POST returned `400` with a field-named error.
- `/api/system/status` reported device online after a valid reading.
- Frontend regression: 2 tests passed.
- Frontend regression build: 23 modules transformed and build completed.

**Open issues**
- MongoDB integration is implemented but not exercised because `MONGODB_URI` is empty.
- Socket.IO browser-client integration remains for Phase 4.

**TODO-CONFIRM**
- No new assumptions introduced.

## Phase 4 - Live Dashboard

**Date:** 2026-12-18

**Done**
- Added fetch and timeout wrappers for latest, history, and system status.
- Added a shared auto-reconnecting Socket.IO service.
- Added pure system-status derivation and formatting helpers.
- Added the telemetry hook with range loading, live events, deduplication, sorting, 2000-point cap, reconnect resync, and demo mode.
- Built responsive connection, status, flow, pressure, chart, device, footer, error, and demo-mode components.
- Added Recharts flow and pressure histories with range selection, null gaps, thresholds, tooltips, summaries, and downsampling.
- Added a polished mobile-first instrument-panel layout for 390 px and larger breakpoints.
- Added status, format, metric card, hook merge, and app-shell tests.

**Files created or changed**
- `frontend/src/services/api.js`
- `frontend/src/services/socket.js`
- `frontend/src/utils/status.js`
- `frontend/src/utils/format.js`
- `frontend/src/hooks/useTelemetry.js`
- `frontend/src/features/dashboard/`
- `frontend/src/components/common/Icon.jsx`
- `frontend/src/styles/base.css`
- `frontend/src/test/setup.js`
- `frontend/src/App.jsx`
- `frontend/src/App.test.jsx`

**Verification**
- `cd frontend && npm test`: 5 test files and 14 tests passed.
- `cd frontend && npm run build`: production build passed; bundle size 750.08 kB before later optimization.
- `cd backend && npm test`: 12 tests passed.
- Backend and frontend development servers both served successfully.
- Normal, low-pressure, and pressure-sensor-fault simulator flows were posted and visible through live REST data.
- Low-pressure scenario moved below 0.30 bar and pressure-sensor-fault posts stored `pressure=null`.
- Mobile breakpoint includes 390 px-specific two-column metric and compact chart layouts.

**Open issues**
- Visual browser screenshots were not captured in this phase.
- Device Health remains deliberately minimal until Phase 6.
- Demo mode uses local generated readings and is explicitly labelled.

**TODO-CONFIRM**
- No new assumptions introduced.

## Phase 3 - ESP32 Simulator

**Date:** 2026-12-18

**Done**
- Added a dependency-free Node ESP32 telemetry simulator.
- Added normal, low-pressure, flapping, both sensor-fault, offline, and invalid scenarios.
- Added CLI and environment configuration for backend URL, API key, device ID, and interval.
- Added root npm scripts for all six simulator modes.
- Added simulator unit tests for normal ranges, fault payloads, low pressure, and invalid variants.
- Documented simulator commands and CLI overrides in README.

**Files created or changed**
- `tools/simulator.js`
- `tools/simulator.test.js`
- `package.json`
- `README.md`

**Verification**
- `npm test`: 5 simulator tests passed.
- Backend suite: 12 tests passed.
- Frontend regression suite: 2 tests passed.
- Frontend build passed.
- Live normal simulator sent HTTP 201 readings and `/latest` changed across calls.
- Live pressure-sensor-fault simulator sent HTTP 201 readings with `pressure=null` and `pressureSensorOk=false`.
- Live invalid simulator produced HTTP 400 and HTTP 401 responses while continuing to run.
- Fault readings appeared in `/history` with null pressure and false pressure flag.

**Open issues**
- The offline scenario was unit/design checked but not held through a full 60-second live cycle during Phase 3 verification.

**TODO-CONFIRM**
- No new assumptions introduced.

## Phase 5 - Pipe-Sizing Calculator

**Date:** 2026-12-18

**Done**
- Added a pure hydraulic calculation module with input validation, unit conversions, standard-size selection, Darcy-Weisbach and minor losses, Reynolds/friction calculations, warnings, and calculation steps.
- Added the configurable illustrative PVC size table and hydraulic constants.
- Built a responsive calculator with a permanent preliminary-estimate notice, accessible inputs/errors, stream-depth extension note, recommendations, comparison table, warnings, calculation accordion, copy/print actions, and mobile sticky Calculate button.
- Added an independent hand-check and worked-example tests, calculation behavior tests, and calculator UI coverage.
- Added hydraulic calculation documentation; print styling includes the expanded advanced inputs and calculation steps.

**Files created or changed**
- `frontend/src/utils/hydraulicConstants.js`
- `frontend/src/utils/pvcSizes.js`
- `frontend/src/utils/hydraulicCalculations.js`
- `frontend/src/utils/hydraulicCalculations.test.js`
- `frontend/src/features/calculator/pages/CalculatorPage.jsx`
- `frontend/src/features/calculator/pages/CalculatorPage.test.jsx`
- `frontend/src/App.jsx`
- `frontend/src/App.test.jsx`
- `frontend/src/styles/base.css`
- `frontend/src/test/setup.js`
- `docs/hydraulic-calculations.md`
- `README.md`
- `docs/PROGRESS.md`
- `docs/TEST_LOG.md`

**Verification**
- `cd frontend && npm test`: 29 tests passed across 7 files.
- `cd frontend && npm run build`: production build passed; 674 modules transformed. Largest route chunk was 488.36 kB (138.17 kB gzip).
- `cd backend && npm test`: 12 tests passed.
- `npm test` at repository root: 5 simulator tests passed.
- Browser calculator run with defaults recommended 32 mm PVC (26.0 mm ID), 0.63 m/s, 5.42 m total head, and 0.53 bar.
- At a 390 px viewport, the mobile Calculate button was visible and document/body width stayed within the 390 px viewport (375 px content width); no horizontal overflow.
- Print media styles expose both calculation steps and advanced inputs even when their disclosure sections are collapsed on screen.

**Open issues**
- Hydraulic recommendations remain preliminary and require Civil Engineering and local supplier validation.

**TODO-CONFIRM**
- Civil Engineering: confirm fitting loss coefficients (elbows K=0.9, valves K=0.2, tees K=1.8).
- Local supplier/Civil Engineering: confirm each illustrative PVC row against catalogue and pressure class: 20 mm OD / 16.2 mm ID; 25 / 20.4; 32 / 26.0; 40 / 32.6; 50 / 40.8; 63 / 51.4; 75 / 61.4; 90 / 73.6.
- Civil Engineering: define whether and how stream depth affects the pump model; it is recorded only and is not included in the formula.

## Phase 6 - Real ESP32 Integration and Device Health

**Date:** 2026-12-24

**Done**
- Added an admin-key-protected, bounded in-memory raw telemetry log. Payload fields that resemble keys, authorization headers, secrets, or tokens are redacted; the frontend requests the log with a key entered for that page session and clears a rejected key.
- Added configurable numeric-string normalization, raw sensor-field validation, optional pulse/voltage calibration (disabled by default), duplicate acknowledgement, and uptime-decrease restart detection.
- Added readings/rejections-last-hour and restart counters to system status and the responsive dashboard health card, including a Wi-Fi RSSI sparkline.
- Added the unlinked `/dev` diagnostics route for socket status, telemetry arrival latency, and protected raw-log inspection.
- Documented real-device network and safe-voltage guidance, troubleshooting, optional raw-field semantics, and a staged hardware bring-up procedure.

**Files created or changed**
- Backend configuration, telemetry model/controller/routes/server, device authentication, validation, raw telemetry log and admin middleware, calibration service, and integration/unit tests.
- Frontend app routes, telemetry hook, dashboard health component and test, hidden developer diagnostics page and test, and responsive styles.
- `backend/.env.example`, `README.md`, `docs/API_CONTRACT.md`, `docs/DECISIONS.md`, `docs/ESP32_CONTRACT.md`, `docs/PROGRESS.md`, and `docs/TEST_LOG.md`.

**Verification**
- `cd backend && npm test`: 23 tests passed.
- `cd frontend && npm test`: 32 tests passed across 9 files.
- `npm test`: 5 simulator tests passed.
- `cd frontend && npm run build`: production build passed (676 modules transformed; largest route bundle 447.15 kB, 125.58 kB gzip).
- Live API checks passed for accepted readings (201), duplicate readings (200 and stored once), restart readings (201 and counter increment), invalid readings (400 with field-specific error), missing admin key (401), and authorized raw-log access with redaction.
- Normal simulator posts received HTTP 201; the browser dashboard received live values and showed NORMAL. At 390 px, the dashboard and hidden diagnostics page had no horizontal overflow; diagnostics showed the browser socket connected.
- Hardware bring-up was **not run**: the ESP32 and sensors are not currently available. Simulator success does not verify physical wiring, calibration, or pump performance.
- `git diff --check` reports a trailing-whitespace-only change at the end of `backend/src/services/telemetryStore.js`; it was present before Phase 6 work and was deliberately left untouched.

**Open issues**
- Physical ESP32/network/sensor bring-up and calibration remain unverified until the device is available.
- Restart and rejection counters and raw diagnostics are process-local; they reset when the backend restarts. The readings-last-hour count is initialized from retained history.
- MongoDB-backed operation was not exercised; the verified test setup uses the in-memory store.

**TODO-CONFIRM**
- Electrical: whether the 0.30 bar threshold is gauge or absolute.
- Electrical: pressure transducer output range and transfer function, and pressure calibration voltage endpoints.
- Electrical: YF-S201 pulses per litre and the actual pulse-count interval to report.
- Electrical: reliable disconnected-sensor detection.
- Electrical: divider output at full scale must remain at or below 3.3 V; confirm wiring before GPIO connection.
- Electrical: demo Wi-Fi band/network and actual send/retry interval; configure the offline timeout accordingly.
- Civil Engineering/local supplier: Phase 5 fitting coefficients, PVC dimensions/pressure class, and whether/how stream depth affects calculations.

## Phase 7 - Testing, Hardening, Deployment, and Report Evidence

**Date:** 2026-12-24

**Done**
- Completed the prototype security review. Full dependency audits initially identified two moderate advisories in the unused frontend `nodemon` dependency path; removed unused frontend server packages and confirmed both backend and frontend audits are clean.
- Corrected CORS to use the configuration supplied to the app factory and added regression coverage. Added tests for Helmet headers and the JSON request-size limit.
- Added a root test command that runs simulator, backend, frontend, and isolated HTTP smoke tests. Backend tests now use deterministic test-only credentials without requiring a developer `.env`.
- Added `jest-axe` checks for the Dashboard and Calculator, full StatusBanner state coverage, MetricCard no-data/fault behavior coverage, and a synthetic 2,000-reading retention/reconnect test.
- Added the isolated smoke test for health, telemetry validation/authentication, low pressure, sensor faults, latest/history, status, and Socket.IO broadcasting.
- Documented local-hotspot and hosted deployment options, troubleshooting, and a hardware measurement plan. Added architecture/sequence diagrams, API/status rules, calculator notes, limitations, and the final demo walkthrough under `docs/report-material/`.
- Authored and replayed the standalone runtime-validation plan using HTTP probes; all four assertions passed.

**Files created or changed**
- Root `package.json`, `.gitignore`, and `README.md`; `tools/smoke.js`.
- Backend test setup, CORS/configuration, security middleware coverage, and related integration tests.
- Frontend dependency manifests, accessibility test setup, dashboard/calculator tests, and telemetry-hook tests.
- `docs/PROGRESS.md`, `docs/TEST_LOG.md`, `docs/HARDWARE_TEST_PLAN.md`, and all files under `docs/report-material/`.
- `.tsupgrader/runtime-validation/eval-plan.json` and the generated standalone result are ignored local validation artifacts.

**Verification**
- `npm test`: simulator 5/5, backend 25/25, frontend 42/42 across 11 files, plus the HTTP smoke test; all passed.
- `npm --prefix frontend run build`: passed; 676 modules transformed. Largest route chunk 447.15 kB (125.58 kB gzip); total emitted assets approximately 237.84 kB gzip.
- `npm audit` in both `backend` and `frontend`: 0 vulnerabilities each.
- Standalone runtime validation: setup succeeded and all 4 assertions passed (frontend production build, root tests, backend `/api/health` HTTP 200, frontend `/` HTTP 200).
- Synthetic hook coverage retained no more than 2,000 readings through 300 simulated two-second arrivals and verified history re-sync after socket reconnect. This is not a 10-minute browser/rendering soak test.
- Security regression tests verified the configured CORS origin, `X-Content-Type-Options: nosniff`, and HTTP 413 for an oversized JSON request.
- `git diff --check` was clean for the Phase 7 changes when excluding the previously noted trailing-whitespace-only change in `backend/src/services/telemetryStore.js`.
- Physical ESP32, sensors, MongoDB operation, field calibration, and pump performance were not tested. No hardware evidence or measurements were fabricated.

**Open issues**
- Run `docs/HARDWARE_TEST_PLAN.md` with the actual board, sensors, reference instruments, and Electrical/Mechanical/Civil team approval.
- Confirm gauge versus absolute pressure, sensor transfer functions, calibration constants, safe divider output, disconnected-sensor detection, and the actual Wi-Fi/retry interval.
- Validate the calculator's fitting coefficients and local PVC dimensions/pressure class with Civil Engineering and the supplier.
- The default in-memory store and process-local health/raw-log counters reset on backend restart; MongoDB-backed persistence was not exercised.
- A synthetic event replay validates hook retention/reconnect behavior but does not replace a sustained live browser performance test.

**TODO-CONFIRM**
- No new `ASSUMPTION:` markers were introduced. Existing code/config markers found by searching for `ASSUMPTION:` or `TODO-CONFIRM`:
  - `backend/.env.example`: Electrical team must approve calibration values before enabling conversion.
  - `backend/src/models/Telemetry.js`: confirm whether the 30-day retention is sufficient for project evidence.
  - `frontend/src/features/calculator/pages/CalculatorPage.jsx`: Civil Engineering to define whether/how stream depth affects the model.
  - `frontend/src/utils/pvcSizes.js`: confirm illustrative PVC dimensions against local supplier catalogue and pressure class.
  - `frontend/src/utils/hydraulicConstants.js`: Civil Engineering to confirm fitting loss coefficients.
  - `frontend/src/features/dashboard/pages/DashboardPage.jsx`: Electrical team to confirm gauge versus absolute pressure.
- The other open Electrical, Civil, Mechanical, and Supervisor questions remain listed in the earlier phase entries and project documents.
