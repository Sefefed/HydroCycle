import {
  DEFAULT_FITTING_K,
  DEFAULT_PIPE_ROUGHNESS_MM,
  GRAVITY_MPS2,
  HEAD_TO_BAR,
  KINEMATIC_VISCOSITY_M2PS,
} from './hydraulicConstants.js'
import { PVC_SIZES } from './pvcSizes.js'

// This calculator provides preliminary sizing guidance and is not construction approval.
const FIELD_RULES = [
  ['flowRateLpm', 'Target flow rate', (value) => value > 0 && value <= 1000, 'must be greater than 0 and no more than 1000 L/min'],
  ['staticHeadM', 'Static elevation head', (value) => value >= 0 && value <= 200, 'must be between 0 and 200 m'],
  ['targetVelocityMps', 'Target velocity', (value) => value >= 0.5 && value <= 2.5, 'must be between 0.5 and 2.5 m/s'],
  ['streamDepthM', 'Stream depth', (value) => value > 0, 'must be greater than 0 m'],
  ['pipeLengthM', 'Pipe length', (value) => value > 0 && value <= 10000, 'must be greater than 0 and no more than 10,000 m'],
  ['elbowsCount', '90 degree elbows', (value) => Number.isInteger(value) && value >= 0, 'must be a non-negative whole number'],
  ['elbowK', 'Elbow K value', (value) => value >= 0, 'must be a non-negative number'],
  ['valvesCount', 'Valves', (value) => Number.isInteger(value) && value >= 0, 'must be a non-negative whole number'],
  ['valveK', 'Valve K value', (value) => value >= 0, 'must be a non-negative number'],
  ['teesCount', 'Tees', (value) => Number.isInteger(value) && value >= 0, 'must be a non-negative whole number'],
  ['teeK', 'Tee K value', (value) => value >= 0, 'must be a non-negative number'],
  ['roughnessMm', 'Pipe roughness', (value) => value > 0, 'must be greater than 0 mm'],
]

export function getDefaultHydraulicInputs() {
  return {
    flowRateLpm: 20,
    staticHeadM: 5,
    targetVelocityMps: 1.0,
    streamDepthM: 0.5,
    pipeLengthM: 20,
    elbowsCount: 0,
    elbowK: DEFAULT_FITTING_K.elbows,
    valvesCount: 0,
    valveK: DEFAULT_FITTING_K.valves,
    teesCount: 0,
    teeK: DEFAULT_FITTING_K.tees,
    roughnessMm: DEFAULT_PIPE_ROUGHNESS_MM,
  }
}

function normalizeInputs(inputs) {
  const normalized = {}
  const errors = []

  FIELD_RULES.forEach(([field, label, isValid, message]) => {
    const raw = inputs?.[field]
    const value = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN
    normalized[field] = value
    if (!Number.isFinite(value) || !isValid(value)) {
      errors.push({ field, label, message: `${label} ${message}.` })
    }
  })

  return { normalized, errors }
}

function frictionFactor(reynolds, roughnessM, diameterM) {
  if (reynolds < 2000) return { value: 64 / reynolds, regime: 'laminar' }
  const term = roughnessM / (3.7 * diameterM) + 5.74 / (reynolds ** 0.9)
  const value = 0.25 / (Math.log10(term) ** 2)
  return { value, regime: reynolds < 4000 ? 'transition' : 'turbulent' }
}

function analyzeSize(size, inputs, dischargeM3s, totalMinorK, roughnessM) {
  const diameterM = size.internalDiameterMm / 1000
  const area = Math.PI * diameterM ** 2 / 4
  const velocity = dischargeM3s / area
  const reynolds = velocity * diameterM / KINEMATIC_VISCOSITY_M2PS
  const friction = frictionFactor(reynolds, roughnessM, diameterM)
  const velocityHead = velocity ** 2 / (2 * GRAVITY_MPS2)
  const frictionHeadLoss = friction.value * (inputs.pipeLengthM / diameterM) * velocityHead
  const minorLosses = totalMinorK * velocityHead
  const totalHead = inputs.staticHeadM + frictionHeadLoss + minorLosses
  const pressureBar = totalHead * HEAD_TO_BAR

  return {
    nominalOdMm: size.nominalOdMm,
    wallMm: size.wallMm,
    internalDiameterMm: size.internalDiameterMm,
    velocity,
    Re: reynolds,
    regime: friction.regime,
    f: friction.value,
    hf: frictionHeadLoss,
    hm: minorLosses,
    H_total: totalHead,
    pressure: pressureBar,
    pressureBar,
  }
}

