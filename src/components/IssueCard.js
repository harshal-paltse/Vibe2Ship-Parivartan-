export function renderIssueCard(issue) {
  let badgeClass = 'badge-critical';
  let statusText = 'Open';
  
  if (issue.status === 'IN_PROGRESS') {
    badgeClass = 'badge-pending';
    statusText = 'In Progress';
  } else if (issue.status === 'RESOLVED') {
    badgeClass = 'badge-resolved';
    statusText = 'Resolved';
  }

  // Format date nicely
  const dateStr = new Date(issue.created_at).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const relativeTime = getRelativeTime(new Date(issue.created_at));

  // Category clean name
  const cleanCat = issue.category ? issue.category.replace('_', ' ') : 'OTHER';

  // Severity indicator block representation
  const activeSeverityBlocks = '█'.repeat(issue.severity);
  const inactiveSeverityBlocks = '░'.repeat(10 - issue.severity);

  const imageUrl = (issue.media && issue.media.length > 0) 
    ? issue.media[0].url 
    : 'https://images.unsplash.com/photo-1599740831114-17180a5a67a5?auto=format&fit=crop&w=400&q=80'; // fallback

  return `
    <div class="card issue-grid-card animate-fade-in" style="display:flex; flex-direction:column; justify-content:space-between; height: 100%;">
      <div>
        <div style="position:relative; width:100%; height:160px; background-color:#000; margin-bottom:16px; overflow:hidden; border: 1px solid var(--border-color);">
          <img src="${imageUrl}" alt="${cleanCat}" style="width:100%; height:100%; object-fit:cover; opacity:0.85;" loading="lazy" />
          <span class="badge ${badgeClass}" style="position:absolute; top:12px; left:12px; background:var(--bg-color); z-index:2;">
            ${statusText}
          </span>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span class="mono-text" style="font-size:12px; color:var(--text-secondary); font-weight:700;">
            ${issue.id}
          </span>
          <span class="mono-text" style="font-size:11px; color:var(--text-secondary);">
            ${relativeTime}
          </span>
        </div>

        <h3 style="font-size:16px; margin-bottom:8px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; min-height:48px;">
          <a href="/issue/${issue.id}" data-link style="color:var(--accent-white);">${issue.title}</a>
        </h3>

        <div style="font-size:13px; color:var(--text-secondary); margin-bottom:12px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
          ${issue.description}
        </div>
      </div>

      <div>
        <div class="mono-text" style="font-size:11px; margin-bottom:12px; color:var(--text-secondary); border-top:1px solid var(--border-color); padding-top:12px;">
          SEV: <span style="color:var(--status-critical); font-weight:bold;">${activeSeverityBlocks}</span><span style="color:var(--border-color);">${inactiveSeverityBlocks}</span> ${issue.severity}/10
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; color:var(--text-secondary);">
          <span style="display:inline-flex; align-items:center; gap:4px; max-width:70%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            📍 ${issue.location.address.split(',')[0]} (W-${issue.location.ward})
          </span>
          <a href="/issue/${issue.id}" class="btn" style="padding:6px 12px; font-size:11px;" data-link>Track →</a>
        </div>
      </div>
    </div>
  `;
}

function getRelativeTime(date) {
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffDay > 0) return `${diffDay}d ago`;
  if (diffHour > 0) return `${diffHour}h ago`;
  if (diffMin > 0) return `${diffMin}m ago`;
  return 'just now';
}
