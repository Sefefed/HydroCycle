# Limitations, Confirmations, and Future Work

## Current limitations

- One configured device ID list and a prototype single-device dashboard workflow.
- Physical ESP32 communication, sensor wiring, pulse calibration, pressure transfer function, and pump performance are not verified until hardware is available and the hardware plan is completed.
- Calibration is off by default. Threshold meaning (gauge versus absolute), pressure transfer endpoints, and YF-S201 pulses per litre remain unconfirmed.
- Restart/rejection counters and raw diagnostics are in memory and reset on backend restart. With the default in-memory store, accepted history is also lost on restart.
- The 0.30 bar threshold is configurable but its engineering appropriateness is unconfirmed.
- The hydraulic calculator uses preliminary assumptions and illustrative PVC dimensions and fitting coefficients.
- Cloud providers may sleep, have limited availability, or interrupt the device's connection. The prototype is not a hardened public service.

## Code markers found by search

Search command from the repository root:

```powershell
rg -n "ASSUMPTION:|TODO-CONFIRM" backend frontend tools --glob "!**/node_modules/**"
```

Current code/config markers:

| Marker | File | Meaning / owner |
|---|---|---|
| `TODO-CONFIRM` | `backend/.env.example` | Electrical team must establish calibration values before calibration is enabled. |
| `TODO-CONFIRM` | `backend/src/models/Telemetry.js` | Confirm telemetry retention duration for project evidence. |
| `TODO-CONFIRM` | `frontend/src/features/calculator/pages/CalculatorPage.jsx` | Civil Engineering must define whether stream depth belongs in the pump model. |
| `TODO-CONFIRM` | `frontend/src/features/dashboard/pages/DashboardPage.jsx` | Electrical team must confirm whether pressure readings are gauge or absolute. |
| `TODO-CONFIRM` | `frontend/src/utils/hydraulicConstants.js` | Civil Engineering must confirm fitting-loss coefficients. |
| `TODO-CONFIRM` | `frontend/src/utils/pvcSizes.js` | Confirm illustrative dimensions against local catalogue and pressure class. |

No `ASSUMPTION:` markers were found in `backend`, `frontend`, or `tools` source/config directories by this search.

Additional open team confirmations are tracked in [project progress](../PROGRESS.md): pressure gauge/absolute meaning and threshold, sensor-disconnection logic, Wi-Fi/retry settings, wiring/divider verification, PVC/fitting data, and expected pump operating range.

## Future work

- Complete the hardware measurements and get Electrical, Mechanical, and Civil sign-off.
- Enable calibration only after measured constants and the payload sampling interval are approved.
- Decide whether readings and health counters need durable retention and a privacy/security review before any internet-facing deployment.
- Validate the threshold and display ranges using safe observed pump behavior.
- Reassess storage retention and multi-device needs if the prototype grows beyond its current demonstration scope.
