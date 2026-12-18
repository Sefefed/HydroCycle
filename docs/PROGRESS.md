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
