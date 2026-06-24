import './styles/tokens.css';
import './styles/reset.css';
import './styles/globals.css';

import { createIcons, Home, Map, Plus, BarChart2, User, LogOut, ShieldAlert } from 'lucide';
import { dbService } from './lib/db';

// Import pages
import { LandingPage } from './pages/Landing';
import { ReportPage } from './pages/Report';
import { MapPage } from './pages/MapPage';
import { IssuePage } from './pages/IssuePage';
import { DashboardPage } from './pages/Dashboard';
import { LeaderboardPage } from './pages/Leaderboard';
import { ProfilePage } from './pages/Profile';
import { AuthPage } from './pages/Auth';
import { AdminPage } from './pages/Admin';

const routes = {
  '/': LandingPage,
  '/report': ReportPage,
  '/map': MapPage,
  '/issue/:id': IssuePage,
  '/dashboard': DashboardPage,
  '/leaderboard': LeaderboardPage,
  '/profile': ProfilePage,
  '/auth': AuthPage,
  '/admin': AdminPage
};

// Global User State
let currentUser = null;

// Route Matcher
function getRouteHandler(path) {
  // Test dynamic routes first like /issue/:id
  for (const route of Object.keys(routes)) {
    if (route.includes('/:')) {
      const parts = route.split('/:');
      const routePrefix = parts[0];
      const paramName = parts[1];
      
      if (path.startsWith(routePrefix) && path !== routePrefix) {
        const paramValue = path.substring(routePrefix.length);
        if (!paramValue.includes('/')) {
          return {
            handler: routes[route],
            params: { [paramName]: paramValue }
          };
        }
      }
    }
  }

  // Exact matches
  if (routes[path]) {
    return { handler: routes[path], params: {} };
  }

  return { handler: LandingPage, params: {} }; // fallback
}

function updateMetadata(path) {
  let title = "Parivartan — Hyperlocal Civic Action";
  let description = "Report local issues, verify civic hazards, and track municipal resolution in real-time.";

  if (path === '/') {
    title = "Parivartan — Hyperlocal Civic Action";
    description = "Report local issues, verify civic hazards, and track municipal resolution in real-time.";
  } else if (path === '/report') {
    title = "Submit Civic Issue — Parivartan";
    description = "Follow the steps to log a tracked civic resolution action.";
  } else if (path === '/map') {
    title = "Interactive Civic Map — Parivartan";
    description = "Explore the live dashboard and map of reported community hazards in Nashik.";
  } else if (path.startsWith('/issue/')) {
    const issueId = path.split('/issue/')[1] || "";
    title = `#${issueId} Civic Issue — Parivartan`;
    description = `Track the live resolution timeline, verification counts, and official updates for issue #${issueId}.`;
  } else if (path === '/dashboard') {
    title = "Impact Metrics Dashboard — Parivartan";
    description = "Aggregated statistics and AI predictive forecasts on ward performance and resolution rates.";
  } else if (path === '/leaderboard') {
    title = "Civic Champions Leaderboard — Parivartan";
    description = "See citizens earning points by filing and verifying local issues.";
  } else if (path === '/profile') {
    title = "My Civic Profile — Parivartan";
    description = "Manage your home ward settings, contribution points, and view filed reports.";
  } else if (path === '/auth') {
    title = "Sign In — Parivartan";
    description = "Access the civic platform to report, verify, and resolve issues in your neighborhood.";
  } else if (path === '/admin') {
    title = "Officer Portal Console — Parivartan";
    description = "Authorized municipal console for dispatching and closing resolved civic hazard items.";
  }

  document.title = title;

  // Update meta description
  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement('meta');
    metaDesc.setAttribute('name', 'description');
    document.head.appendChild(metaDesc);
  }
  metaDesc.setAttribute('content', description);

  // Update og:title
  let ogTitle = document.querySelector('meta[property="og:title"]');
  if (!ogTitle) {
    ogTitle = document.createElement('meta');
    ogTitle.setAttribute('property', 'og:title');
    document.head.appendChild(ogTitle);
  }
  ogTitle.setAttribute('content', title);

  // Update og:description
  let ogDesc = document.querySelector('meta[property="og:description"]');
  if (!ogDesc) {
    ogDesc = document.createElement('meta');
    ogDesc.setAttribute('property', 'og:description');
    document.head.appendChild(ogDesc);
  }
  ogDesc.setAttribute('content', description);
}

