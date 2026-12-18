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

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | None | `{status:"ok", uptimeSec}` |
| POST | `/api/telemetry` | `x-api-key` | ESP32 reading |
| GET | `/api/telemetry/latest` | None | Newest reading |
| GET | `/api/telemetry/history?from=&to=&limit=` | None | Readings oldest first |
| GET | `/api/system/status` | None | Device online state and thresholds |
| GET | `/api/telemetry/raw-log?limit=50` | Admin key | Raw log, planned for Phase 6 |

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
| Invalid deviceTime | Ignored |
| Missing or wrong x-api-key | 401 |

Numeric strings are accepted only when `ACCEPT_NUMERIC_STRINGS=true`.

## Socket.IO events

- `telemetry:new`: one complete reading.
- `status:update`: device online state and configured thresholds.
