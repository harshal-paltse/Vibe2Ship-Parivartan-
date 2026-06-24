import { dbService } from '../lib/db';
import { navigate } from '../main';

export async function AdminPage(appEl, params) {
  // Try to read current logged in user
  const userJson = localStorage.getItem('cp_current_user');
  const currentUser = userJson ? JSON.parse(userJson) : null;

  // Real officer role gating fallback check
  const isOfficer = currentUser && (currentUser.email.endsWith('@parivartan.org') || currentUser.displayName === 'Official_PWD' || currentUser.displayName === 'harsh_civic');
  
  if (!isOfficer) {
    appEl.innerHTML = `
      <div class="container" style="max-width:500px; text-align:center; padding: 100px 0;">
        <span style="font-size:36px;">⚠️</span>
        <h2 style="margin-top:12px;">Access Denied</h2>
        <p style="color:var(--text-secondary); margin-top:12px; font-size:13px; line-height:1.6;">
          The Officer Portal is restricted to authorized municipal representatives and division engineers.
        </p>
        <div style="margin-top:24px; padding:16px; background:var(--surface-color); border:1px solid var(--border-color); font-size:11px; text-align:left; color:var(--text-secondary);">
          💡 <strong>Simulator bypass:</strong> Sign in with an account having email suffix <code>@parivartan.org</code> or username <code>harsh_civic</code> to unlock officer dashboard actions.
        </div>
        <a href="/auth" class="btn btn-primary" style="margin-top:24px;" data-link>Sign In</a>
      </div>
    `;
    
    appEl.querySelector('[data-link]').addEventListener('click', e => {
      e.preventDefault();
      navigate('/auth');
    });
    return;
  }

  // Load all issues
  let issues = await dbService.getIssues();

  appEl.innerHTML = `
    <div class="container" style="max-width:1200px;">
      
      <!-- Page Title -->
      <div style="margin-bottom: 32px; display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:20px;">
        <div>
          <span style="font-family:var(--font-mono); font-size:12px; color:var(--status-resolved);">AUTHORIZED MUNICIPAL PORTAL</span>
          <h1 style="font-size: 24px; margin-top: 4px;">Officer Console</h1>
          <p style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">Manage service assignments, status milestones, and resolutions.</p>
        </div>
        
        <div class="mono-text" style="font-size:11px; color:var(--text-secondary);">
          Active officer: <strong style="color:var(--status-resolved);">@${currentUser.displayName}</strong>
        </div>
      </div>

      <!-- Issues administration table -->
      <div class="card" style="padding:0; overflow-x:auto;">
        <table style="width:100%;">
          <thead>
            <tr>
              <th style="padding-left:24px;">ID</th>
              <th>Category</th>
              <th>Address</th>
              <th style="text-align:center;">Severity</th>
              <th>Assigned Officer</th>
              <th>Status</th>
              <th style="text-align:right; padding-right:24px;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${issues.map(issue => {
              let badge = 'badge-critical';
              if (issue.status === 'IN_PROGRESS') badge = 'badge-pending';
              if (issue.status === 'RESOLVED') badge = 'badge-resolved';

              return `
                <tr id="admin-row-${issue.id}">
                  <td class="mono-text" style="padding-left:24px; font-weight:bold;">
                    <a href="/issue/${issue.id}" data-link>${issue.id}</a>
                  </td>
                  <td><span class="badge" style="font-size:10px;">${issue.category}</span></td>
                  <td style="max-width: 260px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${issue.location.address} (W-${issue.location.ward})
                  </td>
                  <td style="text-align:center;" class="mono-text">${issue.severity}/10</td>
                  <td id="row-officer-${issue.id}" class="mono-text">${issue.assigned_officer || '—'}</td>
                  <td><span class="badge ${badge}" id="row-badge-${issue.id}">${issue.status}</span></td>
                  <td style="text-align:right; padding-right:24px;">
                    <button class="btn btn-primary btn-update-action" data-id="${issue.id}" style="padding:4px 8px; font-size:10px;">Update</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <!-- Modal editor slideover (rendered relative to screen) -->
      <div id="admin-modal" style="display:none; position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.8); z-index:200; align-items:center; justify-content:center;">
        <div class="card" style="width: 400px; padding: 24px;" id="modal-card-box">
          <!-- Injected dynamically -->
        </div>
      </div>

    </div>
  `;

  const modal = appEl.querySelector('#admin-modal');
  const modalCard = appEl.querySelector('#modal-card-box');

  // Hook Update Buttons
  appEl.querySelectorAll('.btn-update-action').forEach(btn => {
    btn.addEventListener('click', () => {
      const issueId = btn.getAttribute('data-id');
      openUpdateModal(issueId);
    });
  });

  async function openUpdateModal(issueId) {
    const issue = await dbService.getIssue(issueId);
    if (!issue) return;

    modalCard.innerHTML = `
      <h3 style="font-size:14px; margin-bottom:20px; border-bottom:1px solid var(--border-color); padding-bottom:8px;">UPDATE REPORT ${issue.id}</h3>
      
      <form id="admin-update-form">
        <div class="form-group">
          <label>Status</label>
          <select class="form-control" id="modal-status-input" style="font-family:var(--font-mono); font-size:12px;">
            <option value="OPEN" ${issue.status === 'OPEN' ? 'selected' : ''}>OPEN</option>
            <option value="IN_PROGRESS" ${issue.status === 'IN_PROGRESS' ? 'selected' : ''}>IN PROGRESS</option>
            <option value="RESOLVED" ${issue.status === 'RESOLVED' ? 'selected' : ''}>RESOLVED</option>
          </select>
        </div>

        <div class="form-group">
          <label>Assign Officer Name</label>
          <input type="text" class="form-control" id="modal-officer-input" value="${issue.assigned_officer || ''}" placeholder="E.g. A. R. Patil" />
        </div>

        <div class="form-group">
          <label>Resolution Logs / Notes</label>
          <textarea class="form-control" id="modal-notes-input" rows="3" placeholder="Specify steps completed, repairs verified..." style="resize:none; font-size:12px;">${issue.resolution_notes || ''}</textarea>
        </div>

        <div style="display:flex; gap:12px; margin-top:20px;">
          <button type="button" class="btn" id="modal-cancel-btn" style="flex:1;">Cancel</button>
          <button type="submit" class="btn btn-primary" style="flex:1;">Save Milestones</button>
        </div>
      </form>
    `;

    modal.style.display = 'flex';

    // Hook cancel
    modalCard.querySelector('#modal-cancel-btn').addEventListener('click', () => {
      modal.style.display = 'none';
    });

    // Hook submit
    modalCard.querySelector('#admin-update-form').addEventListener('submit', async e => {
      e.preventDefault();
      
      const newStatus = modalCard.querySelector('#modal-status-input').value;
      const officer = modalCard.querySelector('#modal-officer-input').value.trim();
      const notes = modalCard.querySelector('#modal-notes-input').value.trim();

      const submitBtn = modalCard.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.innerText = "Saving...";

      await dbService.updateIssueStatus(issue.id, newStatus, notes, officer);

      // Close modal and refresh current page view
      modal.style.display = 'none';
      AdminPage(appEl, params); // Reload view
    });
  }

  // Hook SPA links
  appEl.querySelectorAll('[data-link]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigate(el.getAttribute('href'));
    });
  });
}
