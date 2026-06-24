// Dynamically load Leaflet CSS and JS scripts
let leafletPromise = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise((resolve, reject) => {
    // Inject Leaflet CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    link.crossOrigin = '';
    document.head.appendChild(link);

    // Inject Leaflet JS
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.crossOrigin = '';
    script.onload = () => resolve(window.L);
    script.onerror = (e) => reject(e);
    document.head.appendChild(script);
  });

  return leafletPromise;
}

export async function renderMapView(container, issues, onMarkerClick, config = {}) {
  const { center = { lat: 19.9975, lng: 73.7898 }, zoom = 14, draggablePin = false, onPinDragEnd = null, showHeatmap = false } = config;
  
  // Inject Map specific layout styling
  const styles = `
    .map-wrapper {
      position: relative;
      width: 100%;
      height: 100%;
      background-color: #0A0A0A;
      border: 1px solid var(--border-color);
    }
    .map-canvas {
      width: 100%;
      height: 100%;
    }
    /* Custom Leaflet Dark Override */
    .leaflet-popup-content-wrapper, .leaflet-popup-tip {
      background: var(--surface-color) !important;
      color: var(--text-primary) !important;
      border: 1px solid var(--border-color) !important;
      border-radius: 0px !important;
      box-shadow: none !important;
    }
    .leaflet-bar {
      border: 1px solid var(--border-color) !important;
      box-shadow: none !important;
      border-radius: 0px !important;
    }
    .leaflet-bar a {
      background-color: var(--surface-color) !important;
      color: var(--text-primary) !important;
      border: none !important;
      border-bottom: 1px solid var(--border-color) !important;
      border-radius: 0px !important;
      transition: background 0.2s;
    }
    .leaflet-bar a:hover {
      background-color: var(--surface-elevated) !important;
      color: var(--accent-white) !important;
    }
  `;

  if (!document.getElementById('map-view-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'map-view-styles';
    styleEl.innerHTML = styles;
    document.head.appendChild(styleEl);
  }

  container.innerHTML = `<div class="map-wrapper"><div class="map-canvas"></div></div>`;
  const mapCanvas = container.querySelector('.map-canvas');

  try {
    const L = await loadLeaflet();
    
    // Initialize map
    const map = L.map(mapCanvas, {
      zoomControl: true,
      attributionControl: false
    }).setView([center.lat, center.lng], zoom);

    // Use CartoDB Dark Matter tile layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 20
    }).addTo(map);

    // Render Markers
    issues.forEach(issue => {
      let color = "#FF3B3B"; // OPEN
      if (issue.status === "IN_PROGRESS") color = "#FF9500";
      if (issue.status === "RESOLVED") color = "#00C853";

      const marker = L.circleMarker([issue.location.lat, issue.location.lng], {
        color: '#FFFFFF',
        weight: 1.5,
        fillColor: color,
        fillOpacity: 0.9,
        radius: 7
      }).addTo(map);

      // Popup content
      marker.bindPopup(`
        <div style="font-family: var(--font-body); font-size:12px;">
          <strong style="color: #FFF; font-family: var(--font-mono);">${issue.id}</strong><br>
          <strong style="color: ${color}; text-transform: uppercase; font-size: 10px;">${issue.category.replace('_', ' ')}</strong><br>
          <span style="color: var(--text-secondary); display:block; margin-top:4px;">${issue.location.address}</span>
        </div>
      `);

      marker.on('click', () => {
        if (onMarkerClick) onMarkerClick(issue);
      });
    });

    // Draggable Pin for Report page
    if (draggablePin) {
      const dotIcon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="width: 16px; height: 16px; background-color: var(--status-critical); border: 2px solid #FFFFFF; border-radius: 50% !important;"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });

      const dragPin = L.marker([center.lat, center.lng], {
        draggable: true,
        icon: dotIcon
      }).addTo(map);

      if (onPinDragEnd) {
        dragPin.on('dragend', () => {
          const latLng = dragPin.getLatLng();
          onPinDragEnd({ lat: latLng.lat, lng: latLng.lng });
        });
      }

      // Re-center on map click
      map.on('click', (e) => {
        dragPin.setLatLng(e.latlng);
        if (onPinDragEnd) {
          onPinDragEnd({ lat: e.latlng.lat, lng: e.latlng.lng });
        }
      });
    }

  } catch (err) {
    console.error("Leaflet Map failed to initialize", err);
    mapCanvas.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:center; height:100%; color:var(--status-critical); font-family:var(--font-mono); font-size:11px;">
        Error loading Map Engine
      </div>
    `;
  }
}
