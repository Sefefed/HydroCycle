import { Icon } from '../../../components/common/Icon.jsx'

export default function ErrorState({ title = 'Cannot reach the server', detail, onRetry }) {
  return (
    <section className="error-state" role="alert">
      <span className="error-state__icon"><Icon name="wifiOff" size={26} /></span>
      <div>
        <h2>{title}</h2>
        <p>{detail || 'Check that the backend is running and try again.'}</p>
      </div>
      <button type="button" className="button button--primary" onClick={onRetry}>
        <Icon name="refresh" size={18} />
        Retry
      </button>
    </section>
  )
}
