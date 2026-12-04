import { useEffect, useRef, useState } from 'react';

// Message box. `alert` is { kind: 'error' | 'ok' | 'info', msg } or null.
export function Alert({ alert, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (alert) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [alert]);
  if (!alert) return null;
  return (
    <div ref={ref} role={alert.kind === 'error' ? 'alert' : 'status'} className={`alert alert-${alert.kind} ${className}`}>
      {alert.msg}
    </div>
  );
}

// Read-only link box with a Copy button
export function CopyField({ value, label, primary = false }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      window.prompt('Copy this link:', value);
    }
  }
  return (
    <div className="flex gap-2">
      <input className="font-mono text-sm" readOnly value={value} aria-label={label} onFocus={e => e.target.select()} />
      <button className={`btn ${primary ? 'btn-primary' : ''}`} type="button" onClick={copy}>
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}

// Sets the browser tab title
export function useTitle(title) {
  useEffect(() => { document.title = title; }, [title]);
}
