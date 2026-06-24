export function renderStatusTimeline(issue) {
  const steps = [
    {
      label: "Reported",
      key: "created_at",
      time: issue.created_at,
      detail: `by ${issue.anonymous ? 'Anonymous' : '@' + (issue.reporter_name || 'Citizen')}`
    },
    {
      label: "Verified",
      key: "verified",
      time: issue.verification_count > 0 ? issue.created_at : null, // Mocking verification time as report creation for simplicity
      detail: `${issue.verification_count || 0} verifications received`
    },
    {
      label: "Assigned",
      key: "assigned",
      time: issue.assigned_dept ? issue.created_at : null,
      detail: issue.assigned_dept ? `${issue.assigned_dept} ${issue.assigned_officer ? '(' + issue.assigned_officer + ')' : ''}` : "Pending assignment"
    },
    {
      label: "In Progress",
      key: "in_progress",
      time: (issue.status === 'IN_PROGRESS' || issue.status === 'RESOLVED') ? issue.updated_at : null,
      detail: (issue.status === 'IN_PROGRESS' || issue.status === 'RESOLVED') ? "Work crew dispatched" : "Pending action"
    },
    {
      label: "Resolved",
      key: "resolved",
      time: issue.status === 'RESOLVED' ? issue.resolved_at : null,
      detail: issue.status === 'RESOLVED' ? (issue.resolution_notes || "Problem resolved successfully") : "Estimated: 5–7 working days"
    }
  ];

  const styles = `
    .timeline-list {
      position: relative;
      padding-left: 20px;
      margin-top: 16px;
    }
    .timeline-list::before {
      content: '';
      position: absolute;
      left: 4px;
      top: 8px;
      bottom: 8px;
      width: 1px;
      background: var(--border-color);
    }
    .timeline-step {
      position: relative;
      margin-bottom: 24px;
    }
    .timeline-step:last-child {
      margin-bottom: 0;
    }
    .timeline-dot {
      position: absolute;
      left: -20px;
      top: 6px;
      width: 9px;
      height: 9px;
      border: 1px solid var(--border-color);
      background: var(--bg-color);
    }
    .timeline-step.active .timeline-dot {
      background: var(--accent-white);
      border-color: var(--accent-white);
      box-shadow: 0 0 8px rgba(255,255,255,0.4);
    }
    .timeline-step.resolved .timeline-dot {
      background: var(--status-resolved);
      border-color: var(--status-resolved);
    }
    .timeline-step.pending .timeline-dot {
      background: var(--status-pending);
      border-color: var(--status-pending);
    }
    .timeline-header {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      font-family: var(--font-display);
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .timeline-date {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--text-secondary);
    }
    .timeline-detail {
      font-size: 12px;
      color: var(--text-secondary);
      margin-top: 4px;
    }
  `;

  if (!document.getElementById('timeline-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'timeline-styles';
    styleEl.innerHTML = styles;
    document.head.appendChild(styleEl);
  }

  const stepsHtml = steps.map((step, idx) => {
    let stepClass = '';
    let isCompleted = step.time !== null;
    
    if (isCompleted) {
      if (step.label === "Resolved") {
        stepClass = 'resolved';
      } else {
        stepClass = 'active';
      }
    } else {
      // Mark current working stage as pending color
      const prevStepCompleted = idx > 0 && steps[idx - 1].time !== null;
      if (prevStepCompleted) {
        stepClass = 'pending';
      }
    }

    const dateFormatted = step.time ? new Date(step.time).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }) : 'Pending...';

    return `
      <div class="timeline-step ${stepClass}">
        <div class="timeline-dot"></div>
        <div class="timeline-header">
          <span style="${isCompleted ? 'color: var(--accent-white);' : 'color: var(--text-secondary);'}">${step.label}</span>
          <span class="timeline-date">${dateFormatted}</span>
        </div>
        <div class="timeline-detail">${step.detail}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="timeline-list">
      ${stepsHtml}
    </div>
  `;
}
