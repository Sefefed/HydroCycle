# Hydro-Cycling Monitor

IETP Group 74 prototype for a smart electricity-free water pump. The system contains a React/Vite dashboard and pipe-sizing calculator, plus a Node/Express/Socket.IO backend for ESP32 telemetry.

## Prerequisites

- Node.js LTS
- npm

## Install

```powershell
Set-Location backend
npm install
Copy-Item .env.example .env

Set-Location ../frontend
npm install
Copy-Item .env.example .env
```

## Run locally

Use separate terminals:

```powershell
Set-Location backend
npm run dev
```

```powershell
Set-Location frontend
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Health check: `GET http://localhost:5000/api/health`

## Test

```powershell
npm test
npm --prefix frontend run build
```

The root `npm test` runs simulator, backend, frontend, and end-to-end smoke tests. The smoke test starts its own isolated backend on a free local port and stops it when done.

## Environment variables

Backend values are in `backend/.env.example`. Frontend values are in `frontend/.env.example`. Secrets belong only in `backend/.env`; never place secrets in frontend code or commit them.

## Quick telemetry check

With the backend running:

```powershell
$body = @{
  deviceId = 'IETP-G74-ESP32'
  flowRate = 18.5
  pressure = 0.42
  flowSensorOk = $true
  pressureSensorOk = $true
} | ConvertTo-Json

Invoke-RestMethod -Uri 'http://localhost:5000/api/telemetry' -Method Post `
  -Headers @{ 'x-api-key' = 'dev-device-key-placeholder' } `
  -ContentType 'application/json' -Body $body

Invoke-RestMethod -Uri 'http://localhost:5000/api/telemetry/latest'
Invoke-RestMethod -Uri 'http://localhost:5000/api/system/status'
```

## ESP32 integration

ESP32 firmware is outside this software scope. Follow `docs/ESP32_CONTRACT.md` and `docs/API_CONTRACT.md`.

For a real-device test, connect the backend laptop and ESP32 to the same trusted **2.4 GHz Wi-Fi** network. Point firmware at the laptop's LAN IPv4 address, not `localhost` (for example `http://192.168.1.20:5000`). On Windows, find the IPv4 address with `ipconfig`; allow inbound TCP port 5000 in the private-network firewall profile if needed. Keep the laptop awake during the test. Do not expose this prototype backend to the public internet.

Never connect more than **3.3 V** to an ESP32 GPIO. The Electrical team must verify the divider and sensor wiring. Keep `CALIBRATION_ENABLED=false` until Electrical confirms pulses per litre and the pressure transducer/divider transfer function. Calibration configuration is documented in `backend/.env.example`; when enabled it requires explicit values for `PULSES_PER_LITRE`, `PRESSURE_V_MIN`, and `PRESSURE_V_MAX`.

### Device troubleshooting

| Symptom | Likely cause | What to check |
|---|---|---|
| HTTP 401 | Device API key missing or different from `DEVICE_API_KEY` | Compare the ESP32 `x-api-key` header with the backend `.env`; restart the backend after changing it. |
| Connection refused | Wrong laptop IP, backend stopped, or firewall blocking port 5000 | Check `/api/health` from the laptop and the laptop's current LAN IPv4 address; allow port 5000 on the private network. |
| ESP32 cannot join Wi-Fi | ESP32 is trying to use a 5 GHz network | Use a 2.4 GHz SSID and confirm its credentials. |
| Sensor reading stays at zero | Wiring, sensor power, pulse capture, calibration, or sensor-health logic issue | Electrical team checks wiring and raw readings; disconnected/invalid sensors must be flagged false and sent as null, not healthy zero. |
| Dashboard says device offline | No accepted telemetry arrived before `DEVICE_OFFLINE_SECONDS` | Check send interval, device network reachability, API key, and server logs; configure the timeout longer than expected retry gaps. |
| HTTPS dashboard cannot call HTTP backend | Browser mixed-content policy | Serve the backend over HTTPS too, or run both on the local HTTP network for the demo. |

## Simulator

Start the backend, then run one scenario from the repository root:

