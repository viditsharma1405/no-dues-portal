import React from 'react';
import { STATUS_LABELS, STATUS_BADGE_CLASS } from '../utils/helpers';

export default function StatusBadge({ status }) {
  return (
    <span className={STATUS_BADGE_CLASS[status] || 'badge bg-gray-100 text-gray-800'}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}
