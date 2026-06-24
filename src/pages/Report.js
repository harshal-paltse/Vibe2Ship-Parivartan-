import { renderMapView } from '../components/MapView';
import { dbService } from '../lib/db';
import { navigate } from '../main';

export function ReportPage(appEl, params) {
  let currentStep = 1;
  let fileData = null;
  let uploadUrl = "";
  
  // Form State
  let issueForm = {
    title: "",
    description: "",
    formal_description: "",
    category: "POTHOLE",
    severity: 5,
    urgency: "MEDIUM",
    suggested_department: "Public Works Department",
    ai_confidence: 0.92,
    location: {
      lat: 19.9975,
      lng: 73.7898,
      address: "MG Road, near Clock Tower, Ward 7, Nashik",
      ward: "7",
      city: "Nashik"
    },
    media: [],
    anonymous: false,
    tags: []
  };

  appEl.innerHTML = `
    <div class="container" style="max-width: 600px;">
      <!-- Page Title -->
      <div style="margin-bottom: 32px;">
        <span style="font-family:var(--font-mono); font-size:12px; color:var(--text-secondary);">Wizard / Report</span>
        <h1 style="font-size: 24px; margin-top: 4px;">Submit Civic Issue</h1>
        <p style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">Follow the steps to log a tracked resolution action.</p>
      </div>

      <!-- Step Indicator Bar -->
      <div class="mono-text" style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-secondary); border-bottom:1px solid var(--border-color); padding-bottom:12px; margin-bottom:32px;">
        <span id="step-indicator-text">Step 1/5: Media upload</span>
        <span id="step-percentage">20%</span>
      </div>

      <!-- Step Form Content -->
      <div id="step-content-container" class="card" style="padding: 24px;">
        <!-- Dynamic content goes here -->
      </div>

      <!-- Navigation Actions -->
      <div style="display:flex; justify-content:space-between; margin-top: 24px;" id="nav-actions-container">
        <button class="btn" id="prev-step-btn" style="visibility:hidden;">Back</button>
        <button class="btn btn-primary" id="next-step-btn" disabled>Proceed →</button>
      </div>
    </div>
  `;

  const contentContainer = appEl.querySelector('#step-content-container');
  const prevBtn = appEl.querySelector('#prev-step-btn');
  const nextBtn = appEl.querySelector('#next-step-btn');
  const indicatorText = appEl.querySelector('#step-indicator-text');
  const percentageText = appEl.querySelector('#step-percentage');

  // Trigger Step Render
  renderStep();

  function updateNavButtons() {
    // Control visibility of Back button
    if (currentStep === 1 || currentStep === 5) {
      prevBtn.style.visibility = 'hidden';
    } else {
      prevBtn.style.visibility = 'visible';
    }

    // Control text of Next button
    if (currentStep === 4) {
      nextBtn.innerText = 'Submit Report ✓';
    } else if (currentStep === 5) {
      nextBtn.style.display = 'none';
      prevBtn.style.display = 'none';
    } else {
      nextBtn.innerText = 'Proceed →';
      nextBtn.style.display = 'inline-flex';
    }
  }

  function renderStep() {
    updateNavButtons();
    
    // Update Indicators
    const percent = currentStep * 20;
    percentageText.innerText = `${percent}%`;

    switch (currentStep) {
      case 1:
        indicatorText.innerText = "Step 1/5: Media upload";
        renderStep1();
        break;
      case 2:
        indicatorText.innerText = "Step 2/5: AI classification";
        renderStep2();
        break;
      case 3:
        indicatorText.innerText = "Step 3/5: Location selection";
        renderStep3();
        break;
      case 4:
        indicatorText.innerText = "Step 4/5: Additional details";
        renderStep4();
        break;
      case 5:
        indicatorText.innerText = "Step 5/5: File confirmation";
        renderStep5();
        break;
    }
  }

  // --- STEP 1: MEDIA UPLOAD ---
  function renderStep1() {
    contentContainer.innerHTML = `
      <div style="text-align:center;">
        <label for="media-upload-input" style="cursor:pointer; display:block;">
          <div style="border: 1px dashed var(--border-color); padding: 40px 20px; transition: background var(--transition-speed); background:rgba(255,255,255,0.01);" id="drag-drop-zone">
            <div style="font-size: 32px; margin-bottom: 12px;">📷</div>
            <div style="font-family: var(--font-display); font-weight:800; font-size:14px; text-transform:uppercase; margin-bottom:8px;">Drag & Drop Media</div>
            <div style="font-size: 12px; color: var(--text-secondary); margin-bottom:16px;">or click to browse from device</div>
            <div class="mono-text" style="font-size: 10px; color: var(--text-secondary);">Supports JPG, PNG, MP4 (max 50MB)</div>
          </div>
        </label>
        <input type="file" id="media-upload-input" accept="image/*,video/*" style="display:none;" />
        
        <div id="upload-preview-container" style="margin-top: 20px; display:none; border: 1px solid var(--border-color); padding: 12px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width: 60px; height: 60px; background:#000; border:1px solid var(--border-color);" id="preview-thumbnail"></div>
            <div style="flex:1; text-align:left;">
              <div id="preview-filename" style="font-size: 13px; font-weight: bold; word-break: break-all;">file.jpg</div>
              <div id="preview-filesize" class="mono-text" style="font-size: 11px; color: var(--text-secondary);">0 KB</div>
            </div>
          </div>
          <div style="height: 2px; width: 100%; background: var(--border-color); margin-top:12px; position:relative;">
            <div id="upload-progress-bar" style="position:absolute; top:0; left:0; bottom:0; width:0%; background:#FFFFFF; transition: width 0.3s;"></div>
          </div>
        </div>
      </div>
    `;

    const fileInput = contentContainer.querySelector('#media-upload-input');
    const dragZone = contentContainer.querySelector('#drag-drop-zone');
    const previewContainer = contentContainer.querySelector('#upload-preview-container');
    const previewThumbnail = contentContainer.querySelector('#preview-thumbnail');
    const filenameEl = contentContainer.querySelector('#preview-filename');
    const filesizeEl = contentContainer.querySelector('#preview-filesize');
    const progressBar = contentContainer.querySelector('#upload-progress-bar');

    // Restore state if file already selected
    if (fileData) {
      showFilePreview(fileData);
      nextBtn.disabled = false;
    }

    fileInput.addEventListener('change', e => {
      if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
      }
    });

    // Drag-and-drop events
    dragZone.addEventListener('dragover', e => {
      e.preventDefault();
      dragZone.style.background = 'rgba(255,255,255,0.03)';
    });

    dragZone.addEventListener('dragleave', () => {
      dragZone.style.background = 'rgba(255,255,255,0.01)';
    });

    dragZone.addEventListener('drop', e => {
      e.preventDefault();
      dragZone.style.background = 'rgba(255,255,255,0.01)';
      if (e.dataTransfer.files.length > 0) {
        handleFileSelect(e.dataTransfer.files[0]);
      }
    });

    function handleFileSelect(file) {
      if (file.size > 50 * 1024 * 1024) {
        alert("File size exceeds 50MB restriction.");
        return;
      }
      fileData = file;
      showFilePreview(file);
      simulateProgress();
    }

    function showFilePreview(file) {
      previewContainer.style.display = 'block';
      filenameEl.innerText = file.name;
      filesizeEl.innerText = `${(file.size / 1024).toFixed(1)} KB`;

      // Set thumbnail preview
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = e => {
          previewThumbnail.innerHTML = `<img src="${e.target.result}" style="width:100%; height:100%; object-fit:cover;" />`;
          issueForm.media = [{ type: 'image', url: e.target.result }];
        };
        reader.readAsDataURL(file);
      } else {
        // Video file
        previewThumbnail.innerHTML = `<div style="display:flex; align-items:center; justify-content:center; height:100%; font-size:24px;">📹</div>`;
        // Mock standard video thumbnail
        issueForm.media = [{ type: 'image', url: 'https://images.unsplash.com/photo-1599740831114-17180a5a67a5?auto=format&fit=crop&w=400&q=80' }];
      }
    }

    function simulateProgress() {
      nextBtn.disabled = true;
      let width = 0;
      const interval = setInterval(() => {
        width += 15;
        if (width >= 100) {
          width = 100;
          clearInterval(interval);
          nextBtn.disabled = false;
        }
        progressBar.style.width = `${width}%`;
      }, 100);
    }
  }

  // --- STEP 2: AI CATEGORIZATION ---
  function renderStep2() {
    contentContainer.innerHTML = `
      <div id="ai-processing-view" style="text-align:center; padding: 20px 0;">
        <div style="font-size:32px; animation: aiSpin 1.5s linear infinite; display:inline-block; margin-bottom:16px;">🔄</div>
        <h4 style="font-size:12px; font-family:var(--font-display); letter-spacing:0.1em; text-transform:uppercase;">Scanning via Gemini AI Engine</h4>
        <p style="font-size:12px; color:var(--text-secondary); margin-top:4px;">Running SafeSearch and Label verification logs...</p>
      </div>

      <div id="ai-results-view" style="display:none;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:16px; margin-bottom:16px;">
          <div>
            <div style="font-size:11px; font-family:var(--font-display); color:var(--text-secondary); text-transform:uppercase;">Detected Hazard</div>
            <h3 style="font-size:20px; color:#FFFFFF; margin-top:4px;" id="ai-detected-cat">POTHOLE</h3>
          </div>
          <div class="card" style="padding: 8px 12px; text-align:center;">
            <div class="mono-text" style="font-size: 14px; font-weight:bold; color:var(--status-resolved);">94%</div>
            <div style="font-size:9px; color:var(--text-secondary); text-transform:uppercase;">Confidence</div>
          </div>
        </div>

        <div class="form-group">
          <label>Override Category Selection</label>
          <select class="form-control" id="ai-cat-override" style="font-family:var(--font-display); font-weight:800; font-size:12px; text-transform:uppercase;">
            <option value="POTHOLE">Pothole (Road Hazard)</option>
            <option value="WATER_LEAK">Water Leak (Utility pipe burst)</option>
            <option value="BROKEN_STREETLIGHT">Broken Streetlight (Darkness)</option>
            <option value="GARBAGE_DUMP">Garbage Dump (Waste collection gap)</option>
            <option value="ROAD_DAMAGE">Road Damage (Cracks / Erosion)</option>
            <option value="BLOCKED_DRAIN">Blocked Drain (Flooding risk)</option>
            <option value="OTHER">Other Issue</option>
          </select>
        </div>

        <div class="form-group">
          <label style="display:flex; justify-content:space-between;">
            <span>Severity Score Rating</span>
            <span class="mono-text" id="severity-label-value" style="font-weight:bold; color:var(--status-critical);">5/10</span>
          </label>
          <input type="range" min="1" max="10" value="5" class="form-control" id="ai-severity-range" style="padding:0; height:8px;" />
          <div style="display:flex; justify-content:space-between; font-size:9px; color:var(--text-secondary); margin-top:6px; text-transform:uppercase; font-family:var(--font-mono);">
            <span>1 (Cosmetic)</span>
            <span>10 (Life-threatening)</span>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label>Suggested department</label>
          <input type="text" class="form-control" id="ai-suggested-dept" readonly />
        </div>
      </div>

      <style>
        @keyframes aiSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
    `;

    const processingView = contentContainer.querySelector('#ai-processing-view');
    const resultsView = contentContainer.querySelector('#ai-results-view');
    const catOverride = contentContainer.querySelector('#ai-cat-override');
    const severityRange = contentContainer.querySelector('#ai-severity-range');
    const severityLabel = contentContainer.querySelector('#severity-label-value');
    const deptInput = contentContainer.querySelector('#ai-suggested-dept');
    const detectedCat = contentContainer.querySelector('#ai-detected-cat');

    // Simulate AI delay
    nextBtn.disabled = true;
    setTimeout(() => {
      processingView.style.display = 'none';
      resultsView.style.display = 'block';
      nextBtn.disabled = false;

      // Deduce category from uploaded file name for mock intelligence!
      let guess = "POTHOLE";
      let dept = "Public Works Department";
      let urgency = "HIGH";
      let severity = 7;
      let confidence = 0.94;
      let formalDesc = "A critical road surface failure (pothole) has been identified on public roadways.";

      if (fileData) {
        const name = fileData.name.toLowerCase();
        if (name.includes('water') || name.includes('leak') || name.includes('pipe')) {
          guess = "WATER_LEAK";
          dept = "Water Supply Division";
          urgency = "IMMEDIATE";
          severity = 9;
          confidence = 0.97;
          formalDesc = "Pressurized water pipe leakage identified, causing utility fluid waste and pavement flooding.";
        } else if (name.includes('light') || name.includes('dark') || name.includes('bulb')) {
          guess = "BROKEN_STREETLIGHT";
          dept = "Electrical Department";
          urgency = "MEDIUM";
          severity = 5;
          confidence = 0.91;
          formalDesc = "Functional luminaire outage detected, resulting in total loss of night illumination.";
        } else if (name.includes('garbage') || name.includes('dump') || name.includes('waste') || name.includes('trash')) {
          guess = "GARBAGE_DUMP";
          dept = "Sanitation & Solid Waste";
          urgency = "MEDIUM";
          severity = 6;
          confidence = 0.89;
          formalDesc = "Accumulated solid waste pile on public spaces, presenting hygiene hazards.";
        }
      }

      // Pre-fill state
      issueForm.category = guess;
      issueForm.suggested_department = dept;
      issueForm.severity = severity;
      issueForm.urgency = urgency;
      issueForm.ai_confidence = confidence;
      issueForm.formal_description = formalDesc;

      // Update UI
      detectedCat.innerText = guess.replace('_', ' ');
      catOverride.value = guess;
      severityRange.value = severity;
      severityLabel.innerText = `${severity}/10`;
      deptInput.value = dept;

    }, 1500);

    // Event hooks
    catOverride.addEventListener('change', e => {
      const selected = e.target.value;
      issueForm.category = selected;
      let dept = "Public Works Department";
      let formal = "Civic defect registered on roadway.";
      
      if (selected === "WATER_LEAK") {
        dept = "Water Supply Division";
        formal = "Utility water conduit pipe leak identified.";
      } else if (selected === "BROKEN_STREETLIGHT") {
        dept = "Electrical Department";
        formal = "Illumination streetlight node failure reported.";
      } else if (selected === "GARBAGE_DUMP") {
        dept = "Sanitation & Solid Waste";
        formal = "Refuse accumulation pile reported in local space.";
      } else if (selected === "BLOCKED_DRAIN") {
        dept = "Sewage and Drainage Division";
        formal = "Silt deposit blockage inside public drain node.";
      }

      deptInput.value = dept;
      issueForm.suggested_department = dept;
      issueForm.formal_description = formal;
    });

    severityRange.addEventListener('input', e => {
      severityLabel.innerText = `${e.target.value}/10`;
      issueForm.severity = parseInt(e.target.value);
      if (issueForm.severity >= 8) {
        issueForm.urgency = "IMMEDIATE";
      } else if (issueForm.severity >= 5) {
        issueForm.urgency = "HIGH";
      } else {
        issueForm.urgency = "MEDIUM";
      }
    });
  }

  // --- STEP 3: LOCATION ---
  function renderStep3() {
    contentContainer.innerHTML = `
      <div class="form-group">
        <label>Civic Coordinates Location</label>
        <div style="display:flex; gap:12px; margin-bottom:12px;">
          <button class="btn btn-primary" id="btn-gps" style="flex:1; font-size:11px; padding:8px;"><span style="margin-right:4px;">📍</span> Use My GPS</button>
          <input type="text" class="form-control" id="search-address" placeholder="Search address / landmark..." style="flex:2; font-size:12px; padding:8px 12px;" />
        </div>
        
        <!-- MAP TARGET CONTAINER -->
        <div id="report-map-canvas" style="height: 220px; border:1px solid var(--border-color); background:#000;"></div>
        
        <div style="margin-top:12px; padding:10px; background:var(--surface-elevated); border:1px solid var(--border-color);">
          <div style="font-size:10px; color:var(--text-secondary); text-transform:uppercase; font-family:var(--font-mono);">Resolved Address</div>
          <div id="resolved-address-label" style="font-size:12px; font-weight:bold; margin-top:4px; color:var(--accent-white);">
            ${issueForm.location.address}
          </div>
        </div>
      </div>
    `;

    const gpsBtn = contentContainer.querySelector('#btn-gps');
    const addressInput = contentContainer.querySelector('#search-address');
    const addressLabel = contentContainer.querySelector('#resolved-address-label');
    const mapCanvas = contentContainer.querySelector('#report-map-canvas');

    // Render interactive Map
    renderMapView(mapCanvas, [], null, {
      center: { lat: issueForm.location.lat, lng: issueForm.location.lng },
      zoom: 15,
      draggablePin: true,
      onPinDragEnd: (newCoords) => {
        issueForm.location.lat = parseFloat(newCoords.lat.toFixed(5));
        issueForm.location.lng = parseFloat(newCoords.lng.toFixed(5));
        // Reverse address resolution simulator
        const dummyAddresses = [
          "12, Sharanpur Road, Ward 11, Nashik",
          "Main Road near Mahatma Gandhi Statue, Ward 7, Nashik",
          "5, Sector 9 Market Lane, Ward 5, Nashik",
          "Gangapur Road, near Post Office, Ward 2, Nashik",
          "College Road near BYK College, Ward 3, Nashik"
        ];
        // Select matching dummy addresses
        const randAddr = dummyAddresses[Math.floor((newCoords.lat + newCoords.lng) * 1000) % dummyAddresses.length];
        
        issueForm.location.address = randAddr;
        addressLabel.innerText = randAddr;
        
        // Extract ward number
        const wardMatch = randAddr.match(/Ward (\d+)/);
        if (wardMatch) {
          issueForm.location.ward = wardMatch[1];
        }
      }
    });

    gpsBtn.addEventListener('click', () => {
      // Simulator GPS geolocation fetch
      gpsBtn.innerText = "Locating...";
      gpsBtn.disabled = true;
      setTimeout(() => {
        gpsBtn.innerHTML = `<span>📍</span> GPS Acquired`;
        issueForm.location = {
          lat: 19.9975,
          lng: 73.7898,
          address: "12, MG Road, near Clock Tower, Ward 7, Nashik",
          ward: "7",
          city: "Nashik"
        };
        addressLabel.innerText = issueForm.location.address;
        
        // Re-render map centered on GPS
        renderStep3();
      }, 800);
    });

    addressInput.addEventListener('keypress', e => {
      if (e.key === 'Enter') {
        const queryVal = addressInput.value.trim();
        if (queryVal) {
          issueForm.location.address = `${queryVal}, Nashik`;
          addressLabel.innerText = issueForm.location.address;
          // Randomize center for simulation
          issueForm.location.lat += (Math.random() - 0.5) * 0.005;
          issueForm.location.lng += (Math.random() - 0.5) * 0.005;
          renderStep3();
        }
      }
    });
  }

  // --- STEP 4: ADDITIONAL DETAILS ---
  function renderStep4() {
    contentContainer.innerHTML = `
      <div class="form-group">
        <label>Issue Description</label>
        <textarea class="form-control" id="form-desc" rows="4" placeholder="Describe what you saw. Be specific about locations, sizes, hazards..." style="resize:none; font-size:13px;"></textarea>
      </div>

      <div class="form-group">
        <label>Suggested Tags (Click to insert)</label>
        <div style="display:flex; flex-wrap:wrap; gap:8px;" id="tag-suggestions-box">
          <span class="badge" style="cursor:pointer;" data-tag="dangerous">dangerous</span>
          <span class="badge" style="cursor:pointer;" data-tag="blocking-traffic">blocking traffic</span>
          <span class="badge" style="cursor:pointer;" data-tag="since-2-weeks">since 2 weeks</span>
          <span class="badge" style="cursor:pointer;" data-tag="near-school">near school</span>
          <span class="badge" style="cursor:pointer;" data-tag="flooding-risk">flooding risk</span>
        </div>
      </div>

      <div class="form-group" style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border-color); padding-top:16px; margin-bottom:0;">
        <div>
          <label style="margin-bottom:0;">Report anonymously</label>
          <span style="font-size:10px; color:var(--text-secondary); display:block; text-transform:none;">Hide your name on public feed lists</span>
        </div>
        <div>
          <input type="checkbox" id="form-anon" style="width:18px; height:18px; cursor:pointer;" />
        </div>
      </div>
    `;

    const descInput = contentContainer.querySelector('#form-desc');
    const anonCheckbox = contentContainer.querySelector('#form-anon');
    const tagsBox = contentContainer.querySelector('#tag-suggestions-box');

    // Restore text
    descInput.value = issueForm.description;
    anonCheckbox.checked = issueForm.anonymous;

    // Handle tag additions
    tagsBox.querySelectorAll('.badge').forEach(badge => {
      const tagText = badge.getAttribute('data-tag');
      
      // highlight if already selected
      if (issueForm.tags.includes(tagText)) {
        badge.style.borderColor = '#FFFFFF';
        badge.style.color = '#FFFFFF';
      }

      badge.addEventListener('click', () => {
        if (issueForm.tags.includes(tagText)) {
          issueForm.tags = issueForm.tags.filter(t => t !== tagText);
          badge.style.borderColor = 'var(--border-color)';
          badge.style.color = 'var(--text-secondary)';
        } else {
          issueForm.tags.push(tagText);
          badge.style.borderColor = '#FFFFFF';
          badge.style.color = '#FFFFFF';
        }
      });
    });

    descInput.addEventListener('input', e => {
      issueForm.description = e.target.value;
      issueForm.title = e.target.value.split('.')[0].substring(0, 50); // Set title as first sentence
    });

    anonCheckbox.addEventListener('change', e => {
      issueForm.anonymous = e.target.checked;
    });
  }

  // --- STEP 5: FILE CONFIRMATION ---
  function renderStep5() {
    contentContainer.innerHTML = `
      <div style="text-align:center; padding:20px 0;">
        <div style="font-size:42px; color:var(--status-resolved); margin-bottom:16px;">✓</div>
        <h3 style="font-size:18px; font-family:var(--font-display); letter-spacing:0.05em; text-transform:uppercase;">Issue Filed Successfully</h3>
        <div class="mono-text" style="font-size:14px; font-weight:bold; color:var(--text-secondary); margin:12px 0 24px 0;" id="success-id-label">#CV-2026-XXXXX</div>
        
        <div class="card" style="padding:16px; text-align:left; background:var(--surface-elevated); margin-bottom:24px; font-size:12px;">
          <div style="margin-bottom:8px;"><strong>Department:</strong> ${issueForm.suggested_department}</div>
          <div style="margin-bottom:8px;"><strong>Expected resolution:</strong> 5–7 working days</div>
          <div style="color:var(--text-secondary);">You will receive push and email notification logs upon state adjustments.</div>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px;">
          <button class="btn btn-primary" id="btn-track">Track This Issue →</button>
          <button class="btn" id="btn-again">Report Another</button>
        </div>
      </div>
    `;

    const successIdLabel = contentContainer.querySelector('#success-id-label');
    const trackBtn = contentContainer.querySelector('#btn-track');
    const againBtn = contentContainer.querySelector('#btn-again');

    // Create and save issue
    dbService.createIssue(issueForm).then(savedIssue => {
      successIdLabel.innerText = savedIssue.id;

      trackBtn.addEventListener('click', () => {
        navigate(`/issue/${savedIssue.id}`);
      });
    });

    againBtn.addEventListener('click', () => {
      navigate('/report');
    });
  }

  // Bind step actions
  nextBtn.addEventListener('click', () => {
    if (currentStep < 5) {
      currentStep++;
      renderStep();
    }
  });

  prevBtn.addEventListener('click', () => {
    if (currentStep > 1) {
      currentStep--;
      renderStep();
    }
  });
}
