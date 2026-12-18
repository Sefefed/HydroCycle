export default function RangeSelector({ value, onChange }) {
  const ranges = [
    ['5m', '5 min'],
    ['1h', '1 h'],
    ['24h', '24 h'],
  ]
  return (
    <div className="range-selector" aria-label="Chart time range">
      {ranges.map(([key, label]) => (
        <button key={key} type="button" className={value === key ? 'active' : ''} aria-pressed={value === key} onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </div>
  )
}
