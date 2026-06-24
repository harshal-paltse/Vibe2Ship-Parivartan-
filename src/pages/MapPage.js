import { renderMapView } from '../components/MapView';
import { dbService } from '../lib/db';
import { navigate } from '../main';

export async function MapPage(appEl, params) {
  let activeFilters = {
    category: "ALL",
    status: "ALL",
    severity: 1
  };
  let showHeatmap = false;
  let issues = [];

  appEl.innerHTML = `
    <!-- Top Filter Bar -->
    <div style="height: 52px; background:var(--surface-color); border-bottom:1px solid var(--border-color); display:flex; align-items:center; padding: 0 var(--gutter); gap: 16px; overflow-x:auto;" class="mono-text">
      <!-- Category filters -->
      <div style="display:flex; gap:8px; align-items:center;">
        <span style="font-size:10px; color:var(--text-secondary); text-transform:uppercase;">Category:</span>
        <select class="form-control" id="filter-category" style="padding:4px 8px; font-size:11px; height:auto; width:auto; border-radius:0;">
          <option value="ALL">All Categories</option>
          <option value="POTHOLE">Potholes</option>
          <option value="WATER_LEAK">Water Leaks</option>
          <option value="BROKEN_STREETLIGHT">Broken Light</option>
          <option value="GARBAGE_DUMP">Garbage Dumps</option>
          <option value="ROAD_DAMAGE">Road Damage</option>
          <option value="BLOCKED_DRAIN">Blocked Drain</option>
        </select>
      </div>

      <!-- Status filters -->
      <div style="display:flex; gap:8px; align-items:center;">
        <span style="font-size:10px; color:var(--text-secondary); text-transform:uppercase;">Status:</span>
        <select class="form-control" id="filter-status" style="padding:4px 8px; font-size:11px; height:auto; width:auto; border-radius:0;">
          <option value="ALL">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
        </select>
      </div>

      <!-- Severity slider -->
      <div style="display:flex; gap:8px; align-items:center; min-width: 140px;">
        <span style="font-size:10px; color:var(--text-secondary); text-transform:uppercase; white-space:nowrap;">Min Severity:</span>
        <input type="range" min="1" max="10" value="1" id="filter-severity" style="padding:0; height:4px; flex:1;" />
        <span style="font-size:11px; font-weight:bold; color:var(--status-critical);" id="severity-val-indicator">1</span>
      </div>

      <!-- Heatmap Toggle -->
      <div style="margin-left:auto; display:flex; align-items:center; gap:8px;">
        <label for="heatmap-toggle" style="font-size:10px; color:var(--text-secondary); text-transform:uppercase; cursor:pointer; user-select:none;">Heatmap Layer</label>
        <input type="checkbox" id="heatmap-toggle" style="width:14px; height:14px; cursor:pointer;" />
      </div>
    </div>

    <!-- Map and Sidepanel Layout -->
    <div style="display:flex; height: calc(100vh - 64px - 52px); position:relative; overflow:hidden;" id="map-page-body">
      
      <!-- LEFT MAP PANEL -->
      <div style="flex:1; height:100%;" id="map-render-target"></div>

      <!-- RIGHT SIDEBAR SLIDER PANEL -->
      <div id="map-sidebar-panel" style="width: 380px; height:100%; background:var(--surface-color); border-left:1px solid var(--border-color); transform: translateX(100%); transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1); position:absolute; right:0; top:0; z-index:50; display:flex; flex-direction:column; overflow-y:auto;" class="mobile-sidebar-override">
        <!-- Dynamic sidebar content injected here -->
      </div>

    </div>

    <style>
      @media (max-width: 768px) {
        #map-page-body {
          flex-direction: column;
          height: calc(100vh - 64px - 52px - 60px);
        }
        .mobile-sidebar-override {
          width: 100% !important;
          height: 260px !important;
          top: auto !important;
          bottom: 0 !important;
          transform: translateY(100%) !important;
          border-left: none !important;
          border-top: 1px solid var(--border-color);
        }
      }
    </style>
  `;

  const mapTarget = appEl.querySelector('#map-render-target');
  const sidebar = appEl.querySelector('#map-sidebar-panel');
  const categoryFilter = appEl.querySelector('#filter-category');
  const statusFilter = appEl.querySelector('#filter-status');
  const severityFilter = appEl.querySelector('#filter-severity');
  const severityVal = appEl.querySelector('#severity-val-indicator');
  const heatmapToggle = appEl.querySelector('#heatmap-toggle');

  // Load Initial Data
  async function loadMapData() {
    issues = await dbService.getIssues(activeFilters);
    
    // Render Map
    renderMapView(mapTarget, issues, (clickedIssue) => {
      openSidebar(clickedIssue);
    }, {
      showHeatmap: showHeatmap
    });
  }

  await loadMapData();

  // Filters hook
  categoryFilter.addEventListener('change', e => {
    activeFilters.category = e.target.value;
    loadMapData();
  });

  statusFilter.addEventListener('change', e => {
    activeFilters.status = e.target.value;
    loadMapData();
  });

  severityFilter.addEventListener('input', e => {
    const val = e.target.value;
    severityVal.innerText = val;
    activeFilters.severity = parseInt(val);
    loadMapData();
  });

  heatmapToggle.addEventListener('change', e => {
    showHeatmap = e.target.checked;
    loadMapData();
  });

  // Sidebar Controls
  function openSidebar(issue) {
    let badgeClass = 'badge-critical';
    let statusText = 'Open';
    
    if (issue.status === 'IN_PROGRESS') {
      badgeClass = 'badge-pending';
      statusText = 'In Progress';
    } else if (issue.status === 'RESOLVED') {
      badgeClass = 'badge-resolved';
      statusText = 'Resolved';
    }

    const cleanCat = issue.category.replace('_', ' ');
    const activeBlocks = '█'.repeat(issue.severity);
    const inactiveBlocks = '░'.repeat(10 - issue.severity);

    const imageUrl = (issue.media && issue.media.length > 0) 
      ? issue.media[0].url 
      : 'https://images.unsplash.com/photo-1599740831114-17180a5a67a5?auto=format&fit=crop&w=400&q=80';

    sidebar.innerHTML = `
      <div style="position:relative; width:100%; height:160px; background:#000; overflow:hidden; border-bottom:1px solid var(--border-color);" class="mobile-hide">
        <img src="${imageUrl}" style="width:100%; height:100%; object-fit:cover; opacity:0.8;" />
        <button id="close-sidebar-btn" style="position:absolute; top:12px; right:12px; border:1px solid var(--border-color); background:var(--bg-color); width:28px; height:28px; color:#FFF; display:flex; align-items:center; justify-content:center; z-index:10; font-weight:bold;">×</button>
      </div>

      <div style="padding: 20px; display:flex; flex-direction:column; gap:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="mono-text" style="font-size:12px; color:var(--text-secondary); font-weight:bold;">${issue.id}</span>
          <span class="badge ${badgeClass}">${statusText}</span>
        </div>

        <div>
          <h3 style="font-size:18px; margin-bottom:4px; color:#FFFFFF;">${issue.title}</h3>
          <span style="font-family:var(--font-display); font-weight:800; font-size:10px; color:var(--text-secondary); text-transform:uppercase; display:block;">${cleanCat}</span>
        </div>

        <div class="mono-text" style="font-size:11px; color:var(--text-secondary);">
          SEV: <span style="color:var(--status-critical); font-weight:bold;">${activeBlocks}</span><span style="color:var(--border-color);">${inactiveBlocks}</span> ${issue.severity}/10
        </div>

        <div style="font-size:12px; color:var(--text-secondary);">
          <div>📍 ${issue.location.address}</div>
          <div style="margin-top:6px;">👤 Reported by ${issue.reporter_name}</div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border-color); padding-top:16px; margin-top:4px;">
          <div style="font-size:12px; color:var(--text-secondary);">
            <strong>${issue.verification_count}</strong> Verifications
          </div>
          <button class="btn btn-primary" id="btn-verify-inc" style="padding: 6px 12px; font-size:11px;">Verify +1</button>
        </div>

        <div style="display:flex; gap:10px; margin-top:8px;">
          <button class="btn" id="btn-track-issue" style="flex:1; font-size:11px; padding:8px;" data-link href="/issue/${issue.id}">Track Detail →</button>
          <button class="btn" id="btn-close-mob" style="display:none; font-size:11px; padding:8px;" class="mobile-show">Close</button>
        </div>
      </div>
    `;

    // Slide sidebar in
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      sidebar.style.transform = 'translateY(0)';
    } else {
      sidebar.style.transform = 'translateX(0)';
    }

    // Attach Event Listeners
    const closeBtn = sidebar.querySelector('#close-sidebar-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    
    const closeMob = sidebar.querySelector('#btn-close-mob');
    if (closeMob) {
      closeMob.style.display = isMobile ? 'block' : 'none';
      closeMob.addEventListener('click', closeSidebar);
    }

    sidebar.querySelector('#btn-track-issue').addEventListener('click', (e) => {
      e.preventDefault();
      navigate(`/issue/${issue.id}`);
    });

    const verifyBtn = sidebar.querySelector('#btn-verify-inc');
    verifyBtn.addEventListener('click', async () => {
      const userJson = localStorage.getItem('cp_current_user');
      if (!userJson) {
        alert("Authentication required to verify reports. Please Sign In.");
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
        
        // Refresh markers
        loadMapData();
      } else {
        verifyBtn.innerText = "Already Verified";
        verifyBtn.disabled = true;
      }
    });
  }

  function closeSidebar() {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      sidebar.style.transform = 'translateY(100%)';
    } else {
      sidebar.style.transform = 'translateX(100%)';
    }
  }
}
