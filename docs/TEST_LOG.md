# Test Log

| ID | Test | Scenario | Expected | Actual | Pass/Fail | Date | Evidence |
|---|---|---|---|---|---|---|---|
| P1-01 | Frontend unit tests | App shell dashboard and 404 routes | 2 tests pass | 2 tests passed | PASS | 2026-12-18 | `cd frontend && npm test` |
| P1-02 | Frontend production build | Vite build | Build succeeds | 23 modules transformed; build completed | PASS | 2026-12-18 | `cd frontend && npm run build` |
| P1-03 | Backend test command | Node test runner with no Phase 2 tests yet | Runner succeeds with zero tests | 0 tests, exit code 0 | PASS | 2026-12-18 | `cd backend && npm test` |
| P1-04 | Backend health endpoint | Development server running | `{status:"ok", uptimeSec:number}` | `{"status":"ok","uptimeSec":14}` | PASS | 2026-12-18 | `Invoke-RestMethod http://localhost:5000/api/health` |
| P1-05 | Frontend development server | Vite running | HTTP 200 at `/` | HTTP 200 | PASS | 2026-12-18 | `http://localhost:5173/` |
| P2-01 | Backend unit and integration suite | Telemetry validation, auth, storage, history, status | 12 tests pass | 12 tests passed | PASS | 2026-12-18 | `cd backend && npm test` |
| P2-02 | Valid live telemetry POST | POST normal reading with device key | 201 and reading stored | 201; latest flow 18.5 | PASS | 2026-12-18 | `POST http://localhost:5000/api/telemetry` |
| P2-03 | Invalid live telemetry POST | POST negative flow | 400 with flowRate error | 400; field-named flowRate error | PASS | 2026-12-18 | `POST http://localhost:5000/api/telemetry` |
| P2-04 | Live latest endpoint | Valid reading previously posted | Newest reading returned | Flow 18.5, pressure 0.42 | PASS | 2026-12-18 | `GET http://localhost:5000/api/telemetry/latest` |
| P2-05 | Live history endpoint | Valid reading previously posted | Array oldest first | 1 reading returned | PASS | 2026-12-18 | `GET http://localhost:5000/api/telemetry/history?limit=10` |
| P2-06 | Live device status | Valid reading within timeout | Device online | `deviceOnline:true` | PASS | 2026-12-18 | `GET http://localhost:5000/api/system/status` |
| P2-07 | Frontend regression tests | Phase 2 did not alter frontend behavior | 2 tests pass | 2 tests passed | PASS | 2026-12-18 | `cd frontend && npm test` |
| P2-08 | Frontend regression build | Phase 2 did not alter frontend behavior | Build succeeds | 23 modules transformed | PASS | 2026-12-18 | `cd frontend && npm run build` |
