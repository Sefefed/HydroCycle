export default function SimulatedBadge({ visible }) {
  if (!visible) return null
  return <div className="simulated-badge" role="status"><span />SIMULATED DATA</div>
}
