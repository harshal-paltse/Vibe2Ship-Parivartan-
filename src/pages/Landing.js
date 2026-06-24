import { renderPulseLine } from '../components/PulseLine';
import { renderLiveFeedTicker } from '../components/LiveFeedTicker';
import { renderIssueCard } from '../components/IssueCard';
import { dbService } from '../lib/db';
import { navigate } from '../main';

export async function LandingPage(appEl, params) {
  appEl.innerHTML = `
    <!-- Hero Section -->
    <section class="hero-section" style="padding: 100px 0 60px 0; border-bottom: 1px solid var(--border-color); position: relative;">
      <div class="container" style="padding-bottom: 0;">
        <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom: 40px; flex-wrap:wrap; gap:20px;">
          <div>
            <span style="font-family:var(--font-display); font-size:12px; color:var(--text-secondary); display:block; margin-bottom:12px; font-weight: 500;">
              ⚡ Hyperlocal Civic Action Platform
            </span>
            <h1 style="font-size: 38px; line-height: 1.2; margin-bottom: 16px; font-weight: 700;">
              Your city. Your voice. <span style="color:var(--accent-white); border-bottom: 2px solid var(--accent-white);">Fixed.</span>
            </h1>
          </div>
          
          <div class="card" style="padding: 16px 24px; min-width: 200px;">
            <div class="mono-text" style="font-size: 24px; font-weight: bold;" id="live-issues-counter">0</div>
            <div style="font-size: 11px; color: var(--text-secondary);">
              Issues Tracked Today
            </div>
          </div>
        </div>

        <div style="display:flex; gap:16px; margin-bottom: 60px; flex-wrap:wrap;">
          <a href="/report" class="btn btn-primary" data-link>Report an issue →</a>
          <a href="/map" class="btn" data-link>Explore map →</a>
        </div>
      </div>
      
      <!-- PULSE LINE SIGNATURE ELEMENT -->
      <div id="hero-pulse-container"></div>
    </section>

    <!-- Live Feed Ticker Section -->
    <div id="live-ticker-container"></div>

    <!-- Stats Bar -->
    <section style="border-bottom: 1px solid var(--border-color); padding: 40px 0; background: var(--surface-color);">
      <div class="container" style="padding-bottom:0;">
        <div class="grid-12" id="stats-grid">
          <div style="grid-column: span 3; border-right: 1px solid var(--border-color); padding-right: 20px;" class="mobile-stat-border">
            <h4 style="font-size: 11px; color: var(--text-secondary); margin-bottom: 8px;">Total Reported</h4>
            <div class="mono-text" style="font-size: 32px; font-weight: bold; color: var(--accent-white);" id="stat-total">0</div>
          </div>
          <div style="grid-column: span 3; border-right: 1px solid var(--border-color); padding-right: 20px;" class="mobile-stat-border">
            <h4 style="font-size: 11px; color: var(--text-secondary); margin-bottom: 8px;">Resolved Issues</h4>
            <div class="mono-text" style="font-size: 32px; font-weight: bold; color: var(--status-resolved);" id="stat-resolved">0</div>
          </div>
          <div style="grid-column: span 3; border-right: 1px solid var(--border-color); padding-right: 20px;" class="mobile-stat-border">
            <h4 style="font-size: 11px; color: var(--text-secondary); margin-bottom: 8px;">Avg. Resolution</h4>
            <div class="mono-text" style="font-size: 32px; font-weight: bold; color: var(--status-pending);" id="stat-avg">0.0<span style="font-size:14px; font-weight:normal;"> days</span></div>
          </div>
          <div style="grid-column: span 3;">
            <h4 style="font-size: 11px; color: var(--text-secondary); margin-bottom: 8px;">Active Citizens</h4>
            <div class="mono-text" style="font-size: 32px; font-weight: bold; color: var(--accent-white);" id="stat-citizens">0</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Recent Issues Feed -->
    <section style="padding: 60px 0;">
      <div class="container" style="padding-bottom: 0;">
        <h2 style="font-size: 20px; margin-bottom: 32px; display:flex; justify-content:space-between; align-items:center;">
          <span>Recent Civic Reports</span>
          <a href="/map" class="btn" style="padding: 6px 14px; font-size:11px;" data-link>View Map →</a>
        </h2>
        
        <div class="grid-12" id="recent-issues-grid">
          <div style="grid-column: span 12; text-align:center; color: var(--text-secondary); padding: 40px;">
            Loading recent incidents...
          </div>
        </div>
      </div>
    </section>

    <style>
      @media (max-width: 768px) {
        .mobile-stat-border {
          border-right: none !important;
          border-bottom: 1px solid var(--border-color);
          padding-right: 0 !important;
          padding-bottom: 16px;
          margin-bottom: 16px;
        }
      }
    </style>
  `;

  // Render Sub-components
  renderPulseLine(appEl.querySelector('#hero-pulse-container'));
  renderLiveFeedTicker(appEl.querySelector('#live-ticker-container'));

  // Load and animate stats
  loadStats();

  // Load recent issues
  loadRecentIssues();
  
  // Re-hook SPA links
  appEl.querySelectorAll('[data-link]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigate(el.getAttribute('href'));
    });
  });
}

async function loadStats() {
  try {
    const stats = await dbService.getStats();
    
    // Animate numbers up
    animateCount(document.getElementById('stat-total'), stats.totalIssues);
    animateCount(document.getElementById('stat-resolved'), stats.resolvedIssues);
    animateCount(document.getElementById('stat-citizens'), stats.citizensCount);
    
    // Avg days formatting
    document.getElementById('stat-avg').innerHTML = `${stats.avgDays} <span style="font-size:14px; font-weight:normal;">days</span>`;

    // Set header counter
    const activeCount = stats.totalIssues - stats.resolvedIssues;
    animateCount(document.getElementById('live-issues-counter'), activeCount);
  } catch (error) {
    console.error("Failed to load statistics", error);
  }
}

async function loadRecentIssues() {
  const grid = document.getElementById('recent-issues-grid');
  try {
    const issues = await dbService.getIssues();
    const recent = issues.slice(0, 3); // Get top 3

    if (recent.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: span 12; text-align:center; color: var(--text-secondary); padding: 40px;">
          No civic issues reported yet. Be the first to file!
        </div>
      `;
      return;
    }

    grid.innerHTML = recent.map(issue => `
      <div style="grid-column: span 4;" class="animate-fade-in">
        ${renderIssueCard(issue)}
      </div>
    `).join('');

    // Rebind SPA transition clickers
    grid.querySelectorAll('[data-link]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        navigate(el.getAttribute('href'));
      });
    });
  } catch (error) {
    grid.innerHTML = `
      <div style="grid-column: span 12; text-align:center; color: var(--status-critical); padding: 40px;">
        Error loading recent issues from database.
      </div>
    `;
  }
}

// Simple Count-up animator
function animateCount(el, target) {
  if (!el) return;
  let current = 0;
  const duration = 1000; // 1s
  const stepTime = Math.abs(Math.floor(duration / target));
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Ease out quad
    const easeProgress = progress * (2 - progress);
    const value = Math.floor(easeProgress * target);
    
    el.innerText = value.toLocaleString();

    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      el.innerText = target.toLocaleString();
    }
  }

  requestAnimationFrame(update);
}