function makeWarnings(inputs, idealDiameterMm, recommended) {
  const warnings = []
  if (!recommended) {
    warnings.push(`No standard PVC size is large enough for the ideal ${idealDiameterMm.toFixed(1)} mm internal diameter.`)
    return warnings
  }
  if (idealDiameterMm < PVC_SIZES[0].internalDiameterMm) {
    warnings.push('The ideal diameter is smaller than the smallest standard PVC size; the minimum listed size is shown.')
  }
  if (recommended.velocity < 0.6) warnings.push('Velocity below 0.6 m/s may increase sediment risk.')
  if (recommended.velocity > 1.5) warnings.push('Velocity above 1.5 m/s may increase erosion or water-hammer risk.')
  const losses = recommended.hf + recommended.hm
  const lossRatio = losses / Math.max(inputs.staticHeadM, 0.1)
  if (lossRatio > 0.3) warnings.push('Estimated pipe and fitting losses exceed 30% of static head; review the selected size and route.')
  if (recommended.Re >= 2000 && recommended.Re <= 4000) warnings.push('Reynolds number is in the transition zone (2000–4000); flow behavior is less predictable.')
  if (inputs.pipeLengthM > 500) warnings.push('Pipe length exceeds 500 m; verify route assumptions and cumulative losses.')
  if (
    inputs.flowRateLpm >= 900
    || inputs.staticHeadM >= 180
    || inputs.pipeLengthM >= 9000
    || inputs.targetVelocityMps <= 0.6
    || inputs.targetVelocityMps >= 2.4
  ) {
    warnings.push('One or more inputs are near the edge of the validated calculator range.')
  }
  return warnings
}

function createSteps(inputs, dischargeM3s, idealDiameterM, recommended, totalMinorK) {
  const selectedSize = recommended ? `${recommended.nominalOdMm} mm OD, ${recommended.internalDiameterMm} mm ID` : 'No standard size available'
  return [
    {
      name: 'Discharge conversion',
      formula: 'Q [m³/s] = Q [L/min] / 60000',
      substituted: `${inputs.flowRateLpm} / 60000`,
      result: dischargeM3s,
      unit: 'm³/s',
    },
    {
      name: 'Ideal internal diameter',
      formula: 'D = sqrt(4Q / (πV))',
      substituted: `sqrt(4 × ${dischargeM3s.toPrecision(5)} / (π × ${inputs.targetVelocityMps}))`,
      result: idealDiameterM * 1000,
      unit: 'mm',
    },
    {
      name: 'Selected standard pipe',
      formula: 'Smallest standard internal diameter >= ideal diameter',
      substituted: `${idealDiameterM * 1000} mm ideal → ${selectedSize}`,
      result: recommended?.internalDiameterMm ?? null,
      unit: 'mm internal diameter',
    },
    ...(recommended ? [
      {
        name: 'Actual velocity',
        formula: 'V = Q / A; A = πD² / 4',
        substituted: `${dischargeM3s.toPrecision(5)} / (π × ${(recommended.internalDiameterMm / 1000).toFixed(4)}² / 4)`,
        result: recommended.velocity,
        unit: 'm/s',
      },
      {
        name: 'Reynolds number',
        formula: 'Re = VD / ν',
        substituted: `${recommended.velocity.toFixed(4)} × ${(recommended.internalDiameterMm / 1000).toFixed(4)} / ${KINEMATIC_VISCOSITY_M2PS}`,
        result: recommended.Re,
        unit: 'dimensionless',
      },
      {
        name: 'Friction head loss',
        formula: 'hf = f × (L/D) × V² / (2g)',
        substituted: `${recommended.f.toFixed(5)} × (${inputs.pipeLengthM} / ${(recommended.internalDiameterMm / 1000).toFixed(4)}) × ${recommended.velocity.toFixed(4)}² / (2 × ${GRAVITY_MPS2})`,
        result: recommended.hf,
        unit: 'm',
      },
      {
        name: 'Minor losses',
        formula: 'hm = ΣK × V² / (2g)',
        substituted: `${totalMinorK.toFixed(3)} × ${recommended.velocity.toFixed(4)}² / (2 × ${GRAVITY_MPS2})`,
        result: recommended.hm,
        unit: 'm',
      },
      {
        name: 'Total head',
        formula: 'Htotal = Hstatic + hf + hm',
        substituted: `${inputs.staticHeadM} + ${recommended.hf.toFixed(3)} + ${recommended.hm.toFixed(3)}`,
        result: recommended.H_total,
        unit: 'm',
      },
      {
        name: 'Pressure equivalent',
        formula: 'P [bar] = 0.0980665 × H [m]',
        substituted: `0.0980665 × ${recommended.H_total.toFixed(3)}`,
        result: recommended.pressureBar,
        unit: 'bar',
      },
    ] : []),
  ]
}