```powershell
npm run sim:normal
npm run sim:low
npm run sim:flap
npm run sim:fault
npm run sim:offline
npm run sim:invalid
```

Available overrides:

```powershell
node tools/simulator.js --scenario normal --interval 5 --backend http://localhost:5000 --key dev-device-key-placeholder --device IETP-G74-ESP32
```

Environment variables `BACKEND_URL`, `DEVICE_API_KEY`, `DEVICE_ID`, and `SIMULATOR_INTERVAL` are also supported.

## Deployment

### Option A — Laptop hotspot / local demo (recommended)

1. Connect the laptop and ESP32 to the same trusted **2.4 GHz** Wi-Fi network. The laptop may provide a private hotspot if it supports 2.4 GHz. Keep the laptop awake and do not expose this prototype to the public internet.
2. Find the laptop's IPv4 address on that network with `ipconfig`. Use the address on the same adapter the ESP32 joins (for example `192.168.1.20`), not `localhost`.
3. In `backend/.env`, set a private `DEVICE_API_KEY`, a separate `ADMIN_KEY`, the accepted `DEVICE_ID`, and `CLIENT_ORIGIN=http://<LAPTOP-IP>:4173`. Permit inbound TCP ports 5000 and 4173 in Windows Firewall for the trusted private network only.
4. In `frontend/.env`, set `VITE_API_URL=http://<LAPTOP-IP>:5000` and `VITE_TIMEZONE=Africa/Addis_Ababa`. These frontend values are embedded at build time, so rebuild after changing them.
5. From the repository root, build and start the apps in separate terminals:

   ```powershell
   npm --prefix backend start
   npm --prefix frontend run build
   npm --prefix frontend run preview -- --host 0.0.0.0
   ```

   Open `http://<LAPTOP-IP>:4173` on the laptop or phone. Confirm `http://<LAPTOP-IP>:5000/api/health` returns `{"status":"ok",...}`. If using a different preview port, update `CLIENT_ORIGIN` and the firewall rule to match.
6. First run `npm run sim:normal` from the repository root and verify live readings. Stop the simulator before turning on the ESP32 to avoid confusing simulated and real data. Confirm the device sends its matching key, device ID, and processed values in L/min and bar.

### Option B — Hosted services (optional)

Provider free-tier availability and limits change; check the current provider terms before relying on a free plan. A typical prototype arrangement is a Node service on Render, Railway, or Fly, MongoDB Atlas for storage, and a static React site on Vercel or Netlify.

1. Create a MongoDB database and allow connections only from the selected backend provider where possible.
2. Deploy the `backend` directory with `npm install` and start command `npm run start`. Configure `PORT` as supplied by the provider, plus `MONGODB_URI`, `DEVICE_API_KEY`, `ADMIN_KEY`, `DEVICE_ID`, `CLIENT_ORIGIN`, `LOW_PRESSURE_BAR`, `DEVICE_OFFLINE_SECONDS`, `MAX_FLOW_LPM`, and `ACCEPT_NUMERIC_STRINGS`. Leave calibration disabled until the Electrical team confirms its values.
3. Deploy the `frontend` directory with install command `npm install`, build command `npm run build`, and output directory `dist`. Set `VITE_API_URL` to the backend's public **HTTPS** URL and `VITE_TIMEZONE` to the chosen display time zone. Set backend `CLIENT_ORIGIN` to the exact deployed frontend origin, then redeploy the backend if it changes.
4. Configure the ESP32 to reach the HTTPS backend and use the same `DEVICE_API_KEY`. Verify the provider supports persistent Socket.IO connections and suitable inbound requests.

Free services can sleep or cold-start, delaying readings and triggering the configured offline state. A browser page served over HTTPS cannot call an HTTP backend because browsers block mixed content; both URLs must use HTTPS when hosted.

## Current status

The software pipeline, simulator, dashboard, calculator, and prototype hardening are implemented. The simulator and automated tests are verified; physical ESP32 connectivity, sensor wiring/calibration, and pump performance still require the hardware tests in `docs/HARDWARE_TEST_PLAN.md`. Calculator recommendations remain preliminary and require Civil Engineering review.