// Router Navigation function
export function navigate(path, pushState = true) {
  if (pushState) {
    window.history.pushState({}, '', path);
  }

  // Perform active page cleanup to prevent memory leaks
  if (typeof window.activePageCleanup === 'function') {
    try {
      window.activePageCleanup();
    } catch (e) {
      console.error("Error during page cleanup:", e);
    }
    window.activePageCleanup = null;
  }
  
  const appEl = document.getElementById('app');
  appEl.className = 'animate-fade-in';
  
  // Clean dynamic class triggers
  setTimeout(() => {
    appEl.classList.remove('animate-fade-in');
  }, 350);

  const { handler, params } = getRouteHandler(path);
  
  // Render
  appEl.innerHTML = '';
  handler(appEl, params);
  
  // Update metadata for SEO
  updateMetadata(path);
  
  // Update nav UI active states
  updateActiveNavigation(path);
  
  // Re-run Lucide Icons rendering
  createIcons({
    icons: {
      Home, Map, Plus, BarChart2, User, LogOut, ShieldAlert
    }
  });

  // Scroll to top
  window.scrollTo(0, 0);
}

function updateActiveNavigation(path) {
  // Clear all actives
  document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(el => {
    el.classList.remove('active');
  });

  // Find matches and select
  document.querySelectorAll(`.nav-item[href="${path}"], .mobile-nav-item[href="${path}"]`).forEach(el => {
    el.classList.add('active');
  });
  
  // Highlight nested paths e.g. /issue/:id to map/feed
  if (path.startsWith('/issue/')) {
    document.querySelectorAll('.nav-item[href="/map"], .mobile-nav-item[href="/map"]').forEach(el => {
      el.classList.add('active');
    });
  }
}

// Intercept clicks on links for SPA transition
document.addEventListener('click', e => {
  const target = e.target.closest('[data-link]');
  if (target) {
    e.preventDefault();
    const href = target.getAttribute('href');
    navigate(href);
  }
});

// Window popstate (back/forward browser buttons)
window.addEventListener('popstate', () => {
  navigate(window.location.pathname, false);
});

// App Bootstrap & Authentication observer
document.addEventListener('DOMContentLoaded', () => {
  const authContainer = document.getElementById('auth-status-container');
  
  dbService.onAuthStateChange(user => {
    currentUser = user;
    if (user) {
      // Update nav link for signed in user
      authContainer.innerHTML = `
        <a href="/profile" class="nav-item btn active-accent" data-link>
          <span style="display:inline-flex; align-items:center; gap:6px;">
            <img src="${user.photoURL || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + user.displayName}" style="width:20px; height:20px; border-radius:50% !important;" />
            @${user.displayName || 'Citizen'}
          </span>
        </a>
      `;
    } else {
      authContainer.innerHTML = `
        <a href="/auth" class="nav-item btn" style="padding: 6px 14px;" data-link>Sign In</a>
      `;
    }
    
    // Bind click events on newly appended login items
    authContainer.querySelectorAll('[data-link]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        navigate(el.getAttribute('href'));
      });
    });

    // Run router on load
    navigate(window.location.pathname, false);
  });

  // Connect FCM service worker configuration
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then((registration) => {
      if (registration.active) {
        registration.active.postMessage({
          type: 'INIT_FIREBASE',
          config: {
            apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
            authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
            projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "civicpulse-prod",
            storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
            messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
            appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
          }
        });
      }
    });
  }
});
