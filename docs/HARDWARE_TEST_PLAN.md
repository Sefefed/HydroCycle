# Hardware Test Plan

This plan is for the Electrical, Mechanical, and Civil teams to run with the ESP32 and pump. **Do not mark a test PASS without recording the measured result.** Simulator runs are not hardware evidence.

## Safety and setup

- Confirm sensor wiring, common ground, fuse/power arrangements, and that no ESP32 GPIO receives more than 3.3 V. Electrical team approval is required before powering the board.
- Keep the pump test within the Mechanical team's approved pressure and flow limits. Do not dead-head the pump or create an uncontrolled pressure drop.
- Use a 2.4 GHz Wi-Fi network shared by the ESP32 and backend laptop. Record the SSID/band without recording its password.
- Configure unique `DEVICE_API_KEY` and `ADMIN_KEY` values in `backend/.env`; set the ESP32 header to the device key. Keep secrets out of screenshots and test evidence.
- Record sensor models, serial identifiers if present, calibration state, ambient/water temperature, date/time, tester names, and known uncertainties.
- Keep `CALIBRATION_ENABLED=false` until the Electrical team has measured and approved the conversion constants.

## Test record

| Test ID | Date/time | Tester(s) | Firmware/build | Setup notes | Result (PASS/FAIL/NOT RUN) | Evidence reference |
|---|---|---|---|---|---|---|
| HW-01..HW-06 |  |  |  |  |  |  |

## Test cases

### HW-01 — Flow sensor versus measuring bucket

1. Measure a known volume with a graduated vessel or weigh water using a documented density assumption.
2. For each of three runs, record the volume and the actual pulse-count interval. Compare to the dashboard's flow for the same interval.
3. Use `reference flow [L/min] = volume [L] / elapsed time [s] × 60`.
4. Use `percent error = abs(reported - reference) / reference × 100`.
5. Electrical team confirms the pulses-per-litre calibration from the three runs before enabling raw pulse conversion.

| Run | Collected volume (L) | Duration (s) | Reference (L/min) | Dashboard (L/min) | Error (%) | Pulse count / interval |
|---|---:|---:|---:|---:|---:|---|
| 1 |  |  |  |  |  |  |
| 2 |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |

### HW-02 — Pressure sensor versus reference gauge

At three or more safe, stable pressure points, record the calibrated reference gauge, sensor output voltage before and after the divider where safe to measure, and dashboard pressure. Do not extrapolate beyond tested points or infer a transfer function from one point.

| Point | Reference gauge (bar) | Sensor output (V) | ESP32 ADC input (V) | Dashboard (bar) | Error (%) | Stable / notes |
|---|---:|---:|---:|---:|---:|---|
| 1 |  |  |  |  |  |  |
| 2 |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |

Electrical team confirms whether readings are gauge or absolute and signs off the pressure transfer endpoints before enabling calibration.

### HW-03 — Wi-Fi loss and recovery

- Observe normal readings, then disable or shield Wi-Fi in a controlled way without changing pump safety conditions.
- Confirm the browser/backend connection indication is distinct from device online/offline state.
- Record when the device goes offline, how it retries, and how long recovery takes after Wi-Fi returns.
- Confirm new readings arrive without restarting the dashboard and are ordered by server receipt time.

| Disconnect start | Offline shown at | Wi-Fi restored | First new reading | Recovery seconds | Notes |
|---|---|---|---|---:|---|
|  |  |  |  |  |  |

### HW-04 — ESP32 power cycle and restart detection

- Confirm a baseline reading and uptime.
- Power-cycle the board using the approved procedure.
- Confirm the next uptime decrease increments the restart counter, the device returns online, and new readings continue.

| Before uptime (s) | After uptime (s) | Restart counter before/after | Recovered online? | Notes |
|---:|---:|---|---|---|
|  |  |  |  |  |

### HW-05 — Sensor unplugged / invalid reading

With the Electrical team supervising, test each sensor separately. Confirm the firmware detects the disconnected/invalid input and sends the corresponding value as JSON `null` with its health flag `false`. The UI must show **Sensor disconnected**, never a healthy zero. Reconnect and verify recovery.

| Sensor | Safe disconnect method | Payload value / flag observed | UI fault shown? | Recovered? | Notes |
|---|---|---|---|---|---|
| Flow |  |  |  |  |  |
| Pressure |  |  |  |  |  |

### HW-06 — Low-pressure status and recovery

Only the Mechanical/Electrical team may create a controlled, safe pressure change. Confirm the meaning of the 0.30 bar threshold (gauge or absolute) first. Record the reference gauge and dashboard readings before, below, and after recovery. Confirm LOW PRESSURE and the chart threshold line appear, then confirm NORMAL returns when pressure recovers above the configured threshold.

| Stage | Reference gauge (bar) | Dashboard pressure (bar) | Dashboard status | Safe / notes |
|---|---:|---:|---|---|
| Baseline |  |  |  |  |
| Controlled low point |  |  |  |  |
| Recovery |  |  |  |  |

## Sign-off and limitations

| Role | Name | Sign-off / unresolved issues | Date |
|---|---|---|---|
| Electrical |  |  |  |
| Mechanical |  |  |  |
| Civil |  |  |  |
| Supervisor |  |  |  |

An unfilled row is **NOT RUN**, not a pass. These tests measure a prototype; they do not establish long-term reliability or prove the pump's performance outside the recorded conditions.
