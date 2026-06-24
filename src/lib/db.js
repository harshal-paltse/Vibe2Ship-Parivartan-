import { isMockMode, auth as fAuth, db as fDb } from './firebase';
import { 
  collection, doc, getDocs, getDoc, addDoc, setDoc, updateDoc, 
  query, where, orderBy, onSnapshot, serverTimestamp, limit 
} from 'firebase/firestore';
import { 
  signInWithPopup, GoogleAuthProvider, signOut as fSignOut,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged
} from 'firebase/auth';

// Helper for generating custom issue IDs: CV-YYYY-NNNNN
function generateIssueId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `CV-${year}-${rand}`;
}

// Seed Data for local simulation
const SEED_ISSUES = [
  {
    id: "CV-2026-08471",
    title: "Deep pothole near Dadar Station market curve",
    description: "Deep pothole filled with rainwater near Dadar station market. Vehicles are swerving sharply to avoid it, creating extreme collision hazards.",
    formal_description: "CIVIC NOTICE: A critical road surface failure (pothole) has been identified near Dadar West Station, Ward 4, Mumbai. The hazard poses an immediate danger to traffic flow and increases collision risk. Prompt asphalt patching is required to restore traffic safety.",
    category: "POTHOLE",
    severity: 8,
    urgency: "HIGH",
    status: "IN_PROGRESS",
    location: {
      lat: 19.0178,
      lng: 72.8478,
      address: "Dadar West, near Railway Station, Ward 4, Mumbai",
      ward: "4",
      city: "Mumbai"
    },
    media: [{ type: "image", url: "/pothole_mumbai.png" }],
    reporter_uid: "uid_seed_1",
    anonymous: false,
    reporter_name: "harsh_civic",
    verification_count: 38,
    comment_count: 3,
    points_awarded: 95,
    ai_confidence: 0.96,
    duplicate_of: null,
    assigned_dept: "Public Works Department",
    assigned_officer: "S. V. Kamble (Executive Engineer)",
    resolution_notes: null,
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    resolved_at: null,
    tags: ["dangerous", "blocking-traffic"]
  },
  {
    id: "CV-2026-08210",
    title: "FC Road sidewalk water line rupture",
    description: "Main water utility pipe has burst under the pavement blocks on FC Road, Pune. Clean drinking water is gushing out and flooding the shopping walkway.",
    formal_description: "CIVIC NOTICE: A major utility conduit pipe rupture has occurred along Fergusson College Road, Ward 3, Pune. Pressurized water release is causing pedestrian walkway erosion. Immediate isolation and pipeline repair are advised to prevent structural damage.",
    category: "WATER_LEAK",
    severity: 9,
    urgency: "IMMEDIATE",
    status: "OPEN",
    location: {
      lat: 18.5204,
      lng: 73.8413,
      address: "Fergusson College Road, Ward 3, Pune",
      ward: "3",
      city: "Pune"
    },
    media: [{ type: "image", url: "/waterleak_pune.png" }],
    reporter_uid: "uid_seed_2",
    anonymous: true,
    reporter_name: "Anonymous Citizen",
    verification_count: 24,
    comment_count: 5,
    points_awarded: 120,
    ai_confidence: 0.97,
    duplicate_of: null,
    assigned_dept: "Water Supply Division",
    assigned_officer: null,
    resolution_notes: null,
    created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    resolved_at: null,
    tags: ["flooding", "utility-failure"]
  },
  {
    id: "CV-2026-07914",
    title: "Overflowing garbage dump in MG Road market area",
    description: "Solid refuse bin has been overflowing for the last three days near the MG Road market corner in Nashik. Dogs are scattering the waste on the street.",
    formal_description: "CIVIC NOTICE: SWM refuse container overflow reported near MG Road market, Ward 7, Nashik. The solid waste accumulation creates sanitary concerns and requires dispatch of a municipal clearing vehicle.",
    category: "GARBAGE_DUMP",
    severity: 6,
    urgency: "MEDIUM",
    status: "RESOLVED",
    location: {
      lat: 19.9975,
      lng: 73.7898,
      address: "MG Road market corner, Ward 7, Nashik",
      ward: "7",
      city: "Nashik"
    },
    media: [{ type: "image", url: "/garbage_nashik.png" }],
    reporter_uid: "uid_seed_3",
    anonymous: false,
    reporter_name: "priya_nashik",
    verification_count: 14,
    comment_count: 2,
    points_awarded: 80,
    ai_confidence: 0.91,
    duplicate_of: null,
    assigned_dept: "Sanitation & Solid Waste",
    assigned_officer: "A. R. Patil",
    resolution_notes: "Garbage container cleared and area disinfected using bleach powder. Scheduled collection frequency increased.",
    created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    resolved_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ["waste", "hygiene"]
  },
  {
    id: "CV-2026-07112",
    title: "Broken streetlight causing total darkness in Kothrud lane",
    description: "The street light in Kothrud lane has been non-functional for over a week, leading to absolute darkness and security worries at night.",
    formal_description: "CIVIC NOTICE: PWD electrical luminaire failure reported in Kothrud lane, Ward 5, Pune. Dark zone creates security risks. Luminaire replacement advised.",
    category: "BROKEN_STREETLIGHT",
    severity: 5,
    urgency: "MEDIUM",
    status: "OPEN",
    location: {
      lat: 18.5074,
      lng: 73.8077,
      address: "Kothrud housing lane, Ward 5, Pune",
      ward: "5",
      city: "Pune"
    },
    media: [{ type: "image", url: "/broken_streetlight.png" }],
    reporter_uid: "uid_seed_1",
    anonymous: false,
    reporter_name: "harsh_civic",
    verification_count: 12,
    comment_count: 1,
    points_awarded: 60,
    ai_confidence: 0.93,
    duplicate_of: null,
    assigned_dept: "Electrical Department",
    assigned_officer: null,
    resolution_notes: null,
    created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    resolved_at: null,
    tags: ["darkness", "security"]
  }
];

