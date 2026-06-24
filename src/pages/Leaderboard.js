import { dbService } from '../lib/db';
import { navigate } from '../main';

export function LeaderboardPage(appEl, params) {
  // Try to read current logged in user
  const userJson = localStorage.getItem('cp_current_user');
  const currentUser = userJson ? JSON.parse(userJson) : null;

  appEl.innerHTML = `
    <div class="container">
      
      <!-- Page Title -->
      <div style="margin-bottom: 32px;">
        <span style="font-family:var(--font-mono); font-size:12px; color:var(--text-secondary);">GAMIFIED COMMUNITY INCENTIVES</span>
        <h1 style="font-size: 24px; margin-top: 4px;">Civic Champions</h1>
        <p style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">Citizens earning points by filing and verifying local issues.</p>
      </div>

      <div class="grid-12">
        
        <!-- Left: Leaderboard list (8 columns) -->
        <div style="grid-column: span 8;" class="mobile-grid-12">
          <div class="card" style="padding: 0;">
            <table style="width:100%;">
              <thead>
                <tr>
                  <th style="padding-left:24px;">Rank</th>
                  <th>Citizen</th>
                  <th style="text-align:center;">Reports</th>
                  <th style="text-align:center;">Verified</th>
                  <th style="text-align:center;">Resolved</th>
                  <th style="text-align:right; padding-right:24px;">Points</th>
                </tr>
              </thead>
              <tbody id="leaderboard-rows">
                <tr>
                  <td colspan="6" style="text-align:center; color:var(--text-secondary); padding: 40px;">
                    Loading rankings in real-time...
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right: Badges and certificate (4 columns) -->
        <div style="grid-column: span 4;" class="mobile-grid-12">
          
          <!-- Badges card -->
          <div class="card" style="margin-bottom:24px;">
            <h3 style="font-size:12px; color:var(--text-secondary); margin-bottom:20px; border-bottom:1px solid var(--border-color); padding-bottom:8px; text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em;">Your Badges</h3>
            
            <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:12px;" id="user-badges-grid">
              <!-- Injected dynamically -->
            </div>
          </div>

          <!-- Impact Certificate card -->
          <div class="card" style="display:flex; flex-direction:column; gap:16px;">
            <h3 style="font-size:12px; color:var(--text-secondary); border-bottom:1px solid var(--border-color); padding-bottom:8px; text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em;">Impact Certificate</h3>
            
            <div style="font-size:13px; color:var(--text-secondary); line-height:1.6;">
              Generate and download your official civic resolution certificate.
            </div>

            <div class="card" style="padding:12px; background:var(--surface-elevated); font-size:11px; border-color:rgba(255,255,255,0.02);" id="cert-summary-text">
              Login to unlock your civic contribution logs.
            </div>

            <button class="btn btn-primary" id="btn-download-cert" disabled style="width:100%;">Download PNG Certificate</button>
          </div>

        </div>

      </div>
    </div>

    <!-- Hidden Canvas for Certificate compilation -->
    <canvas id="cert-canvas" style="display:none;" width="800" height="600"></canvas>
  `;

  // Real-time listener for leaderboard updates
  const unsubscribe = dbService.onLeaderboardChange((leaderboardList) => {
    const rowsEl = appEl.querySelector('#leaderboard-rows');
    if (rowsEl) {
      rowsEl.innerHTML = leaderboardList.map((item, idx) => {
        const isCurrent = currentUser && currentUser.uid === item.uid;
        return `
          <tr style="${isCurrent ? 'background:rgba(255,255,255,0.04); font-weight:bold; border-left:3px solid #FFF;' : ''}">
            <td class="mono-text" style="padding-left:24px; color:${idx < 3 ? 'var(--accent-white)' : 'var(--text-secondary)'}; font-weight:800;">
              #${idx + 1}
            </td>
            <td>
              <span style="display:inline-flex; align-items:center; gap:6px;">
                <img src="${item.photo_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + item.display_name}" style="width:18px; height:18px; border-radius:50% !important;" />
                @${item.display_name}
              </span>
            </td>
            <td style="text-align:center;" class="mono-text">${item.reports_count || 0}</td>
            <td style="text-align:center;" class="mono-text">${item.verifications_count || 0}</td>
            <td style="text-align:center;" class="mono-text">${item.resolved_count || 0}</td>
            <td style="text-align:right; padding-right:24px; font-weight:bold;" class="mono-text">${item.points.toLocaleString()}</td>
          </tr>
        `;
      }).join('');
    }
  });

  // Save cleanup reference on window object to prevent memory leaks on SPA route transition
  window.activePageCleanup = unsubscribe;

  const badgesGrid = appEl.querySelector('#user-badges-grid');
  const certSummary = appEl.querySelector('#cert-summary-text');
  const certBtn = appEl.querySelector('#btn-download-cert');
  const certCanvas = appEl.querySelector('#cert-canvas');

  // Load user details
  if (currentUser) {
    certBtn.disabled = false;
    certSummary.innerHTML = `
      <strong>Citizen:</strong> @${currentUser.displayName}<br>
      <strong>Points:</strong> ${currentUser.points || 120} pts<br>
      <strong>Impact:</strong> ${currentUser.reports_count || 1} reported / ${(currentUser.reports_count || 1) * 150} residents impacted
    `;

    // Render badges
    const allBadges = [
      { id: "FIRST_REPORT", label: "First Report", desc: "Submitted your first issue", icon: "🌱" },
      { id: "VERIFIED_10", label: "Verified x10", desc: "10 verifications on an issue", icon: "⚖️" },
      { id: "SERIAL_REPORTER", label: "Serial Reporter", desc: "Submitted 25+ issues", icon: "⚡" },
      { id: "NIGHT_WATCH", label: "Night Watch", desc: "Report filed midnight–5AM", icon: "🌙" }
    ];

    badgesGrid.innerHTML = allBadges.map(b => {
      const earned = currentUser.badges && currentUser.badges.includes(b.id);
      return `
        <div class="card" style="padding:12px; text-align:center; opacity:${earned ? '1' : '0.25'}; border-color:${earned ? '#FFF' : 'var(--border-color)'};">
          <div style="font-size:24px; margin-bottom:8px;">${b.icon}</div>
          <div style="font-size:11px; font-weight:bold; color:var(--accent-white); white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">${b.label}</div>
          <div style="font-size:8px; color:var(--text-secondary); margin-top:2px;">${earned ? 'EARNED' : 'LOCKED'}</div>
        </div>
      `;
    }).join('');

    // Certificate Generator hook
    certBtn.addEventListener('click', () => {
      generateCertificate(currentUser, certCanvas);
    });

  } else {
    badgesGrid.innerHTML = `
      <div style="grid-column:span 2; text-align:center; font-size:12px; color:var(--text-secondary); padding:20px 0;">
        Sign In to track your badge collection.
      </div>
    `;
    certBtn.addEventListener('click', () => navigate('/auth'));
  }

  appEl.querySelectorAll('[data-link]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigate(el.getAttribute('href'));
    });
  });
}

