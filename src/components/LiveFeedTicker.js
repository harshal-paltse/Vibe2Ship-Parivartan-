import { dbService } from '../lib/db';

export async function renderLiveFeedTicker(container) {
  const styles = `
    .ticker-wrap {
      width: 100%;
      overflow: hidden;
      background: var(--surface-color);
      border-top: 1px solid var(--border-color);
      border-bottom: 1px solid var(--border-color);
      padding: 10px 0;
    }
    .ticker-content {
      display: inline-flex;
      white-space: nowrap;
      gap: 50px;
      animation: tickerMarquee 40s linear infinite;
    }
    .ticker-content:hover {
      animation-play-state: paused;
    }
    .ticker-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--text-secondary);
    }
    .ticker-item strong {
      color: var(--accent-white);
      font-family: var(--font-mono);
    }
    .ticker-dot {
      width: 6px;
      height: 6px;
      background-color: var(--status-critical);
      border-radius: 50% !important;
    }
    .ticker-dot.in-progress {
      background-color: var(--status-pending);
    }
    .ticker-dot.resolved {
      background-color: var(--status-resolved);
    }
    @keyframes tickerMarquee {
      0% {
        transform: translate3d(0, 0, 0);
      }
      100% {
        transform: translate3d(-50%, 0, 0);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .ticker-content {
        animation: none;
        flex-wrap: wrap;
        white-space: normal;
        gap: 16px;
        padding: 0 16px;
      }
    }
  `;

  if (!document.getElementById('ticker-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'ticker-styles';
    styleEl.innerHTML = styles;
    document.head.appendChild(styleEl);
  }

  try {
    const issues = await dbService.getIssues();
    const tickerIssues = issues.slice(0, 20); // Get latest 20 issues

    if (tickerIssues.length === 0) {
      container.innerHTML = `
        <div class="ticker-wrap">
          <div style="padding: 0 16px; font-size:13px; color:var(--text-secondary);">No issues currently reported.</div>
        </div>
      `;
      return;
    }

    const itemsHtml = tickerIssues.map(issue => {
      let dotClass = '';
      if (issue.status === 'IN_PROGRESS') dotClass = 'in-progress';
      if (issue.status === 'RESOLVED') dotClass = 'resolved';

      return `
        <a href="/issue/${issue.id}" class="ticker-item" data-link>
          <div class="ticker-dot ${dotClass}"></div>
          <strong>${issue.id}</strong>
          <span>[${issue.category}]</span>
          <span>—</span>
          <span>${issue.title} (${issue.location.address})</span>
        </a>
      `;
    }).join('');

    // Duplicate content to facilitate infinite marquee scrolling
    container.innerHTML = `
      <div class="ticker-wrap">
        <div class="ticker-content">
          ${itemsHtml}
          ${itemsHtml}
        </div>
      </div>
    `;

    // Rebind SPAs transitions
    container.querySelectorAll('[data-link]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        window.history.pushState({}, '', el.getAttribute('href'));
        // Dispatch popstate event to let the main router catch it
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
    });

  } catch (error) {
    console.error("Failed to load live feed ticker", error);
  }
}
