import React from 'react';
import './StatusBadge.css';

const STATUS_MAP = {
  assigned: { label: 'Assigned', class: 'status-assigned' },
  in_progress: { label: 'In Progress', class: 'status-in-progress' },
  testing: { label: 'Testing', class: 'status-testing' },
  bug_found: { label: 'Bug Found', class: 'status-bug' },
  completed: { label: 'Completed', class: 'status-completed' }
};

export default function StatusBadge({ status }) {
  const s = STATUS_MAP[status] || { label: status, class: '' };
  return <span className={`status-badge ${s.class}`}>{s.label}</span>;
}
