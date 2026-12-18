import { useState } from 'react'
import { Icon } from '../../../components/common/Icon.jsx'
import { calculateHydraulics, getDefaultHydraulicInputs } from '../../../utils/hydraulicCalculations.js'

// TODO-CONFIRM: Civil Engineering must define whether stream depth belongs in this pump model.
const FIELD_GROUPS = [
  {
    title: 'Flow and lift',
    description: 'Describe the water delivery target and site elevation.',
    fields: [
      { key: 'flowRateLpm', label: 'Target flow rate', unit: 'L/min', helper: 'How much water should reach the outlet?', step: 'any' },
      { key: 'staticHeadM', label: 'Static elevation head', unit: 'm', helper: 'Vertical lift from source surface to delivery point.', step: 'any' },
      { key: 'targetVelocityMps', label: 'Target velocity', unit: 'm/s', helper: 'Useful design target; typical range 0.6–1.5 m/s.', step: 'any' },
      { key: 'streamDepthM', label: 'Stream depth', unit: 'm', helper: 'Recorded for the design file only.', step: 'any' },
    ],
  },
  {
    title: 'Pipe and fittings',
    description: 'Account for the pipe route and fitting losses.',
    fields: [
      { key: 'pipeLengthM', label: 'Pipe length', unit: 'm', helper: 'Total length along the pipe route.', step: 'any' },
    ],
  },
]

const FITTINGS = [
  { count: 'elbowsCount', k: 'elbowK', label: '90° elbows', testId: 'elbows' },
  { count: 'valvesCount', k: 'valveK', label: 'Valves', testId: 'valves' },
  { count: 'teesCount', k: 'teeK', label: 'Tees', testId: 'tees' },
]