function generateCertificate(user, canvas) {
  const ctx = canvas.getContext('2d');
  
  // Background
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, 0, 800, 600);

  // Border Frame
  ctx.strokeStyle = '#2A2A2A';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 20, 760, 560);
  
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, 740, 540);

  // Grid background effect on certificate (aesthetic!)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.015)';
  ctx.lineWidth = 0.5;
  for (let i = 40; i < 760; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i, 40);
    ctx.lineTo(i, 560);
    ctx.stroke();
  }
  for (let j = 40; j < 560; j += 40) {
    ctx.beginPath();
    ctx.moveTo(40, j);
    ctx.lineTo(760, j);
    ctx.stroke();
  }

  // Header Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px sans-serif'; // Fallback display styling
  ctx.textAlign = 'center';
  ctx.fillText('PARIVARTAN CIVIC RESOLUTION CHAMPION', 400, 110);
  
  ctx.strokeStyle = '#2A2A2A';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(100, 140);
  ctx.lineTo(700, 140);
  ctx.stroke();

  // Subtitle
  ctx.fillStyle = '#888888';
  ctx.font = '14px sans-serif';
  ctx.fillText('OFFICIAL COMMUNITY IMPACT RECOGNITION', 400, 175);

  // Certificate Statement
  ctx.fillStyle = '#F0F0F0';
  ctx.font = '20px sans-serif';
  ctx.fillText('This certificate is proudly awarded to', 400, 240);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(`@${user.displayName}`, 400, 300);

  // Impact summary description
  ctx.fillStyle = '#888888';
  ctx.font = '14px sans-serif';
  ctx.fillText('In recognition of outstanding civic participation, community reporting,', 400, 360);
  ctx.fillText('and local hazard verification logs contributing directly to city resolution logs.', 400, 385);

  // Points and impact boxes
  ctx.strokeStyle = '#2A2A2A';
  ctx.strokeRect(180, 420, 200, 70);
  ctx.strokeRect(420, 420, 200, 70);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${user.points || 120}`, 280, 450);
  ctx.fillText(`${(user.reports_count || 1) * 150} Residents`, 520, 450);

  ctx.fillStyle = '#888888';
  ctx.font = '10px sans-serif';
  ctx.fillText('ACCUMULATED POINTS', 280, 475);
  ctx.fillText('ESTIMATED COMMUNITY IMPACT', 520, 475);

  // Signatures
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '12px sans-serif';
  ctx.fillText('MUNICIPAL DESPATCH', 160, 525);
  ctx.fillText('PARIVARTAN CORE TEAM', 640, 525);
  
  ctx.strokeStyle = '#2A2A2A';
  ctx.beginPath();
  ctx.moveTo(80, 510);
  ctx.lineTo(240, 510);
  ctx.moveTo(560, 510);
  ctx.lineTo(720, 510);
  ctx.stroke();

  // Export as file download
  const image = canvas.toDataURL("image/png");
  const link = document.createElement('a');
  link.download = `parivartan-impact-certificate-${user.displayName}.png`;
  link.href = image;
  link.click();
}
