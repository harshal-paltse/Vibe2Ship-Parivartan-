import { renderStatusTimeline } from '../components/StatusTimeline';
import { renderMapView } from '../components/MapView';
import { dbService } from '../lib/db';
import { navigate } from '../main';

export async function IssuePage(appEl, params) {
  const issueId = params.id;
  
  let issue = await dbService.getIssue(issueId);
  if (!issue) {
    appEl.innerHTML = `
      <div class="container" style="text-align:center; padding: 100px 0;">
        <h2 style="color:var(--status-critical);">404: Issue Not Found</h2>
        <p style="color:var(--text-secondary); margin-top:12px;">The requested issue ID ${issueId} does not exist in our systems.</p>
        <a href="/" class="btn" style="margin-top:24px;" data-link>Back to Feed</a>
      </div>
    `;
    return;
  }

  // Fetch comments
  let comments = await dbService.getComments(issueId);

  // Run duplicate check: search for similar categories within ~200m
  const allIssues = await dbService.getIssues();
  const duplicate = allIssues.find(other => {
    if (other.id === issue.id || other.status === 'RESOLVED' || other.category !== issue.category) return false;
    
    // distance check
    const lat1 = issue.location.lat, lng1 = issue.location.lng;
    const lat2 = other.location.lat, lng2 = other.location.lng;
    const distKm = Math.sqrt((lat1-lat2)**2 + (lng1-lng2)**2) * 111;
    return distKm <= 0.2; // 200 meters radius
  });

  const activeBlocks = '█'.repeat(issue.severity);
  const inactiveBlocks = '░'.repeat(10 - issue.severity);
  const cleanCat = issue.category.replace('_', ' ');

  const imageUrl = (issue.media && issue.media.length > 0)
    ? issue.media[0].url
    : 'https://images.unsplash.com/photo-1599740831114-17180a5a67a5?auto=format&fit=crop&w=800&q=80';

  appEl.innerHTML = `
    <div class="container">
      
      <!-- Back Header -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 24px;">
        <a href="/map" class="btn" style="padding: 6px 14px; font-size:11px;" data-link>← Back to Map</a>
        <div style="display:flex; gap:8px;">
          <button class="btn" id="btn-share" style="padding:6px 14px; font-size:11px;">Share</button>
        </div>
      </div>

      <!-- Duplicate Hazard Warning Banner -->
      ${duplicate ? `
        <div class="card" style="border-left: 4px solid var(--status-pending); background:rgba(255,149,0,0.03); margin-bottom:32px; padding:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
          <div>
            <div style="font-family:var(--font-display); font-weight:800; font-size:12px; color:var(--status-pending); text-transform:uppercase;">Possible Duplicate Incident Detected</div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">Another ${duplicate.category.replace('_', ' ')} was reported 150m away (#${duplicate.id}).</div>
          </div>
          <button class="btn" id="btn-merge-dup" style="padding:6px 12px; font-size:11px;">Merge Reports</button>
        </div>
      ` : ''}

      <!-- Media Carousel / Feature Image -->
      <div style="width:100%; height:320px; background:#000; overflow:hidden; border:1px solid var(--border-color); position:relative; margin-bottom:32px;">
        <img src="${imageUrl}" style="width:100%; height:100%; object-fit:cover; opacity:0.85;" />
        <div style="position:absolute; bottom:20px; left:20px; background:rgba(10,10,10,0.85); padding:10px 16px; border:1px solid var(--border-color);" class="mono-text">
          <span style="font-size:10px; color:var(--text-secondary); display:block; text-transform:uppercase; font-weight:bold;">Coordinates</span>
          <span style="font-size:11px; color:#FFF;">${issue.location.lat.toFixed(5)}, ${issue.location.lng.toFixed(5)}</span>
        </div>
      </div>

      <!-- Grid layout -->
      <div class="grid-12">
        
        <!-- LEFT: Detail Section (8 columns) -->
        <div style="grid-column: span 8;" class="mobile-grid-12">
          
          <div style="margin-bottom: 24px;">
            <div style="display:flex; gap:10px; align-items:center; margin-bottom:8px;">
              <span class="mono-text" style="font-size:12px; font-weight:bold; color:var(--text-secondary);">${issue.id}</span>
              <span class="badge badge-critical" id="issue-detail-badge">${issue.status}</span>
            </div>
            <h1 style="font-size: 26px; line-height: 1.1; margin-bottom: 8px;">${issue.title}</h1>
            <span style="font-family:var(--font-display); font-weight:800; font-size:11px; color:var(--text-secondary); text-transform:uppercase; display:block;">${cleanCat}</span>
          </div>

          <div class="mono-text" style="font-size:12px; color:var(--text-secondary); border-bottom:1px solid var(--border-color); padding-bottom:16px; margin-bottom:24px;">
            SEVERITY: <span style="color:var(--status-critical); font-weight:bold;">${activeBlocks}</span><span style="color:var(--border-color);">${inactiveBlocks}</span> ${issue.severity}/10
          </div>

          <div style="font-size:14px; color:#E0E0E0; line-height:1.7; margin-bottom:32px;">
            <h3 style="font-size:12px; margin-bottom:12px; color:var(--text-secondary);">Citizen Observations</h3>
            ${issue.description}
          </div>

          <!-- Formal AI generated Complaint text -->
          <div style="border-left: 3px solid var(--accent-white); padding-left: 20px; margin-bottom:40px; background:var(--surface-color); padding: 24px;">
            <h4 style="font-size:10px; color:var(--text-secondary); font-family:var(--font-display); letter-spacing:0.1em; margin-bottom:12px; text-transform:uppercase;">AI-Generated Formal Complaint</h4>
            <blockquote class="mono-text" style="font-size:12px; color:var(--text-primary); line-height:1.7; font-style:normal;">
              ${issue.formal_description}
            </blockquote>
          </div>

          <!-- Embedded Verification Map -->
          <div style="margin-bottom:40px;">
            <h3 style="font-size:14px; margin-bottom:16px;">Community Verification</h3>
            <div class="card" style="padding:16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
              <div>
                <span class="mono-text" style="font-size:16px; font-weight:bold; color:var(--status-resolved);">${issue.verification_count}</span>
                <span style="font-size:12px; color:var(--text-secondary); margin-left:6px;">citizens have verified this hazard location</span>
              </div>
              <button class="btn btn-primary" id="btn-verify-detail" style="padding: 8px 16px; font-size:12px;">I've seen this too — Verify</button>
            </div>
            
            <div id="verify-map-target" style="height: 180px; border:1px solid var(--border-color); background:#000;"></div>
          </div>

          <!-- Comments Feed -->
          <div>
            <h3 style="font-size:14px; margin-bottom:20px; border-bottom:1px solid var(--border-color); padding-bottom:12px;">Comments (${comments.length})</h3>
            
            <div style="display:flex; flex-direction:column; gap:16px; margin-bottom:24px;" id="comments-list-box">
              ${comments.map(c => `
                <div class="card" style="padding:16px; ${c.official ? 'border-left: 3px solid var(--status-resolved);' : ''}">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:11px;">
                    <span style="font-weight:bold; color:var(--accent-white); display:flex; align-items:center; gap:6px;">
                      @${c.display_name} 
                      ${c.official ? `<span class="badge badge-resolved" style="font-size:8px; padding:2px 4px;">OFFICIAL BADGE</span>` : ''}
                    </span>
                    <span class="mono-text" style="color:var(--text-secondary);">${new Date(c.created_at).toLocaleDateString('en-IN')}</span>
                  </div>
                  <div style="font-size:13px; color:var(--text-primary);">${c.text}</div>
                </div>
              `).join('')}
            </div>

            <!-- Comment input -->
            <div class="card" style="padding:16px;">
              <textarea class="form-control" id="comment-text-input" rows="2" placeholder="Add a comment to this issue..." style="resize:none; font-size:12px; margin-bottom:12px;"></textarea>
              <div style="display:flex; justify-content:flex-end;">
                <button class="btn btn-primary" id="btn-submit-comment" style="padding:8px 16px; font-size:11px;">Add Comment</button>
              </div>
            </div>
          </div>

        </div>

        <!-- RIGHT: Timeline Section (4 columns) -->
        <div style="grid-column: span 4;" class="mobile-grid-12">
          <div class="card" style="position:sticky; top: 88px; padding: 24px;">
            <h3 style="font-size:12px; color:var(--text-secondary); margin-bottom:20px; border-bottom:1px solid var(--border-color); padding-bottom:8px; text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em;">Status Timeline</h3>
            
            <div id="timeline-container">
              ${renderStatusTimeline(issue)}
            </div>

            <div style="margin-top:24px; border-top:1px solid var(--border-color); padding-top:16px; font-size:12px;">
              <div style="margin-bottom:8px;"><strong>Assigned Dept:</strong> ${issue.assigned_dept || 'Pending department routing'}</div>
              <div style="margin-bottom:8px;"><strong>Officer:</strong> ${issue.assigned_officer || 'Pending allocation'}</div>
              <div><strong>Resolution Date:</strong> ${issue.status === 'RESOLVED' ? 'COMPLETED' : 'Est. 5–7 days'}</div>
            </div>
          </div>
        </div>

      </div>
    </div>

    <style>
      @media (max-width: 768px) {
        .mobile-grid-12 {
          grid-column: span 12 !important;
        }
      }
    </style>
  `;

  // Render Verification Map
  const verifyMapTarget = appEl.querySelector('#verify-map-target');
  renderMapView(verifyMapTarget, [issue], null, {
    center: { lat: issue.location.lat, lng: issue.location.lng },
    zoom: 16
  });

  // Share Hook
  appEl.querySelector('#btn-share').addEventListener('click', () => {
    const url = window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      alert("Share URL copied to clipboard.");
    } else {
      alert(`Share this link: ${url}`);
    }
  });

  // Verify Hook
  const verifyBtn = appEl.querySelector('#btn-verify-detail');
  verifyBtn.addEventListener('click', async () => {
    const userJson = localStorage.getItem('cp_current_user');
    if (!userJson) {
      alert("Authentication required to verify issues. Please login.");
      navigate('/auth');
      return;
    }
    const user = JSON.parse(userJson);
    verifyBtn.disabled = true;
    verifyBtn.innerText = "Verifying...";
    
    const success = await dbService.verifyIssue(issue.id, user.uid, issue.location);
    if (success) {
      verifyBtn.innerText = "Verified ✓";
      verifyBtn.style.borderColor = "var(--status-resolved)";
      verifyBtn.style.color = "var(--status-resolved)";
      verifyBtn.style.background = "transparent";
      
      // Update count locally
      issue.verification_count += 1;
      appEl.querySelector('.mono-text[id="verify-count-val"]'); // dummy check
      
      // Reload current page to see update
      setTimeout(() => navigate(`/issue/${issue.id}`), 500);
    } else {
      verifyBtn.innerText = "Already Verified";
    }
  });

  // Comment Hook
  const commentBtn = appEl.querySelector('#btn-submit-comment');
  const commentText = appEl.querySelector('#comment-text-input');
  const commentsListBox = appEl.querySelector('#comments-list-box');
  
  commentBtn.addEventListener('click', async () => {
    const userJson = localStorage.getItem('cp_current_user');
    if (!userJson) {
      alert("Authentication required to comment. Please login.");
      navigate('/auth');
      return;
    }
    const user = JSON.parse(userJson);
    const textVal = commentText.value.trim();
    if (!textVal) return;

    commentBtn.disabled = true;
    commentBtn.innerText = "Adding...";

    try {
      // Officer role simulator
      const isOfficial = user.email.endsWith('@parivartan.org') || user.displayName === "Official_PWD";
      const newComment = await dbService.addComment(issue.id, user.uid, user.displayName, textVal, isOfficial);
      
      // Add comments to box
      const html = `
        <div class="card" style="padding:16px; ${isOfficial ? 'border-left: 3px solid var(--status-resolved);' : ''} animation: fadeIn 0.3s ease-out;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:11px;">
            <span style="font-weight:bold; color:var(--accent-white); display:flex; align-items:center; gap:6px;">
              @${user.displayName}
              ${isOfficial ? `<span class="badge badge-resolved" style="font-size:8px; padding:2px 4px;">OFFICIAL BADGE</span>` : ''}
            </span>
            <span class="mono-text" style="color:var(--text-secondary);">Just now</span>
          </div>
          <div style="font-size:13px; color:var(--text-primary);">${textVal}</div>
        </div>
      `;
      commentsListBox.insertAdjacentHTML('beforeend', html);
      commentText.value = '';
      commentBtn.innerText = "Add Comment";
      commentBtn.disabled = false;
      
    } catch (err) {
      alert(err.message);
      commentBtn.innerText = "Add Comment";
      commentBtn.disabled = false;
    }
  });

  // Duplicate Merger Hook
  const mergeBtn = appEl.querySelector('#btn-merge-dup');
  if (mergeBtn) {
    mergeBtn.addEventListener('click', async () => {
      mergeBtn.disabled = true;
      mergeBtn.innerText = "Merging...";
      
      // Simulating duplicates merge
      await dbService.verifyIssue(duplicate.id, issue.reporter_uid || "guest", issue.location);
      alert(`Report merged successfully! Your findings were added as a verification pin on issue #${duplicate.id}.`);
      
      // Navigate to duplicate issue
      navigate(`/issue/${duplicate.id}`);
    });
  }

  // Update navbar badge styling inside details
  const detailBadge = appEl.querySelector('#issue-detail-badge');
  if (issue.status === 'IN_PROGRESS') {
    detailBadge.className = 'badge badge-pending';
    detailBadge.innerText = 'In Progress';
  } else if (issue.status === 'RESOLVED') {
    detailBadge.className = 'badge badge-resolved';
    detailBadge.innerText = 'Resolved';
  } else {
    detailBadge.className = 'badge badge-critical';
    detailBadge.innerText = 'Open';
  }
}
