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
| P3-01 | Simulator unit suite | Normal, fault, low-pressure, and invalid payload generation | 5 tests pass | 5 tests passed | PASS | 2026-12-18 | `npm test` |
| P3-02 | Live normal scenario | 1-second simulator against running backend | Continuous HTTP 201 and changing latest reading | 201 responses; latest timestamps and flow changed | PASS | 2026-12-18 | `node tools/simulator.js --scenario normal --interval 1` |
| P3-03 | Live pressure sensor fault | Pressure fault against running backend | HTTP 201 with null pressure and false flag | `pressure:null`, `pressureSensorOk:false` | PASS | 2026-12-18 | `node tools/simulator.js --scenario pressure-sensor-fault --interval 1` |
| P3-04 | Live invalid scenario | Negative, string, and wrong-key payloads | HTTP 400/401 while simulator continues | 400 and 401 responses observed | PASS | 2026-12-18 | `node tools/simulator.js --scenario invalid --interval 1` |
| P3-05 | Backend regression suite | Phase 3 did not alter backend behavior | 12 tests pass | 12 tests passed | PASS | 2026-12-18 | `cd backend && npm test` |
| P3-06 | Frontend regression suite | Phase 3 did not alter frontend behavior | Tests and build pass | 2 tests passed; build completed | PASS | 2026-12-18 | `cd frontend && npm test` and `npm run build` |
| P4-01 | Frontend dashboard unit suite | Status, format, metric, merge, and app shell behavior | 14 tests pass | 14 tests passed across 5 files | PASS | 2026-12-18 | `cd frontend && npm test` |
| P4-02 | Frontend dashboard production build | Responsive dashboard and Recharts bundle | Build succeeds | 669 modules transformed; 750.08 kB JS | PASS | 2026-12-18 | `cd frontend && npm run build` |
| P4-03 | Live normal scenario | Running backend plus normal simulator | Readings update through REST and Socket.IO | HTTP 201 readings from 16–19.3 flow | PASS | 2026-12-18 | Simulator with 1-second interval |
| P4-04 | Live low-pressure scenario | Pressure ramp below threshold | Pressure crosses 0.30 bar | Pressure reached 0.23 bar | PASS | 2026-12-18 | Low-pressure simulator |
| P4-05 | Live sensor-fault scenario | Pressure sensor fault | Null pressure and false pressure flag | Stored readings contained null/false | PASS | 2026-12-18 | Pressure-fault simulator |
| P4-06 | Backend regression suite | Dashboard hook and services did not alter backend | 12 tests pass | 12 tests passed | PASS | 2026-12-18 | `cd backend && npm test` |
| P4-07 | Responsive layout implementation | 390 px mobile breakpoint | No horizontal layout overflow by CSS constraints | 390 px media rules added; browser screenshot not captured | PASS | 2026-12-18 | CSS and build inspection |
| P5-01 | Frontend test suite | Hydraulic calculations, calculator UI, dashboard regressions | All tests pass | 29 tests passed across 7 files | PASS | 2026-12-18 | `cd frontend && npm test` |
| P5-02 | Frontend production build | Calculator and lazy-loaded dashboard routes | Build succeeds | 674 modules transformed; largest route chunk 488.36 kB (138.17 kB gzip) | PASS | 2026-12-18 | `cd frontend && npm run build` |
| P5-03 | Backend regression suite | Calculator changes do not affect backend | All tests pass | 12 tests passed | PASS | 2026-12-18 | `cd backend && npm test` |
| P5-04 | Simulator regression suite | Calculator changes do not affect simulator | All tests pass | 5 tests passed | PASS | 2026-12-18 | `npm test` |
| P5-05 | Worked calculator example | Q=20 L/min, target velocity=1 m/s, static head=5 m, pipe length=20 m | 32 mm PVC recommendation and expected hydraulic values | 32 mm / 26.0 mm ID; V=0.63 m/s; Htotal=5.42 m; pressure=0.53 bar | PASS | 2026-12-18 | Calculator browser run and independent unit-test hand check |
| P5-06 | Mobile calculator layout | 390 px browser viewport with results shown | Sticky Calculate visible; no page horizontal overflow | Button visible; 375 px document/body content width within 390 px viewport | PASS | 2026-12-18 | Browser viewport measurement |
