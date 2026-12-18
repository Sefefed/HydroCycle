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
