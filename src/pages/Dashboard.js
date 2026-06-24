import { renderCategoryChart, renderTrendChart } from '../components/Chart';
import { dbService } from '../lib/db';

export async function DashboardPage(appEl, params) {
  appEl.innerHTML = `
    <div class="container">
      
      <!-- Page Title -->
      <div style="margin-bottom: 32px;">
        <span style="font-family:var(--font-mono); font-size:12px; color:var(--text-secondary);">CITYWIDE IMPACT METRICS</span>
        <h1 style="font-size: 24px; margin-top: 4px;">Impact Dashboard</h1>
        <p style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">Data aggregates of municipal action accountability logs.</p>
      </div>

      <!-- Stats Metrics Cards -->
      <div class="grid-12" style="margin-bottom: 32px;" id="metrics-grid">
        <!-- Injected below -->
      </div>

      <!-- Charts grid splits -->
      <div class="grid-12" style="margin-bottom:32px;">
        
        <!-- Left: Category breakdown chart (8 columns) -->
        <div style="grid-column: span 8;" class="mobile-grid-12">
          <div class="card" style="height: 360px; display:flex; flex-direction:column;">
            <h3 style="font-size:12px; color:var(--text-secondary); margin-bottom:20px; border-bottom:1px solid var(--border-color); padding-bottom:8px; text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em;">Issues by Category</h3>
            <div style="flex:1; position:relative;">
              <canvas id="categoryChart"></canvas>
            </div>
          </div>
        </div>

        <!-- Right: Ward Rankings (4 columns) -->
        <div style="grid-column: span 4;" class="mobile-grid-12">
          <div class="card" style="height: 360px; display:flex; flex-direction:column; overflow:hidden;">
            <h3 style="font-size:12px; color:var(--text-secondary); margin-bottom:16px; border-bottom:1px solid var(--border-color); padding-bottom:8px; text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em;">Ward Performance</h3>
            <div style="flex:1; overflow-y:auto;">
              <table style="width:100%;">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Ward</th>
                    <th style="text-align:right;">Resolved</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="mono-text">#1</td>
                    <td>Ward 3</td>
                    <td style="text-align:right; font-weight:bold; color:var(--status-resolved);">92%</td>
                  </tr>
                  <tr>
                    <td class="mono-text">#2</td>
                    <td>Ward 11</td>
                    <td style="text-align:right; font-weight:bold; color:var(--status-resolved);">87%</td>
                  </tr>
                  <tr>
                    <td class="mono-text">#3</td>
                    <td>Ward 7</td>
                    <td style="text-align:right; font-weight:bold; color:var(--status-resolved);">79%</td>
                  </tr>
                  <tr>
                    <td class="mono-text">#4</td>
                    <td>Ward 5</td>
                    <td style="text-align:right; font-weight:bold; color:var(--status-pending);">68%</td>
                  </tr>
                  <tr>
                    <td class="mono-text">#5</td>
                    <td>Ward 19</td>
                    <td style="text-align:right; font-weight:bold; color:var(--status-critical);">41%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      <!-- Trend Chart -->
      <div class="card" style="height: 280px; margin-bottom: 32px; display:flex; flex-direction:column;">
        <h3 style="font-size:12px; color:var(--text-secondary); margin-bottom:20px; border-bottom:1px solid var(--border-color); padding-bottom:8px; text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em;">30-Day Resolution Speed Trend</h3>
        <div style="flex:1; position:relative;">
          <canvas id="trendChart"></canvas>
        </div>
      </div>

      <!-- Gemini Predictive Insights Section -->
      <div style="border-top: 1px solid var(--border-color); padding-top: 32px;">
        <h2 style="font-size:18px; margin-bottom:20px; display:flex; align-items:center; gap:8px;">
          <span>🔮 Predictive Insights</span>
          <span class="badge" style="font-size:9px; border-color:var(--status-pending); color:var(--status-pending);">POWERED BY GEMINI 1.5</span>
        </h2>
        
        <div class="grid-12" id="predictions-box">
          <!-- Injected below -->
        </div>
      </div>

    </div>

    <style>
      @media (max-width: 768px) {
        .mobile-grid-12 {
          grid-column: span 12 !important;
          height: auto !important;
        }
      }
    </style>
  `;

  // Fetch metrics data
  const stats = await dbService.getStats();
  
  // Render metrics cards
  const metricsGrid = appEl.querySelector('#metrics-grid');
  metricsGrid.innerHTML = `
    <div class="card" style="grid-column: span 3;" class="mobile-grid-12">
      <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase;">Reports Filed</div>
      <div class="mono-text" style="font-size:28px; font-weight:bold; margin-top:8px;">${stats.totalIssues}</div>
      <div style="font-size:10px; color:var(--status-resolved); margin-top:4px;">↑ 12% this week</div>
    </div>
    <div class="card" style="grid-column: span 3;" class="mobile-grid-12">
      <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase;">Resolved Actions</div>
      <div class="mono-text" style="font-size:28px; font-weight:bold; margin-top:8px; color:var(--status-resolved);">${stats.resolvedIssues}</div>
      <div style="font-size:10px; color:var(--status-resolved); margin-top:4px;">↑ 8% rate increase</div>
    </div>
    <div class="card" style="grid-column: span 3;" class="mobile-grid-12">
      <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase;">Avg Resolution</div>
      <div class="mono-text" style="font-size:28px; font-weight:bold; margin-top:8px; color:var(--status-pending);">${stats.avgDays} <span style="font-size:13px; font-weight:normal;">days</span></div>
      <div style="font-size:10px; color:var(--status-resolved); margin-top:4px;">↓ 0.8 days delay reduction</div>
    </div>
    <div class="card" style="grid-column: span 3;" class="mobile-grid-12">
      <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase;">Estimated Savings</div>
      <div class="mono-text" style="font-size:28px; font-weight:bold; margin-top:8px;">₹12.4L</div>
      <div style="font-size:10px; color:var(--text-secondary); margin-top:4px;">In municipal damages prevented</div>
    </div>
  `;

  // Draw Category chart
  const categoryCounts = stats.categories || {
    POTHOLE: 12,
    WATER_LEAK: 5,
    BROKEN_STREETLIGHT: 7,
    GARBAGE_DUMP: 4,
    OTHER: 2
  };
  const catCanvas = appEl.querySelector('#categoryChart');
  renderCategoryChart(catCanvas, categoryCounts);

  // Draw Trend chart
  const trendCanvas = appEl.querySelector('#trendChart');
  renderTrendChart(trendCanvas, {
    labels: ['June 01', 'June 07', 'June 14', 'June 21', 'June 23'],
    values: [5.2, 4.9, 4.6, 4.4, stats.avgDays]
  });

  // Load predictions
  const predictionsBox = appEl.querySelector('#predictions-box');
  const predictions = await dbService.getPredictions();

  if (predictions.length === 0) {
    predictionsBox.innerHTML = `
      <div style="grid-column: span 12; text-align:center; color:var(--text-secondary); padding:20px;">
        No predictive models compiled for Nashik city at this time.
      </div>
    `;
    return;
  }

  predictionsBox.innerHTML = predictions.map(p => `
    <div class="card" style="grid-column: span 6; border-left: 3px solid var(--status-critical); background:rgba(255,59,59,0.02);" class="mobile-grid-12">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <span class="mono-text" style="font-size:11px; font-weight:bold; color:var(--status-critical);">WARD ${p.ward} — ${p.category.replace('_', ' ')} SURGE RISK</span>
        <span class="badge" style="font-size:9px; border-color:var(--status-critical); color:var(--status-critical);">${Math.floor(p.confidence * 100)}% RISK CONFIDENCE</span>
      </div>
      <p style="font-size:13px; color:#FFFFFF; margin-bottom:12px; line-height:1.6;">${p.prediction_text}</p>
      <div style="font-size:12px; border-top:1px solid var(--border-color); padding-top:12px; color:var(--text-secondary);">
        <strong>Actionable Recommendation:</strong> ${p.recommended_action}
      </div>
    </div>
  `).join('');
}
