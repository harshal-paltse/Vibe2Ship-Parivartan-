export const DARK_MAP_STYLE = [
  {
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#0a0a0a"
      }
    ]
  },
  {
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#888888"
      }
    ]
  },
  {
    "elementType": "labels.text.stroke",
    "stylers": [
      {
        "color": "#0a0a0a"
      }
    ]
  },
  {
    "featureType": "road",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#1a1a1a"
      }
    ]
  },
  {
    "featureType": "road",
    "elementType": "geometry.stroke",
    "stylers": [
      {
        "color": "#2a2a2a"
      }
    ]
  },
  {
    "featureType": "road.highway",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#222222"
      }
    ]
  },
  {
    "featureType": "water",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#050505"
      }
    ]
  },
  {
    "featureType": "poi",
    "stylers": [
      {
        "visibility": "off"
      }
    ]
  },
  {
    "featureType": "transit",
    "stylers": [
      {
        "visibility": "off"
      }
    ]
  }
];

// Dynamically load Google Maps script
let mapsLoadingPromise = null;

export function loadGoogleMapsSDK() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
  
  if (window.google && window.google.maps) {
    return Promise.resolve(window.google.maps);
  }

  if (mapsLoadingPromise) {
    return mapsLoadingPromise;
  }

  mapsLoadingPromise = new Promise((resolve, reject) => {
    if (!apiKey) {
      console.warn("Google Maps API Key is missing. Maps UI will run in simulated fallback.");
      resolve(null);
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=visualization,places`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = (err) => reject(err);
    document.head.appendChild(script);
  });

  return mapsLoadingPromise;
}

// Custom Marker styling generators (using canvas for mock or SVG for production)
export function getMarkerIcon(status, canvasColor) {
  // If actual google.maps is not loaded, we return a color string
  let color = "#FF3B3B"; // OPEN (critical)
  if (status === "IN_PROGRESS") color = "#FF9500";
  if (status === "RESOLVED") color = "#00C853";

  return {
    path: "M 0, 0 m -6, 0 a 6,6 0 1,0 12,0 a 6,6 0 1,0 -12,0",
    fillColor: color,
    fillOpacity: 1,
    strokeColor: "#FFFFFF",
    strokeWeight: 1.5,
    scale: 1.5
  };
}
