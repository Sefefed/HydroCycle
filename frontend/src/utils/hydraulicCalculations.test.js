import { describe, expect, it } from 'vitest'
import { calculateHydraulics } from './hydraulicCalculations.js'

const normalInputs = {
  flowRateLpm: 20,
  staticHeadM: 5,
  targetVelocityMps: 1,
  streamDepthM: 0.5,
  pipeLengthM: 20,
  elbowsCount: 0,
  elbowK: 0.9,
  valvesCount: 0,
  valveK: 0.2,
  teesCount: 0,
  teeK: 1.8,
  roughnessMm: 0.0015,
}

describe('calculateHydraulics', () => {
  it('matches the independent ideal-diameter hand check', () => {
    const result = calculateHydraulics(normalInputs)
    // Q = 20/60000 = 0.000333333 m^3/s; D = sqrt(4Q/(pi*1)) = 0.020606 m.
    expect(result.idealDiameterMm).toBeCloseTo(20.606, 2)
    expect(result.valid).toBe(true)
  })

  it('matches a separately worked Darcy-Weisbach example', () => {
    const result = calculateHydraulics(normalInputs)
    // Hand values: Q=20/60000=0.00033333 m3/s; D=26 mm => V=0.62783 m/s and Re=16258.55.
    // Swamee-Jain gives f=0.027341; hf=0.42253 m for 20 m; static+losses=5.42253 m.
    // Head-to-pressure: 5.42253*0.0980665=0.53177 bar. No fittings are counted in this case.
    expect(result.recommended.nominalOdMm).toBe(32)
    expect(result.recommended.velocity).toBeCloseTo(0.62783, 4)
    expect(result.recommended.Re).toBeCloseTo(16258.55, 1)
    expect(result.recommended.f).toBeCloseTo(0.027341, 5)
    expect(result.recommended.hf).toBeCloseTo(0.42253, 4)
    expect(result.recommended.H_total).toBeCloseTo(5.42253, 4)
    expect(result.recommended.pressureBar).toBeCloseTo(0.53177, 4)
  })

  it('increases friction loss when pipe length increases', () => {
    const shortRun = calculateHydraulics(normalInputs)
    const longRun = calculateHydraulics({ ...normalInputs, pipeLengthM: 200 })
    expect(longRun.recommended.hf).toBeGreaterThan(shortRun.recommended.hf)
  })

  it('decreases velocity and friction loss with a larger selected diameter', () => {
    const result = calculateHydraulics(normalInputs)
    const smaller = result.candidates.find((candidate) => candidate.nominalOdMm === 32)
    const larger = result.candidates.find((candidate) => candidate.nominalOdMm === 40)
    expect(larger.velocity).toBeLessThan(smaller.velocity)
    expect(larger.hf).toBeLessThan(smaller.hf)
  })

  it('uses the laminar Darcy friction factor when Reynolds is below 2000', () => {
    const result = calculateHydraulics({ ...normalInputs, flowRateLpm: 0.01 })
    expect(result.recommended.regime).toBe('laminar')
    expect(result.recommended.f).toBeCloseTo(64 / result.recommended.Re, 10)
  })

  it('returns field errors and finite-safe outputs for invalid inputs', () => {
    const result = calculateHydraulics({ ...normalInputs, flowRateLpm: '', pipeLengthM: -1 })
    expect(result.valid).toBe(false)
    expect(result.errors.some((error) => error.field === 'flowRateLpm')).toBe(true)
    expect(result.errors.some((error) => error.field === 'pipeLengthM')).toBe(true)
    expect(JSON.stringify(result)).not.toContain('NaN')
  })

  it('converts discharge and head pressure units', () => {
    const result = calculateHydraulics(normalInputs)
    expect(result.dischargeM3s).toBeCloseTo(0.0003333333, 10)
    expect(result.recommended.pressureBar).toBeCloseTo(result.recommended.H_total * 0.0980665, 10)
    expect(result.steps.some((step) => step.name === 'Pressure equivalent')).toBe(true)
  })

  it('selects the smallest standard size that meets the ideal diameter', () => {
    const result = calculateHydraulics(normalInputs)
    expect(result.recommended.nominalOdMm).toBe(32)
    expect(result.candidates.map((candidate) => candidate.nominalOdMm)).toEqual([25, 32, 40])
  })

  it('warns when the ideal diameter exceeds all standard sizes', () => {
    const result = calculateHydraulics({ ...normalInputs, flowRateLpm: 1000, targetVelocityMps: 0.5 })
    expect(result.recommended).toBeNull()
    expect(result.warnings.some((warning) => warning.includes('No standard PVC size'))).toBe(true)
  })

  it('warns when the ideal diameter is below the smallest standard size', () => {
    const result = calculateHydraulics({ ...normalInputs, flowRateLpm: 1, targetVelocityMps: 2.5 })
    expect(result.recommended.nominalOdMm).toBe(20)
    expect(result.warnings.some((warning) => warning.includes('smaller than the smallest'))).toBe(true)
  })

  it('returns a two-sentence explanation and warning details', () => {
    const result = calculateHydraulics({ ...normalInputs, pipeLengthM: 600 })
    expect(result.explanation.split('. ').length).toBeGreaterThanOrEqual(2)
    expect(result.warnings.some((warning) => warning.includes('500 m'))).toBe(true)
  })
})
