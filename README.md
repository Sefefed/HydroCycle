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
Set-Location frontend
npm test
```

Backend tests will be added in later phases.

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

## Status

Phases 3, 4, and 5 provide the ESP32 telemetry simulator, responsive live dashboard, and preliminary hydraulic calculator, respectively.