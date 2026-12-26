# Software Architecture

```mermaid
flowchart LR
  ESP[ESP32 sensors\nflow pulses + pressure voltage] -->|HTTP POST /api/telemetry\nx-api-key| API[Node / Express API]
  API --> VALIDATE[Authenticate + validate]
  VALIDATE --> STORE[(MongoDB optional\nor in-memory ring buffer)]
  API --> REST[Latest / history / status REST]
  API --> SOCKET[Socket.IO live events]
  REST --> DASH[React dashboard]
  SOCKET --> DASH
  CALC[React pipe-sizing calculator\nbrowser-only] -. no backend dependency .-> USER[Farmer / operator / advisor]
  DASH --> USER
```

The browser never talks directly to the ESP32 or MongoDB. The backend applies server receipt time, validates each authenticated device payload, stores accepted readings, and emits live updates. If MongoDB is not configured, the prototype uses a bounded in-memory ring buffer. The calculator runs locally in the frontend.