const SEED_USERS = [
  { uid: "uid_seed_3", display_name: "priya_nashik", points: 2840, reports_count: 47, verifications_count: 312, resolved_count: 38, badges: ["FIRST_REPORT", "VERIFIED_10", "SERIAL_REPORTER"] },
  { uid: "uid_seed_4", display_name: "ward7_hero", points: 1920, reports_count: 31, verifications_count: 198, resolved_count: 24, badges: ["FIRST_REPORT", "VERIFIED_10", "NIGHT_WATCH"] },
  { uid: "uid_seed_1", display_name: "harsh_civic", points: 1640, reports_count: 28, verifications_count: 145, resolved_count: 19, badges: ["FIRST_REPORT", "VERIFIED_10"] }
];

const SEED_COMMENTS = [
  { id: "c1", issue_id: "CV-2026-08471", user_uid: "uid_seed_3", display_name: "priya_nashik", text: "This has been here for 3 weeks, nearly caused an accident last Sunday. Glad someone finally reported it!", created_at: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(), official: false },
  { id: "c2", issue_id: "CV-2026-08471", user_uid: "uid_pwd_officer", display_name: "Official_PWD", text: "Issue logged. Inspection team dispatched today.", created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), official: true },
  { id: "c3", issue_id: "CV-2026-08210", user_uid: "uid_seed_4", display_name: "ward7_hero", text: "Water levels rising. Shops near the entrance are putting up sandbags. Pls fix ASAP!", created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), official: false }
];

const SEED_PREDICTIONS = [
  { ward: "5", category: "POTHOLE", risk_level: "HIGH", prediction_text: "Post-monsoon water logging combined with high traffic volume signals a high probability of road structural degradation and pothole formations in Ward 5 within the next 15 days.", confidence: 0.82, recommended_action: "Execute pre-emptive asphalt inspections along Sector 9 access lanes by Oct 15.", generated_at: new Date().toISOString() },
  { ward: "7", category: "GARBAGE_DUMP", risk_level: "HIGH", prediction_text: "Garbage report frequencies are trending upwards by 34% near the Sector 9 market access road. Waste containers are overflowing during weekend peaks.", confidence: 0.78, recommended_action: "Establish daily refuse collections rather than bi-weekly pickups in Ward 7 market districts.", generated_at: new Date().toISOString() }
];

