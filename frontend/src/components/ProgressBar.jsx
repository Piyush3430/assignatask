import React from 'react';
import './ProgressBar.css';

export default function ProgressBar({ value, showLabel = true, className = '' }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className={`progress-wrap ${className}`}>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      {showLabel && <span className="progress-label">{pct}%</span>}
    </div>
  );
}
