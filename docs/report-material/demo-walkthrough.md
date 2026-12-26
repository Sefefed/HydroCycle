# Demo Walkthrough and Preparation

## Before the presentation

- [ ] Decide whether the demonstration uses the physical ESP32 or simulator; visibly label all simulator output.
- [ ] For hardware: confirm safe wiring and <= 3.3 V at every GPIO, 2.4 GHz connectivity, laptop LAN IP, firewall rule, device ID, and matching `x-api-key`.
- [ ] Set backend `CLIENT_ORIGIN`, frontend `VITE_API_URL`, and `VITE_TIMEZONE`; rebuild frontend if its environment values changed.
- [ ] Keep `CALIBRATION_ENABLED=false` unless Electrical has approved measured calibration constants.
- [ ] Run `npm test`, `npm --prefix frontend run build`, and `GET /api/health`; have a second browser tab ready for the dashboard.
- [ ] Prepare a safe, team-approved way to create a controlled pressure change. Do not improvise a blocked outlet or unsafe pressure condition.
- [ ] Ensure test results and measurement sheets distinguish hardware measurements from simulator output.

## Walkthrough

| Step | Demonstration | Preparation / evidence |
|---:|---|---|
| 1 | Enter site values in Calculator and explain recommendation | Use a known example; show preliminary-estimate label, comparison candidates, assumptions and calculation steps. |
| 2 | Show incoming device values | Start backend and frontend; connect ESP32 to laptop LAN backend, or explicitly turn on simulator mode for simulated data. Verify device key/ID and units. |
| 3 | Show live charts and range controls | Keep the device/simulator sending; show changing readings and select 5 min, 1 h, and 24 h. |
| 4 | Show LOW PRESSURE and threshold line | Only use a safe, pre-approved hardware condition; otherwise use the simulator and call it simulated. |
| 5 | Restore NORMAL | Restore safe conditions or simulator pressure; show status recovery. |
| 6 | Show sensor disconnected, never zero | Unplug only under Electrical-team supervision; otherwise use sensor-fault simulator and label it simulated. |
| 7 | Show history and test evidence | Open test log and hardware sheet; clearly identify any hardware rows that remain NOT RUN. |

Do not present simulated readings as measured pump performance or unrun hardware tests as successful.