// Helper to initialize local storage database
function initMockDb() {
  if (!localStorage.getItem('cp_issues')) {
    localStorage.setItem('cp_issues', JSON.stringify(SEED_ISSUES));
  }
  if (!localStorage.getItem('cp_users')) {
    localStorage.setItem('cp_users', JSON.stringify(SEED_USERS));
  }
  if (!localStorage.getItem('cp_comments')) {
    localStorage.setItem('cp_comments', JSON.stringify(SEED_COMMENTS));
  }
  if (!localStorage.getItem('cp_predictions')) {
    localStorage.setItem('cp_predictions', JSON.stringify(SEED_PREDICTIONS));
  }
  if (!localStorage.getItem('cp_verifications')) {
    localStorage.setItem('cp_verifications', JSON.stringify([]));
  }
  if (!localStorage.getItem('cp_notifications')) {
    localStorage.setItem('cp_notifications', JSON.stringify([]));
  }
}

if (isMockMode) {
  initMockDb();
}

// --- DB INTERFACE LAYER ---

export const dbService = {
  // --- AUTH SERVICES ---
  
  onAuthStateChange(callback) {
    if (isMockMode) {
      const checkAuth = () => {
        const userJson = localStorage.getItem('cp_current_user');
        if (userJson) {
          callback(JSON.parse(userJson));
        } else {
          callback(null);
        }
      };
      // Initial check
      checkAuth();
      // Listen for local auth updates
      window.addEventListener('cp-auth-change', checkAuth);
      return () => window.removeEventListener('cp-auth-change', checkAuth);
    } else {
      return onAuthStateChanged(fAuth, async (firebaseUser) => {
        if (firebaseUser) {
          // Fetch additional profile info from Firestore
          const docRef = doc(fDb, 'users', firebaseUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            callback({ ...firebaseUser, ...docSnap.data() });
          } else {
            callback(firebaseUser);
          }
        } else {
          callback(null);
        }
      });
    }
  },

  async signInWithGoogle() {
    if (isMockMode) {
      const mockUser = {
        uid: "uid_harsh_dev",
        email: "harsh@parivartan.org",
        displayName: "harsh_civic",
        photoURL: "https://api.dicebear.com/7.x/bottts/svg?seed=harsh",
        points: 120,
        badges: ["FIRST_REPORT"],
        reports_count: 1,
        verifications_count: 3,
        resolved_count: 0,
        ward: "7",
        city: "Nashik"
      };
      localStorage.setItem('cp_current_user', JSON.stringify(mockUser));
      // Trigger event
      window.dispatchEvent(new Event('cp-auth-change'));
      return mockUser;
    } else {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(fAuth, provider);
      // Fetch or onboard user
      const userRef = doc(fDb, 'users', result.user.uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        const newProfile = {
          uid: result.user.uid,
          display_name: result.user.displayName || "Citizen",
          email: result.user.email,
          photo_url: result.user.photoURL || "",
          ward: "",
          city: "",
          points: 0,
          badges: [],
          reports_count: 0,
          verifications_count: 0,
          resolved_count: 0,
          created_at: new Date().toISOString()
        };
        await setDoc(userRef, newProfile);
        return { ...result.user, ...newProfile };
      }
      return { ...result.user, ...userSnap.data() };
    }
  },

  async signOut() {
    if (isMockMode) {
      localStorage.removeItem('cp_current_user');
      window.dispatchEvent(new Event('cp-auth-change'));
    } else {
      await fSignOut(fAuth);
    }
  },

  async onboardUser(uid, ward, city) {
    if (isMockMode) {
      const user = JSON.parse(localStorage.getItem('cp_current_user') || '{}');
      user.ward = ward;
      user.city = city;
      localStorage.setItem('cp_current_user', JSON.stringify(user));
      // Save in users leaderboard pool too
      let users = JSON.parse(localStorage.getItem('cp_users') || '[]');
      const idx = users.findIndex(u => u.uid === uid);
      if (idx !== -1) {
        users[idx] = { ...users[idx], ward, city };
      } else {
        users.push({ uid, display_name: user.displayName, points: 0, reports_count: 0, verifications_count: 0, resolved_count: 0, badges: [], ward, city });
      }
      localStorage.setItem('cp_users', JSON.stringify(users));
      window.dispatchEvent(new Event('cp-auth-change'));
      window.dispatchEvent(new Event('cp-leaderboard-change'));
      return user;
    } else {
      const userRef = doc(fDb, 'users', uid);
      await updateDoc(userRef, { ward, city });
      return { ward, city };
    }
  },

  // --- ISSUES SERVICES ---
  
  async getIssues(filters = {}) {
    if (isMockMode) {
      let issues = JSON.parse(localStorage.getItem('cp_issues') || '[]');
      if (filters.category && filters.category !== 'ALL') {
        issues = issues.filter(i => i.category === filters.category);
      }
      if (filters.status && filters.status !== 'ALL') {
        issues = issues.filter(i => i.status === filters.status);
      }
      if (filters.severity) {
        issues = issues.filter(i => i.severity >= filters.severity);
      }
      // Sort: newest first
      return issues.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else {
      let q = collection(fDb, 'issues');
      let constraints = [];
      if (filters.category && filters.category !== 'ALL') {
        constraints.push(where('category', '==', filters.category));
      }
      if (filters.status && filters.status !== 'ALL') {
        constraints.push(where('status', '==', filters.status));
      }
      if (filters.severity) {
        constraints.push(where('severity', '>=', filters.severity));
      }
      constraints.push(orderBy('created_at', 'desc'));
      const qry = query(q, ...constraints);
      const snap = await getDocs(qry);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
  },

  async getIssue(id) {
    if (isMockMode) {
      const issues = JSON.parse(localStorage.getItem('cp_issues') || '[]');
      return issues.find(i => i.id === id) || null;
    } else {
      const docRef = doc(fDb, 'issues', id);
      const snap = await getDoc(docRef);
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    }
  },

  async createIssue(issueData) {
    if (isMockMode) {
      const issues = JSON.parse(localStorage.getItem('cp_issues') || '[]');
      const newId = generateIssueId();
      const user = JSON.parse(localStorage.getItem('cp_current_user') || '{}');
      
      const newIssue = {
        id: newId,
        title: issueData.title,
        description: issueData.description,
        formal_description: issueData.formal_description || "Generated civic notice text.",
        category: issueData.category,
        severity: issueData.severity || 5,
        urgency: issueData.urgency || "MEDIUM",
        status: "OPEN",
        location: issueData.location,
        media: issueData.media || [],
        reporter_uid: issueData.anonymous ? null : (user.uid || "guest"),
        reporter_name: issueData.anonymous ? "Anonymous Citizen" : (user.displayName || "Citizen"),
        anonymous: issueData.anonymous,
        verification_count: 0,
        comment_count: 0,
        points_awarded: 20,
        ai_confidence: issueData.ai_confidence || 0.90,
        duplicate_of: null,
        assigned_dept: issueData.suggested_department || "Municipal Administration",
        assigned_officer: null,
        resolution_notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        resolved_at: null,
        tags: issueData.tags || []
      };
      
      issues.unshift(newIssue);
      localStorage.setItem('cp_issues', JSON.stringify(issues));

      // Award points to user
      if (!issueData.anonymous && user.uid) {
        this._awardPointsToUser(user.uid, 20, 'FIRST_REPORT');
      }

      return newIssue;
    } else {
      // In Production, call cloud function or insert directly
      const colRef = collection(fDb, 'issues');
      const docId = generateIssueId();
      const docRef = doc(colRef, docId);
      const docData = { ...issueData, id: docId, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      await setDoc(docRef, docData);
      return docData;
    }
  },

  async verifyIssue(issueId, userUid, location) {
    if (isMockMode) {
      const verifications = JSON.parse(localStorage.getItem('cp_verifications') || '[]');
      // Check if already verified
      const exists = verifications.some(v => v.issue_id === issueId && v.user_uid === userUid);
      if (exists) return false;

      // Add verification
      verifications.push({ issue_id: issueId, user_uid: userUid, location, created_at: new Date().toISOString() });
      localStorage.setItem('cp_verifications', JSON.stringify(verifications));

      // Update issue verification count
      const issues = JSON.parse(localStorage.getItem('cp_issues') || '[]');
      const issueIdx = issues.findIndex(i => i.id === issueId);
      if (issueIdx !== -1) {
        issues[issueIdx].verification_count += 1;
        // Award points bonus
        if (issues[issueIdx].verification_count === 10) {
          issues[issueIdx].points_awarded += 25; // 10+ verifications bonus
        }
        localStorage.setItem('cp_issues', JSON.stringify(issues));
      }

      // Award points to verifier
      this._awardPointsToUser(userUid, 5, 'VERIFIED_10');

      return true;
    } else {
      // Create verification doc in collection
      const verificationRef = doc(fDb, 'verifications', `${userUid}_${issueId}`);
      await setDoc(verificationRef, { issue_id: issueId, user_uid: userUid, location, created_at: serverTimestamp() });
      return true;
    }
  },

  async updateIssueStatus(issueId, status, notes, officerName) {
    if (isMockMode) {
      const issues = JSON.parse(localStorage.getItem('cp_issues') || '[]');
      const issueIdx = issues.findIndex(i => i.id === issueId);
      if (issueIdx !== -1) {
        issues[issueIdx].status = status;
        issues[issueIdx].updated_at = new Date().toISOString();
        if (notes) issues[issueIdx].resolution_notes = notes;
        if (officerName) issues[issueIdx].assigned_officer = officerName;
        if (status === 'RESOLVED') {
          issues[issueIdx].resolved_at = new Date().toISOString();
          // Award resolution points to reporter
          const reporterUid = issues[issueIdx].reporter_uid;
          if (reporterUid && reporterUid !== 'guest') {
            this._awardPointsToUser(reporterUid, 50, 'RESOLVER');
          }
        }
        localStorage.setItem('cp_issues', JSON.stringify(issues));
        
        // Add a mock notification for status update
        const reporterUid = issues[issueIdx].reporter_uid;
        if (reporterUid && reporterUid !== 'guest') {
          this._createNotification(reporterUid, "STATUS_CHANGE", `Issue Status Updated`, `Your reported issue ${issueId} is now ${status.replace('_', ' ')}.`, `/issue/${issueId}`);
        }
        return issues[issueIdx];
      }
      return null;
    } else {
      const docRef = doc(fDb, 'issues', issueId);
      const updateData = { status, updated_at: new Date().toISOString() };
      if (notes) updateData.resolution_notes = notes;
      if (officerName) updateData.assigned_officer = officerName;
      if (status === 'RESOLVED') updateData.resolved_at = new Date().toISOString();
      await updateDoc(docRef, updateData);
    }
  },

  // --- COMMENTS SERVICES ---

  async getComments(issueId) {
    if (isMockMode) {
      const comments = JSON.parse(localStorage.getItem('cp_comments') || '[]');
      return comments.filter(c => c.issue_id === issueId).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    } else {
      const q = query(collection(fDb, 'comments'), where('issue_id', '==', issueId), orderBy('created_at', 'asc'));
      const snap = await getDocs(q);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
  },

  async addComment(issueId, userUid, userName, text, isOfficial = false) {
    // Basic spam filter
    if (text.toLowerCase().includes('spam') || text.toLowerCase().includes('fake')) {
      throw new Error("Comment flagged as potential spam.");
    }
    
    if (isMockMode) {
      const comments = JSON.parse(localStorage.getItem('cp_comments') || '[]');
      const newComment = {
        id: `c_${Date.now()}`,
        issue_id: issueId,
        user_uid: userUid,
        display_name: userName,
        text,
        official: isOfficial,
        created_at: new Date().toISOString()
      };
      comments.push(newComment);
      localStorage.setItem('cp_comments', JSON.stringify(comments));

      // Update comment count on issue
      const issues = JSON.parse(localStorage.getItem('cp_issues') || '[]');
      const idx = issues.findIndex(i => i.id === issueId);
      if (idx !== -1) {
        issues[idx].comment_count += 1;
        localStorage.setItem('cp_issues', JSON.stringify(issues));
      }

      this._awardPointsToUser(userUid, 3);
      return newComment;
    } else {
      const commentsCol = collection(fDb, 'comments');
      const docRef = await addDoc(commentsCol, {
        issue_id: issueId,
        user_uid: userUid,
        display_name: userName,
        text,
        official: isOfficial,
        created_at: new Date().toISOString()
      });
      return { id: docRef.id };
    }
  },

  // --- LEADERBOARD & STATS SERVICES ---

  onLeaderboardChange(callback) {
    if (isMockMode) {
      const handleUpdate = async () => {
        const board = await this.getLeaderboard();
        callback(board);
      };
      
      // Call once initially
      handleUpdate();

      window.addEventListener('cp-leaderboard-change', handleUpdate);
      window.addEventListener('storage', handleUpdate); // sync across tabs/updates

      return () => {
        window.removeEventListener('cp-leaderboard-change', handleUpdate);
        window.removeEventListener('storage', handleUpdate);
      };
    } else {
      const q = query(collection(fDb, 'users'), orderBy('points', 'desc'), limit(50));
      return onSnapshot(q, (snap) => {
        const rankings = snap.docs.map(doc => doc.data());
        callback(rankings);
      });
    }
  },

  async getLeaderboard() {
    if (isMockMode) {
      const users = JSON.parse(localStorage.getItem('cp_users') || '[]');
      // Add current user if not present
      const curr = JSON.parse(localStorage.getItem('cp_current_user') || 'null');
      if (curr && !users.some(u => u.uid === curr.uid)) {
        users.push({
          uid: curr.uid,
          display_name: curr.displayName,
          points: curr.points || 0,
          reports_count: curr.reports_count || 0,
          verifications_count: curr.verifications_count || 0,
          resolved_count: curr.resolved_count || 0,
          badges: curr.badges || []
        });
      }
      return users.sort((a, b) => b.points - a.points);
    } else {
      const q = query(collection(fDb, 'users'), orderBy('points', 'desc'), limit(50));
      const snap = await getDocs(q);
      return snap.docs.map(doc => doc.data());
    }
  },

  async getStats() {
    if (isMockMode) {
      const issues = JSON.parse(localStorage.getItem('cp_issues') || '[]');
      const users = JSON.parse(localStorage.getItem('cp_users') || '[]');
      
      const total = issues.length;
      const resolved = issues.filter(i => i.status === 'RESOLVED').length;
      const pending = issues.filter(i => i.status === 'IN_PROGRESS' || i.status === 'OPEN').length;
      
      // Compute avg resolution time (in days)
      const resolvedIssues = issues.filter(i => i.status === 'RESOLVED' && i.resolved_at);
      let avgDays = 4.2; // default fallback seed
      if (resolvedIssues.length > 0) {
        const totalMs = resolvedIssues.reduce((sum, i) => {
          return sum + (new Date(i.resolved_at) - new Date(i.created_at));
        }, 0);
        avgDays = Number((totalMs / resolvedIssues.length / (1000 * 60 * 60 * 24)).toFixed(1));
      }

      // Count by category
      const categories = {};
      issues.forEach(i => {
        categories[i.category] = (categories[i.category] || 0) + 1;
      });

      return {
        totalIssues: total + 2844, // Pad with dummy city historical stats
        resolvedIssues: resolved + 1920,
        pendingIssues: pending,
        avgDays: avgDays,
        citizensCount: users.length + 8338,
        categories
      };
    } else {
      // Production dashboard stats aggregator
      const docRef = doc(fDb, 'dashboard', 'stats');
      const snap = await getDoc(docRef);
      return snap.exists() ? snap.data() : { totalIssues: 2847, resolvedIssues: 1923, avgDays: 4.2, citizensCount: 8341, categories: {} };
    }
  },

  async getPredictions() {
    if (isMockMode) {
      return JSON.parse(localStorage.getItem('cp_predictions') || '[]');
    } else {
      const q = query(collection(fDb, 'predictions'), orderBy('generated_at', 'desc'), limit(10));
      const snap = await getDocs(q);
      return snap.docs.map(doc => doc.data());
    }
  },

  // --- NOTIFICATIONS SERVICES ---

  async getNotifications(userUid) {
    if (isMockMode) {
      const notes = JSON.parse(localStorage.getItem('cp_notifications') || '[]');
      return notes.filter(n => n.user_uid === userUid).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else {
      const q = query(collection(fDb, 'notifications'), where('user_uid', '==', userUid), orderBy('created_at', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
  },

  async markNotificationsRead(userUid) {
    if (isMockMode) {
      let notes = JSON.parse(localStorage.getItem('cp_notifications') || '[]');
      notes = notes.map(n => n.user_uid === userUid ? { ...n, read: true } : n);
      localStorage.setItem('cp_notifications', JSON.stringify(notes));
    } else {
      // Bulk update
    }
  },

  // --- PRIVATE UTILITIES (SIMULATOR ONLY) ---

  _awardPointsToUser(uid, pts, badgeTrigger = null) {
    // Update local user if logged in
    const curr = JSON.parse(localStorage.getItem('cp_current_user') || 'null');
    if (curr && curr.uid === uid) {
      curr.points = (curr.points || 0) + pts;
      if (badgeTrigger === 'FIRST_REPORT' && !curr.badges.includes('FIRST_REPORT')) {
        curr.badges.push('FIRST_REPORT');
        curr.reports_count = (curr.reports_count || 0) + 1;
      }
      if (badgeTrigger === 'VERIFIED_10' && !curr.badges.includes('VERIFIED_10')) {
        curr.verifications_count = (curr.verifications_count || 0) + 1;
        if (curr.verifications_count >= 10) curr.badges.push('VERIFIED_10');
      }
      if (badgeTrigger === 'RESOLVER') {
        curr.resolved_count = (curr.resolved_count || 0) + 1;
        if (curr.resolved_count >= 10 && !curr.badges.includes('RESOLVER')) curr.badges.push('RESOLVER');
      }
      localStorage.setItem('cp_current_user', JSON.stringify(curr));
      window.dispatchEvent(new Event('cp-auth-change'));
    }

    // Update leaderboard pool
    let users = JSON.parse(localStorage.getItem('cp_users') || '[]');
    const idx = users.findIndex(u => u.uid === uid);
    if (idx !== -1) {
      users[idx].points += pts;
      if (badgeTrigger === 'FIRST_REPORT') {
        users[idx].reports_count += 1;
        if (!users[idx].badges.includes('FIRST_REPORT')) users[idx].badges.push('FIRST_REPORT');
      }
      if (badgeTrigger === 'VERIFIED_10') {
        users[idx].verifications_count += 1;
        if (users[idx].verifications_count >= 10 && !users[idx].badges.includes('VERIFIED_10')) users[idx].badges.push('VERIFIED_10');
      }
      if (badgeTrigger === 'RESOLVER') {
        users[idx].resolved_count += 1;
        if (users[idx].resolved_count >= 10 && !users[idx].badges.includes('RESOLVER')) users[idx].badges.push('RESOLVER');
      }
      localStorage.setItem('cp_users', JSON.stringify(users));
      window.dispatchEvent(new Event('cp-leaderboard-change'));
    }
  },

  _createNotification(uid, type, title, body, url) {
    const notes = JSON.parse(localStorage.getItem('cp_notifications') || '[]');
    notes.push({
      id: `n_${Date.now()}`,
      user_uid: uid,
      type,
      title,
      body,
      url,
      read: false,
      created_at: new Date().toISOString()
    });
    localStorage.setItem('cp_notifications', JSON.stringify(notes));
  }
};