function Field({ field, value, onChange, error }) {
  const errorId = `${field.key}-error`
  return (
    <div className={`calculator-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={field.key}>{field.label}</label>
      <div className="calculator-input-wrap">
        <input
          id={field.key}
          name={field.key}
          type="number"
          inputMode="decimal"
          step={field.step}
          value={value}
          onChange={(event) => onChange(field.key, event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : `${field.key}-help`}
        />
        <span className="input-unit">{field.unit}</span>
      </div>
      {error
        ? <p id={errorId} className="field-error"><Icon name="warning" size={14} />{error}</p>
        : <p id={`${field.key}-help`} className="field-help">{field.helper}</p>}
    </div>
  )
}

function FittingRow({ fitting, values, onChange, errors }) {
  const countField = { key: fitting.count, label: `${fitting.label} (count)`, unit: 'qty', helper: '', step: '1' }
  const kField = { key: fitting.k, label: `${fitting.label} loss coefficient K`, unit: 'K', helper: '', step: 'any' }
  return (
    <div className="fitting-row">
      <div className="fitting-name">{fitting.label}</div>
      <Field field={countField} value={values[fitting.count]} onChange={onChange} error={errors[fitting.count]} />
      <Field field={kField} value={values[fitting.k]} onChange={onChange} error={errors[fitting.k]} />
    </div>
  )
}

function format(value, digits = 2) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '—'
}

function formatStepResult(step) {
  if (typeof step.result !== 'number' || !Number.isFinite(step.result)) return '—'
  if (step.name === 'Discharge conversion') return `${step.result.toExponential(3)} ${step.unit}`
  if (step.name === 'Reynolds number') return `${Math.round(step.result).toLocaleString()} ${step.unit}`
  const digits = step.name.includes('diameter') || step.name === 'Selected standard pipe' ? 2 : 3
  return `${format(step.result, digits)} ${step.unit}`
}

function buildCopyText(result) {
  const lines = [
    'Hydro-Cycling preliminary pipe estimate',
    `Inputs: flow ${result.inputsEcho.flowRateLpm} L/min; static head ${result.inputsEcho.staticHeadM} m; velocity target ${result.inputsEcho.targetVelocityMps} m/s; length ${result.inputsEcho.pipeLengthM} m; stream depth ${result.inputsEcho.streamDepthM} m (recorded only).`,
    `Ideal internal diameter: ${format(result.idealDiameterMm, 2)} mm.`,
    result.recommended
      ? `Recommendation: ${result.recommended.nominalOdMm} mm PVC, ${result.recommended.internalDiameterMm} mm internal diameter; velocity ${format(result.recommended.velocity)} m/s; total head ${format(result.recommended.H_total)} m; pressure ${format(result.recommended.pressureBar)} bar.`
      : 'Recommendation: no listed standard pipe size meets the estimate.',
    `Explanation: ${result.explanation}`,
    ...result.warnings.map((warning) => `Warning: ${warning}`),
    'Preliminary estimate only; review with the Civil Engineering team before construction.',
  ]
  return lines.join('\n')
}

function ResultsPanel({ result, onCopy, copyMessage }) {
  if (!result) {
    return (
      <section className="calculator-result-card calculator-result-card--empty" aria-label="Recommendation">
        <div className="result-eyebrow"><span className="result-index">02</span><span>ENGINEERING SUMMARY</span></div>
        <div className="calculator-empty">
          <div className="calculator-empty__icon"><Icon name="gauge" size={28} /></div>
          <h2>Your recommendation will appear here</h2>
          <p>Enter the site conditions, then calculate to see the pipe-size comparison and the reasoning behind it.</p>
        </div>
      </section>
    )
  }

  if (!result.valid) {
    return (
      <section className="calculator-result-card calculator-result-card--empty" aria-label="Recommendation">
        <div className="result-eyebrow"><span className="result-index">02</span><span>ENGINEERING SUMMARY</span></div>
        <div className="calculator-empty">
          <div className="calculator-empty__icon calculator-empty__icon--warning"><Icon name="warning" size={28} /></div>
          <h2>Check the highlighted inputs</h2>
          <p>Fix the input errors before generating a recommendation.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="calculator-result-card" aria-label="Recommendation">
      <div className="result-eyebrow"><span className="result-index">02</span><span>ENGINEERING SUMMARY</span></div>
      <div className="based-on">BASED ON: Q {result.inputsEcho.flowRateLpm} L/MIN · H {result.inputsEcho.staticHeadM} M · L {result.inputsEcho.pipeLengthM} M</div>

      {result.recommended ? (
        <div className="recommendation-hero">
          <div className="recommendation-label"><Icon name="check" size={16} /> RECOMMENDED PIPE</div>
          <div className="recommendation-size">{result.recommended.nominalOdMm}<span>mm</span></div>
          <div className="recommendation-subtitle">PVC nominal OD <span>·</span> Internal Ø {result.recommended.internalDiameterMm.toFixed(1)} mm</div>
          <div className="recommendation-stats">
            <div><span>VELOCITY</span><strong>{format(result.recommended.velocity)} <small>m/s</small></strong></div>
            <div><span>TOTAL HEAD</span><strong>{format(result.recommended.H_total)} <small>m</small></strong></div>
            <div><span>REQUIRED</span><strong>{format(result.recommended.pressureBar)} <small>bar</small></strong></div>
          </div>
        </div>
      ) : (
        <div className="no-size-callout">
          <Icon name="warning" size={22} />
          <div><strong>No listed standard size fits this estimate</strong><span>Consider a larger pipe catalogue or revised design inputs.</span></div>
        </div>
      )}

      {result.warnings.length > 0 && (
        <section className="calculator-warnings" aria-label="Warnings">
          <h3><Icon name="warning" size={17} /> Review these design considerations</h3>
          {result.warnings.map((warning) => (
            <div className="calculator-warning" key={warning}><Icon name="warning" size={16} /><span>{warning}</span></div>
          ))}
        </section>
      )}

      <section className="why-size">
        <h3>Why this size?</h3>
        <p>{result.explanation}</p>
      </section>

      <section className="comparison-section">
        <div className="comparison-heading">
          <div><span className="metric-kicker">OPTIONS AT A GLANCE</span><h3>Pipe size comparison</h3></div>
          <span className="scroll-hint">Scroll table →</span>
        </div>
        <div className="comparison-scroll" tabIndex="0" role="region" aria-label="Scrollable pipe size comparison">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Nominal</th><th>ID (mm)</th><th>V (m/s)</th><th>Re</th><th>hf (m)</th><th>hm (m)</th><th>Total (m)</th><th>Pressure</th><th>Note</th>
              </tr>
            </thead>
            <tbody>
              {result.candidates.map((candidate) => {
                const preferred = candidate.nominalOdMm === result.recommended?.nominalOdMm
                const note = preferred
                  ? 'PREFERRED'
                  : !result.recommended || candidate.nominalOdMm < result.recommended.nominalOdMm
                    ? 'Too small'
                    : 'Larger'
                return (
                  <tr key={candidate.nominalOdMm} className={preferred ? 'is-preferred' : ''}>
                    <td>{preferred && <span className="preferred-marker">✓</span>}{candidate.nominalOdMm} mm</td>
                    <td>{candidate.internalDiameterMm.toFixed(1)}</td>
                    <td>{format(candidate.velocity)}</td>
                    <td>{Math.round(candidate.Re).toLocaleString()}</td>
                    <td>{format(candidate.hf)}</td>
                    <td>{format(candidate.hm)}</td>
                    <td>{format(candidate.H_total)}</td>
                    <td>{format(candidate.pressureBar)} bar</td>
                    <td><span className={preferred ? 'table-note preferred' : 'table-note'}>{note}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <details className="calculation-steps">
        <summary><span><span className="steps-count">{result.steps.length}</span> Show calculation steps</span><span className="details-chevron">⌄</span></summary>
        <ol>
          {result.steps.map((step, index) => (
            <li key={step.name}>
              <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
              <div><strong>{step.name}</strong><code>{step.formula}</code><small>{step.substituted}</small></div>
              <b>{formatStepResult(step)}</b>
            </li>
          ))}
        </ol>
      </details>

      <div className="result-actions">
        <button type="button" className="button button--secondary" onClick={onCopy}><Icon name="info" size={16} />Copy results</button>
        <button type="button" className="button button--secondary" onClick={() => window.print()}><Icon name="info" size={16} />Print estimate</button>
        {copyMessage && <span className="copy-feedback" role="status">{copyMessage}</span>}
      </div>
    </section>
  )
}

export default function CalculatorPage() {
  const [values, setValues] = useState(() => Object.fromEntries(
    Object.entries(getDefaultHydraulicInputs()).map(([key, value]) => [key, String(value)]),
  ))
  const [result, setResult] = useState(null)
  const [copyMessage, setCopyMessage] = useState('')
  const errors = Object.fromEntries((result?.errors || []).map((error) => [error.field, error.message]))

  function updateField(key, value) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function submit(event) {
    event.preventDefault()
    setCopyMessage('')
    setResult(calculateHydraulics(values))
  }

  function reset() {
    setValues(Object.fromEntries(
      Object.entries(getDefaultHydraulicInputs()).map(([key, value]) => [key, String(value)]),
    ))
    setResult(null)
    setCopyMessage('')
  }

  async function copyResults() {
    try {
      await navigator.clipboard.writeText(buildCopyText(result))
      setCopyMessage('Results copied')
    } catch {
      setCopyMessage('Copy was blocked by the browser. Select and copy the result text manually.')
    }
  }

  return (
    <main className="calculator-page">
      <div className="calculator-shell">
        <section className="preliminary-banner">
          <span className="preliminary-icon"><Icon name="info" size={22} /></span>
          <div><strong>Preliminary estimate</strong><p>For early design guidance only. Must be reviewed by the Civil Engineering team before construction.</p></div>
          <span className="preliminary-tag">DESIGN AID</span>
        </section>

        <header className="calculator-intro">
          <div>
            <span className="calculator-overline">HYDRAULIC DESIGN TOOL</span>
            <h1>Pipe sizing, <em>made clear.</em></h1>
            <p>Explore an initial PVC pipe recommendation and see exactly how the engineering estimate is built.</p>
          </div>
          <div className="calculator-intro-mark" aria-hidden="true"><Icon name="flow" size={34} /></div>
        </header>

        <form id="calculator-form" className="calculator-workspace" onSubmit={submit} noValidate>
          <div className="calculator-input-column">
            {FIELD_GROUPS.map((group) => (
              <section className="calculator-form-card" key={group.title}>
                <div className="form-section-heading">
                  <span className="form-section-index">{group.title === 'Flow and lift' ? '01' : '02'}</span>
                  <div><h2>{group.title}</h2><p>{group.description}</p></div>
                </div>
                <div className="form-fields">
                  {group.fields.map((field) => (
                    <Field key={field.key} field={field} value={values[field.key]} onChange={updateField} error={errors[field.key]} />
                  ))}
                </div>
                {group.title === 'Flow and lift' && (
                  <div className="stream-depth-note">
                    <Icon name="info" size={16} />
                    <p>Stream depth is recorded for the design file. How it affects the pump model must be defined by the Civil Engineering team.</p>
                  </div>
                )}
                {group.title === 'Pipe and fittings' && (
                  <>
                    <div className="form-fields">
                      {FITTINGS.map((fitting) => (
                        <FittingRow key={fitting.testId} fitting={fitting} values={values} onChange={updateField} errors={errors} />
                      ))}
                    </div>
                    <details className="advanced-settings">
                      <summary><span>Advanced pipe properties</span><span className="details-chevron">⌄</span></summary>
                      <div className="advanced-content">
                        <Field
                          field={{ key: 'roughnessMm', label: 'Pipe roughness', unit: 'mm', helper: 'PVC reference roughness. Verify with the pipe supplier.', step: 'any' }}
                          value={values.roughnessMm}
                          onChange={updateField}
                          error={errors.roughnessMm}
                        />
                      </div>
                    </details>
                  </>
                )}
              </section>
            ))}
            <div className="calculator-form-actions">
              <button type="button" className="button button--secondary" onClick={reset}>Reset inputs</button>
              <button type="submit" className="button button--primary calculate-button"><Icon name="refresh" size={18} />Calculate recommendation</button>
            </div>
          </div>

          <div className="calculator-result-column">
            <ResultsPanel result={result} onCopy={copyResults} copyMessage={copyMessage} />
          </div>
        </form>

        <div className="calculator-mobile-action">
          <button type="submit" form="calculator-form" className="button button--primary">
            <Icon name="refresh" size={18} />Calculate recommendation
          </button>
        </div>
      </div>
    </main>
  )
}
