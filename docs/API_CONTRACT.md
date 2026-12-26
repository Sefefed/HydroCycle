# Hydro-Cycle API Contract

The ESP32 sends processed reading fields. The backend stamps server time and stores the authoritative received timestamp.

## Reading shape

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

`flowRate` is litres per minute and must be `null` when `flowSensorOk` is false. `pressure` is bar gauge at the sensor; gauge versus absolute pressure is TODO-CONFIRM. `receivedAt` is server-authoritative UTC. `deviceTime` is informational and is never trusted.

The three `raw*` fields are optional. `rawFlowPulses`, when present, is a whole pulse count collected during `rawFlowIntervalSec` seconds. `rawPressureVoltage`, when present, is the measured voltage at the ESP32 ADC input after the divider. Raw values are retained with the reading. They are converted only when backend calibration is explicitly enabled; otherwise processed `flowRate` and `pressure` remain authoritative. The calibration feature requires confirmed pulse and voltage calibration settings.

Example raw extension (include the interval measured for that pulse-count window):

```json
{
  "rawFlowPulses": 60,
  "rawFlowIntervalSec": 2,
  "rawPressureVoltage": 2.1
}
```

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | None | `{status:"ok", uptimeSec}` |
| POST | `/api/telemetry` | `x-api-key` | ESP32 reading |
| GET | `/api/telemetry/latest` | None | Newest reading |
| GET | `/api/telemetry/history?from=&to=&limit=` | None | Readings oldest first |
| GET | `/api/system/status` | None | Device online state, thresholds, last-hour reading/rejection counts, restart count |
| GET | `/api/telemetry/raw-log?limit=50` | `x-admin-key` | Recent in-memory payloads and validation outcomes; key-shaped payload fields are redacted |

`POST /api/telemetry` responds `201 {"ok":true}` for a new reading. An identical reading with the same `uptimeSec` responds `200 {"ok":true,"duplicate":true}` and is not stored. A decreasing uptime records a restart event and increases `deviceRestarts`. Restart and rejection counters reset when the backend process restarts; the readings-last-hour count is initialized from retained history.

The raw log is bounded to the latest 500 authenticated telemetry requests in memory, and the endpoint returns up to 200 entries (default 50). It is lost when the backend restarts. Auth failures are not captured in the payload log.

### Example telemetry request

```json
{
  "deviceId": "IETP-G74-ESP32",
  "flowRate": 18.5,
  "pressure": 0.42,
  "flowSensorOk": true,
  "pressureSensorOk": true,
  "uptimeSec": 3600,
  "wifiRssi": -61
}
```

Use header `x-api-key: <DEVICE_API_KEY>`.

## Validation rules

| Check | Result |
|---|---|
| Body missing or not an object | 400 |
| Missing or unaccepted deviceId | 400 |
| Invalid flowRate, negative value, or above MAX_FLOW_LPM | 400 |
| Invalid pressure or pressure outside 0–12 bar | 400 |
| Sensor flags missing or not boolean | 400 |
| Sensor flag false with a non-null value | 400 |
| Invalid raw pulse count/interval or ADC voltage outside 0–3.3 V | 400 |
| Invalid deviceTime | Ignored |
| Missing or wrong x-api-key | 401 |
| Missing or wrong x-admin-key for raw-log | 401 |

Numeric strings are accepted only when `ACCEPT_NUMERIC_STRINGS=true`.

## Socket.IO events

- `telemetry:new`: one complete reading.
- `status:update`: device online state and configured thresholds.
- `device:restart`: device ID, server receipt time, and uptime before/after a detected restart.