function invalidResult(errors, inputs) {
  return {
    valid: false,
    errors,
    inputsEcho: inputs,
    dischargeM3s: null,
    idealDiameterMm: null,
    steps: [],
    candidates: [],
    recommended: null,
    warnings: [],
    explanation: '',
  }
}

export function calculateHydraulics(rawInputs, sizes = PVC_SIZES) {
  const { normalized: inputs, errors } = normalizeInputs(rawInputs)
  if (errors.length) return invalidResult(errors, inputs)

  const dischargeM3s = inputs.flowRateLpm / 60000
  const idealDiameterM = Math.sqrt((4 * dischargeM3s) / (Math.PI * inputs.targetVelocityMps))
  const idealDiameterMm = idealDiameterM * 1000
  const sortedSizes = [...sizes].sort((a, b) => a.internalDiameterMm - b.internalDiameterMm)
  const selectedIndex = sortedSizes.findIndex((size) => size.internalDiameterMm >= idealDiameterMm)

  const noStandardSizeFits = selectedIndex < 0
  const recommendationIndex = noStandardSizeFits ? -1 : Math.max(0, selectedIndex)
  const startIndex = noStandardSizeFits
    ? Math.max(0, sortedSizes.length - 3)
    : Math.max(0, recommendationIndex - 1)
  const endIndex = noStandardSizeFits
    ? sortedSizes.length
    : Math.min(sortedSizes.length, recommendationIndex + 2)

  const totalMinorK = inputs.elbowsCount * inputs.elbowK
    + inputs.valvesCount * inputs.valveK
    + inputs.teesCount * inputs.teeK
  const roughnessM = inputs.roughnessMm / 1000
  const candidates = sortedSizes
    .slice(startIndex, endIndex)
    .map((size) => analyzeSize(size, inputs, dischargeM3s, totalMinorK, roughnessM))
  const recommended = noStandardSizeFits
    ? null
    : candidates.find((candidate) => candidate.nominalOdMm === sortedSizes[recommendationIndex].nominalOdMm)
  const warnings = makeWarnings(inputs, idealDiameterMm, recommended)
  const steps = createSteps(inputs, dischargeM3s, idealDiameterM, recommended, totalMinorK)
  const explanation = recommended
    ? `For ${inputs.flowRateLpm} L/min at a target velocity of ${inputs.targetVelocityMps} m/s, the ideal internal diameter is ${idealDiameterMm.toFixed(1)} mm. The smallest listed standard pipe that meets this diameter is ${recommended.nominalOdMm} mm PVC (${recommended.internalDiameterMm} mm internal diameter), with calculated velocity ${recommended.velocity.toFixed(2)} m/s and total head ${recommended.H_total.toFixed(2)} m.`
    : `For ${inputs.flowRateLpm} L/min at a target velocity of ${inputs.targetVelocityMps} m/s, the ideal internal diameter is ${idealDiameterMm.toFixed(1)} mm. The largest listed standard internal diameter is ${sortedSizes.at(-1)?.internalDiameterMm ?? 0} mm, so no standard size meets this estimate.`

  return {
    valid: true,
    errors: [],
    inputsEcho: inputs,
    dischargeM3s,
    idealDiameterMm,
    totalMinorK,
    steps,
    candidates,
    recommended,
    warnings,
    explanation,
  }
}
