# API Contract and Status Rules

See [the full API contract](../API_CONTRACT.md) for request examples and validation details.

## Endpoints

| Method | Path | Authorization | Purpose |
|---|---|---|---|
| GET | `/api/health` | None | Backend health and uptime |
| POST | `/api/telemetry` | `x-api-key` | Validate, store and broadcast an ESP32 reading |
| GET | `/api/telemetry/latest` | None | Latest accepted reading |
| GET | `/api/telemetry/history?from=&to=&limit=` | None | Time-bounded readings, oldest first; maximum 2000 |
| GET | `/api/system/status` | None | Online state, threshold and health counters |
| GET | `/api/telemetry/raw-log?limit=` | `x-admin-key` | Bounded in-memory payload/validation diagnostics with key-like values redacted |

## Dashboard status priority

| Priority | State | Condition | Why it is shown |
|---:|---|---|---|
| 1 | `NO_DATA` | No reading exists | Do not imply that unavailable readings are zero |
| 2 | `OFFLINE` | Device has exceeded the configured offline timeout | Retain last known values but label them stale |
| 3 | `SENSOR_FAULT` | Either sensor health flag is false | Mark the affected sensor disconnected; preserve null gaps |
| 4 | `LOW_PRESSURE` | Valid pressure is below configured threshold | Clearly identify a possible low-pressure condition |
| 5 | `NORMAL` | Reading is present, device online, sensors healthy, pressure at/above threshold | State that readings are within configured range |

Sensor health and sensor value are separate. A disconnected sensor is represented by `null` plus a false health flag, not zero; zero is a valid measured reading and must not hide a disconnection.
