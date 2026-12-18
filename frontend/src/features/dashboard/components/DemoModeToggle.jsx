export default function DemoModeToggle({ enabled, onChange, highlighted = false }) {
  return (
    <label className={`demo-toggle ${highlighted ? 'is-highlighted' : ''}`}>
      <span>
        <strong>Demo mode</strong>
        <small>Generate clearly labelled simulated readings</small>
      </span>
      <input type="checkbox" checked={enabled} onChange={(event) => onChange(event.target.checked)} />
      <span className="demo-switch" aria-hidden="true"><span /></span>
    </label>
  )
}
