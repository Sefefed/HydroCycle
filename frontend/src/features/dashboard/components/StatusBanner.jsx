import { Icon } from '../../../components/common/Icon.jsx'

export default function StatusBanner({ status }) {
  return (
    <section className={`status-banner status-banner--${status.tone}`} role="status" aria-live="polite">
      <span className="status-banner__icon">
        <Icon name={status.tone === 'low' ? 'low' : status.tone === 'fault' ? 'off' : status.tone === 'offline' ? 'wifiOff' : 'check'} size={22} />
      </span>
      <div>
        <strong>{status.title}</strong>
        <span>{status.detail}</span>
      </div>
    </section>
  )
}
