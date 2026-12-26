# ESP32-to-Dashboard Sequence

```mermaid
sequenceDiagram
  participant Device as ESP32
  participant API as Express backend
  participant Store as Telemetry store
  participant UI as React dashboard

  Device->>API: POST /api/telemetry + x-api-key + JSON
  API->>API: Authenticate, normalize configured inputs, validate fields
  alt Invalid reading
    API-->>Device: 400 with field-specific errors
    API->>API: Record rejected payload in bounded raw log
  else Identical reading and unchanged uptime
    API->>API: Refresh last-seen; do not store duplicate
    API-->>Device: 200 {ok:true, duplicate:true}
  else New reading
    API->>Store: Save reading with server receivedAt
    Store-->>API: Stored reading
    API-->>Device: 201 {ok:true}
    API-->>UI: telemetry:new
    API-->>UI: status:update
  end

  UI->>API: GET latest / history / system status
  API-->>UI: JSON readings and status
  UI->>UI: Derive NORMAL / LOW_PRESSURE / SENSOR_FAULT / OFFLINE state
```

Sensor faults use `null` with a separate false health flag; the UI never interprets a missing or invalid sensor as a measured zero.
