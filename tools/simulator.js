import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

function readBackendEnv() {
  const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../backend/.env')
  if (!fs.existsSync(envPath)) return {}
  return Object.fromEntries(
    fs.readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const separator = line.indexOf('=')
        return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()]
      }),
  )
}

function parseArgs(argv) {
  const values = {}
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (!argument.startsWith('--')) continue
    const equalsIndex = argument.indexOf('=')
    if (equalsIndex >= 0) {
      values[argument.slice(2, equalsIndex)] = argument.slice(equalsIndex + 1)
    } else if (index + 1 < argv.length && !argv[index + 1].startsWith('--')) {
      values[argument.slice(2)] = argv[++index]
    }
  }
  return values
}

function noise(scale) {
  return (Math.random() - 0.5) * 2 * scale
}

export function createReading(scenario, elapsedSeconds, uptimeSec = 3600) {
  const normalFlow = 18 + noise(2)
  const normalPressure = 0.45 + noise(0.05)
  let flowRate = normalFlow
  let pressure = normalPressure
  let flowSensorOk = true
  let pressureSensorOk = true

  if (scenario === 'low-pressure') {
    const cycle = elapsedSeconds % 80
    if (cycle < 20) {
      pressure = 0.45 - (0.45 - 0.24) * (cycle / 20)
    } else if (cycle < 50) {
      pressure = 0.24 + noise(0.02)
    } else if (cycle < 70) {
      pressure = 0.24 + (0.36 - 0.24) * ((cycle - 50) / 20)
    } else {
      pressure = 0.36 + noise(0.03)
    }
  } else if (scenario === 'flapping') {
    pressure = Math.floor(elapsedSeconds / 4) % 2 === 0 ? 0.28 : 0.32
  } else if (scenario === 'flow-sensor-fault') {
    if (Math.floor(elapsedSeconds / 30) % 2 === 0) {
      flowSensorOk = false
      flowRate = null
    }
  } else if (scenario === 'pressure-sensor-fault') {
    if (Math.floor(elapsedSeconds / 30) % 2 === 0) {
      pressureSensorOk = false
      pressure = null
    }
  }

  return {
    deviceId: 'IETP-G74-ESP32',
    flowRate: flowRate === null ? null : Number(flowRate.toFixed(1)),
    pressure: pressure === null ? null : Number(pressure.toFixed(2)),
    flowSensorOk,
    pressureSensorOk,
    uptimeSec,
  }
}

export function createInvalidPayload(step) {
  const variants = [
    { deviceId: 'IETP-G74-ESP32', flowRate: -1, pressure: 0.42, flowSensorOk: true, pressureSensorOk: true },
    { deviceId: 'IETP-G74-ESP32', flowRate: '18.5', pressure: 0.42, flowSensorOk: true, pressureSensorOk: true },
    { deviceId: 'IETP-G74-ESP32', flowRate: null, pressure: null, flowSensorOk: false, pressureSensorOk: false },
  ]
  return variants[step % variants.length]
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const backendEnv = readBackendEnv()
  const validScenarios = new Set([
    'normal',
    'low-pressure',
    'flapping',
    'flow-sensor-fault',
    'pressure-sensor-fault',
    'offline',
    'invalid',
  ])
  const scenario = args.scenario || process.env.SCENARIO || 'normal'
  if (!validScenarios.has(scenario)) {
    throw new Error(`Unknown scenario "${scenario}". Use one of: ${[...validScenarios].join(', ')}`)
  }

  const backendUrl = (args.backend || args.url || process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/$/, '')
  const apiKey = args.key || process.env.DEVICE_API_KEY || backendEnv.DEVICE_API_KEY || 'dev-device-key-placeholder'
  const deviceId = args.device || process.env.DEVICE_ID || backendEnv.DEVICE_ID || 'IETP-G74-ESP32'
  const intervalSeconds = Number(args.interval || process.env.SIMULATOR_INTERVAL || 2)
  if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) {
    throw new Error('--interval must be a positive number')
  }

  const startedAt = Date.now()
  let step = 0
  console.log(`Simulator started: scenario=${scenario}, interval=${intervalSeconds}s, backend=${backendUrl}`)

  const tick = async () => {
    const elapsedSeconds = (Date.now() - startedAt) / 1000
    const uptimeSec = 3600 + Math.floor(elapsedSeconds)

    if (scenario === 'offline') {
      const cycle = elapsedSeconds % 120
      if (cycle < 60) {
        console.log(`${new Date().toISOString()} scenario=${scenario} waiting (offline simulation)`)
        step += 1
        return
      }
    }

    let payload
    let requestKey = apiKey
    if (scenario === 'invalid') {
      payload = createInvalidPayload(step)
      payload.deviceId = deviceId
      if (step % 4 === 3) requestKey = 'deliberately-wrong-key'
    } else {
      payload = createReading(scenario, elapsedSeconds, uptimeSec)
      payload.deviceId = deviceId
    }

    const summary = `flow=${payload.flowRate ?? 'null'} pressure=${payload.pressure ?? 'null'}`
    try {
      const response = await fetch(`${backendUrl}/api/telemetry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': requestKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      })
      console.log(`${new Date().toISOString()} scenario=${scenario} ${summary} HTTP ${response.status}`)
    } catch (error) {
      console.log(`${new Date().toISOString()} scenario=${scenario} ${summary} backend unavailable: ${error.message}; retrying`)
    }
    step += 1
  }

  await tick()
  setInterval(tick, intervalSeconds * 1000)
}

const isDirectRun = process.argv[1]
  && fileURLToPath(import.meta.url).replace(/\\/g, '/') === process.argv[1].replace(/\\/g, '/')
if (isDirectRun) {
  main().catch((error) => {
    console.error(`Simulator: ${error.message}`)
    process.exitCode = 1
  })
}
