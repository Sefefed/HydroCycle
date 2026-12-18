# Test Log

| ID | Test | Scenario | Expected | Actual | Pass/Fail | Date | Evidence |
|---|---|---|---|---|---|---|---|
| P1-01 | Frontend unit tests | App shell dashboard and 404 routes | 2 tests pass | 2 tests passed | PASS | 2026-12-18 | `cd frontend && npm test` |
| P1-02 | Frontend production build | Vite build | Build succeeds | 23 modules transformed; build completed | PASS | 2026-12-18 | `cd frontend && npm run build` |
| P1-03 | Backend test command | Node test runner with no Phase 2 tests yet | Runner succeeds with zero tests | 0 tests, exit code 0 | PASS | 2026-12-18 | `cd backend && npm test` |
| P1-04 | Backend health endpoint | Development server running | `{status:"ok", uptimeSec:number}` | `{"status":"ok","uptimeSec":14}` | PASS | 2026-12-18 | `Invoke-RestMethod http://localhost:5000/api/health` |
| P1-05 | Frontend development server | Vite running | HTTP 200 at `/` | HTTP 200 | PASS | 2026-12-18 | `http://localhost:5173/` |
