import { dbService } from '../lib/db';
import { navigate } from '../main';

export async function ProfilePage(appEl, params) {
  // Check auth
  const userJson = localStorage.getItem('cp_current_user');
  if (!userJson) {
    appEl.innerHTML = `
      <div class="container" style="text-align:center; padding: 100px 0;">
        <h2>Authentication Required</h2>
        <p style="color:var(--text-secondary); margin-top:12px;">Sign in to view your profile dashboard and logs.</p>
        <a href="/auth" class="btn btn-primary" style="margin-top:24px;" data-link>Sign In</a>
      </div>
    `;
    
    appEl.querySelector('[data-link]').addEventListener('click', e => {
      e.preventDefault();
      navigate('/auth');
    });
    return;
  }

  const currentUser = JSON.parse(userJson);
  
  // Fetch reported issues
  const allIssues = await dbService.getIssues();
  const myReports = allIssues.filter(i => i.reporter_uid === currentUser.uid);

  appEl.innerHTML = `
    <div class="container" style="max-width: 800px;">
      
      <!-- Profile Header -->
      <div class="card" style="margin-bottom:32px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:20px;">
        <div style="display:flex; align-items:center; gap:20px;">
          <img src="${currentUser.photoURL || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + currentUser.displayName}" style="width:72px; height:72px; border:2px solid var(--border-color); border-radius:50% !important;" />
          <div>
            <h1 style="font-size:24px;">@${currentUser.displayName}</h1>
            <span class="mono-text" style="font-size:12px; color:var(--text-secondary);">${currentUser.email}</span>
          </div>
        </div>

        <div style="display:flex; gap:12px; align-items:center;">
          <div class="card" style="padding:10px 16px; text-align:center; background:var(--surface-elevated); border-color:rgba(255,255,255,0.02);">
            <div class="mono-text" style="font-size:20px; font-weight:bold; color:var(--status-resolved);">${currentUser.points || 0}</div>
            <div style="font-size:8px; color:var(--text-secondary); text-transform:uppercase; font-family:var(--font-display);">Points</div>
          </div>
          <button class="btn btn-danger" id="btn-logout" style="padding: 10px 16px;">Logout</button>
        </div>
      </div>

      <div class="grid-12">
        
        <!-- Left: Ward Settings (5 columns) -->
        <div style="grid-column: span 5;" class="mobile-grid-12">
          <div class="card">
            <h3 style="font-size:12px; color:var(--text-secondary); margin-bottom:20px; border-bottom:1px solid var(--border-color); padding-bottom:8px; text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em;">Preferences</h3>
            
            <form id="profile-ward-form">
              <div class="form-group">
                <label>Home City</label>
                <input type="text" class="form-control" id="profile-city-input" value="${currentUser.city || 'Nashik'}" />
              </div>

              <div class="form-group">
                <label>Home Ward (Administrative)</label>
                <select class="form-control" id="profile-ward-input">
                  <option value="2" ${currentUser.ward === '2' ? 'selected' : ''}>Ward 2 (Gangapur)</option>
                  <option value="3" ${currentUser.ward === '3' ? 'selected' : ''}>Ward 3 (College Road)</option>
                  <option value="5" ${currentUser.ward === '5' ? 'selected' : ''}>Ward 5 (Sector 9)</option>
                  <option value="7" ${currentUser.ward === '7' ? 'selected' : ''}>Ward 7 (MG Road)</option>
                  <option value="11" ${currentUser.ward === '11' ? 'selected' : ''}>Ward 11 (Sharanpur)</option>
                </select>
              </div>

              <button class="btn btn-primary" type="submit" style="width:100%; font-size:11px;">Update Settings</button>
            </form>
          </div>
        </div>

        <!-- Right: My reports log (7 columns) -->
        <div style="grid-column: span 7;" class="mobile-grid-12">
          <div class="card" style="padding:0;">
            <div style="padding:20px; border-bottom:1px solid var(--border-color);">
              <h3 style="font-size:12px; color:var(--text-secondary); text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em;">My Filed Reports (${myReports.length})</h3>
            </div>

            <div style="max-height: 380px; overflow-y:auto;">
              ${myReports.length === 0 ? `
                <div style="padding:40px; text-align:center; color:var(--text-secondary); font-size:13px;">
                  You have not reported any civic issues yet.
                </div>
              ` : myReports.map(issue => {
                let badge = 'badge-critical';
                if (issue.status === 'IN_PROGRESS') badge = 'badge-pending';
                if (issue.status === 'RESOLVED') badge = 'badge-resolved';

                return `
                  <a href="/issue/${issue.id}" style="display:block; padding:16px 20px; border-bottom:1px solid var(--border-color); transition:background 0.2s;" class="profile-issue-link" data-link>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                      <span class="mono-text" style="font-size:12px; font-weight:bold; color:var(--accent-white);">${issue.id}</span>
                      <span class="badge ${badge}" style="font-size:9px; padding:2px 4px;">${issue.status.replace('_', ' ')}</span>
                    </div>
                    <div style="font-size:13px; font-weight:bold; color:var(--text-primary); margin-bottom:4px;">${issue.title}</div>
                    <div style="font-size:11px; color:var(--text-secondary);">📍 ${issue.location.address}</div>
                  </a>
                `;
              }).join('')}
            </div>
          </div>
        </div>

      </div>

    </div>

    <style>
      .profile-issue-link:hover {
        background: rgba(255,255,255,0.02);
      }
      @media (max-width: 768px) {
        .mobile-grid-12 {
          grid-column: span 12 !important;
        }
      }
    </style>
  `;

  // Submit preferences
  const form = appEl.querySelector('#profile-ward-form');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const city = appEl.querySelector('#profile-city-input').value;
    const ward = appEl.querySelector('#profile-ward-input').value;
    
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerText = "Saving...";

    await dbService.onboardUser(currentUser.uid, ward, city);
    
    btn.innerText = "Settings Saved ✓";
    btn.style.borderColor = "var(--status-resolved)";
    btn.style.color = "var(--status-resolved)";
    
    setTimeout(() => {
      btn.innerText = "Update Settings";
      btn.style.borderColor = "var(--border-color)";
      btn.style.color = "var(--text-primary)";
      btn.disabled = false;
      navigate('/profile');
    }, 1000);
  });

  // Logout hook
  appEl.querySelector('#btn-logout').addEventListener('click', async () => {
    await dbService.signOut();
    navigate('/');
  });

  appEl.querySelectorAll('[data-link]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigate(el.getAttribute('href'));
    });
  });
}
