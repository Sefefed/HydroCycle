export function Icon({ name, size = 20, className = '' }) {
  const paths = {
    check: <><path d="M20 11.1V12a8 8 0 1 1-4.7-7.3"/><path d="m9 11 3 3L21 5"/></>,
    flow: <><path d="M4 12c2.5-3 5-3 7.5 0s5 3 7.5 0"/><path d="M4 17c2.5-3 5-3 7.5 0s5 3 7.5 0"/><path d="M12 3v8"/><path d="m9 8 3-5 3 5"/></>,
    gauge: <><path d="M4 16a8 8 0 1 1 16 0"/><path d="m12 16 4-5"/><path d="M7 20h10"/></>,
    off: <><path d="m4 4 16 16"/><path d="M7 7v10h10"/><path d="M10 3h4v4h-4z"/></>,
    wifiOff: <><path d="m2 2 20 20"/><path d="M5 12.5a10 10 0 0 1 10-3"/><path d="M14 17a3 3 0 0 0-4-2"/><path d="M8.5 9.5A12 12 0 0 1 19 11"/></>,
    refresh: <><path d="M20 6v5h-5"/><path d="M18.5 15a7 7 0 1 1-1.8-7.4L20 11"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7h.01"/></>,
    warning: <><path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/></>,
    low: <><circle cx="12" cy="12" r="9"/><path d="M12 7v9"/><path d="m8 12 4 4 4-4"/></>,
  }
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] || paths.info}
    </svg>
  )
}
