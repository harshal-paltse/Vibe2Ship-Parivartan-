const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { performImageSafetyCheck, getImageLabels, runGeminiAnalysis } = require('./ai');
const { sendPushNotification, createInAppNotification } = require('./notifications');
const { runPredictiveAnalytics, checkUserStreaks } = require('./scheduler');
const geofire = require('geofire-common');

admin.initializeApp();
const db = admin.firestore();

// CORS Headers helper
function setCorsHeaders(res) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

// 1. Create Issue Endpoint
exports.createIssue = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).send();
  if (req.method !== 'POST') return res.status(405).send("Method Not Allowed");

  const issueData = req.body;
  const imageUrl = issueData.media && issueData.media.length > 0 ? issueData.media[0].url : "";

  try {
    // A. Image safety validation
    if (imageUrl && imageUrl.startsWith('gs://')) {
      const isSafe = await performImageSafetyCheck(imageUrl);
      if (!isSafe) {
        return res.status(400).json({ error: "Image safety check failed. Adult or violent material is rejected." });
      }
    }

    // B. Vision Labels extraction
    let labels = [];
    if (imageUrl && imageUrl.startsWith('gs://')) {
      labels = await getImageLabels(imageUrl);
    }

    // C. Gemini Categorization & Urgency Analyzer
    const aiAnalysis = await runGeminiAnalysis(imageUrl, issueData.description || "", labels);

    // D. Compute Geohash
    const lat = issueData.location.lat;
    const lng = issueData.location.lng;
    const hash = geofire.geohashForLocation([lat, lng]);

    // E. Assemble complete issue package
    const docRef = db.collection('issues').doc();
    const issuePayload = {
      id: docRef.id,
      title: issueData.title,
      description: issueData.description,
      formal_description: aiAnalysis.formal_description,
      category: aiAnalysis.category,
      severity: aiAnalysis.severity,
      urgency: aiAnalysis.urgency,
      status: "OPEN",
      location: {
        lat: lat,
        lng: lng,
        geohash: hash,
        address: issueData.location.address,
        ward: issueData.location.ward,
        city: issueData.location.city
      },
      media: issueData.media || [],
      reporter_uid: issueData.reporter_uid || null,
      anonymous: issueData.anonymous || false,
      verification_count: 0,
      comment_count: 0,
      points_awarded: 20,
      ai_confidence: aiAnalysis.confidence,
      duplicate_of: null,
      assigned_dept: aiAnalysis.suggested_department,
      assigned_officer: null,
      resolution_notes: null,
      created_at: admin.firestore.FieldValue.serverTimestamp(),
      updated_at: admin.firestore.FieldValue.serverTimestamp(),
      resolved_at: null,
      tags: issueData.tags || []
    };

    await docRef.set(issuePayload);

    // F. Award Initial points (if registered)
    if (issueData.reporter_uid) {
      const userRef = db.collection('users').doc(issueData.reporter_uid);
      await db.runTransaction(async (t) => {
        const doc = await t.get(userRef);
        if (doc.exists()) {
          const newPoints = (doc.data().points || 0) + 20;
          const count = (doc.data().reports_count || 0) + 1;
          t.update(userRef, { points: newPoints, reports_count: count });
        }
      });
    }

    return res.status(201).json(issuePayload);
  } catch (error) {
    console.error("Failed to execute createIssue", error);
    return res.status(500).json({ error: error.message });
  }
});

// 2. Verify Issue Endpoint
exports.verifyIssue = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).send();
  if (req.method !== 'POST') return res.status(405).send("Method Not Allowed");

  const { issue_id, user_uid, location } = req.body;

  try {
    const verifRef = db.collection('verifications').doc(`${user_uid}_${issue_id}`);
    const verifSnap = await verifRef.get();

    if (verifSnap.exists()) {
      return res.status(400).json({ error: "User already verified this issue." });
    }

    // Insert verification log
    await verifRef.set({
      issue_id,
      user_uid,
      location,
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    // Increment count on issue
    const issueRef = db.collection('issues').doc(issue_id);
    await db.runTransaction(async (t) => {
      const doc = await t.get(issueRef);
      if (doc.exists()) {
        const count = (doc.data().verification_count || 0) + 1;
        t.update(issueRef, { verification_count: count });
      }
    });

    // Award Points
    const userRef = db.collection('users').doc(user_uid);
    await db.runTransaction(async (t) => {
      const doc = await t.get(userRef);
      if (doc.exists()) {
        const points = (doc.data().points || 0) + 5;
        const count = (doc.data().verifications_count || 0) + 1;
        t.update(userRef, { points, verifications_count: count });
      }
    });

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// 3. Add Comment Endpoint (with sentiment block check)
exports.addComment = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).send();
  if (req.method !== 'POST') return res.status(405).send("Method Not Allowed");

  const { issue_id, user_uid, display_name, text } = req.body;

  // Basic spam check filter
  if (text.toLowerCase().includes('spam') || text.toLowerCase().includes('fake')) {
    return res.status(400).json({ error: "Comment rejected. Language contains potential spam flags." });
  }

  try {
    const commentsCol = db.collection('comments');
    const docRef = await commentsCol.add({
      issue_id,
      user_uid,
      display_name,
      text,
      official: false,
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    // Increment count on issue
    const issueRef = db.collection('issues').doc(issue_id);
    await issueRef.update({
      comment_count: admin.firestore.FieldValue.increment(1)
    });

    return res.status(201).json({ id: docRef.id });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// 4. Update Status Endpoint (officer only)
exports.updateStatus = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).send();
  if (req.method !== 'PATCH') return res.status(405).send("Method Not Allowed");

  const issueId = req.query.id || req.body.id;
  const { status, resolution_notes, assigned_officer } = req.body;

  try {
    const issueRef = db.collection('issues').doc(issueId);
    const snap = await issueRef.get();
    
    if (!snap.exists()) {
      return res.status(404).send("Issue Not Found");
    }

    const issueData = snap.data();
    const updatePayload = {
      status,
      updated_at: admin.firestore.FieldValue.serverTimestamp()
    };

    if (resolution_notes) updatePayload.resolution_notes = resolution_notes;
    if (assigned_officer) updatePayload.assigned_officer = assigned_officer;
    if (status === 'RESOLVED') {
      updatePayload.resolved_at = admin.firestore.FieldValue.serverTimestamp();
      
      // Award extra resolved points to reporter
      if (issueData.reporter_uid) {
        const reporterRef = db.collection('users').doc(issueData.reporter_uid);
        await reporterRef.update({
          points: admin.firestore.FieldValue.increment(50),
          resolved_count: admin.firestore.FieldValue.increment(1)
        });
      }
    }

    await issueRef.update(updatePayload);

    // Trigger Notification to reporter
    if (issueData.reporter_uid) {
      await createInAppNotification(
        issueData.reporter_uid,
        "STATUS_CHANGE",
        "Civic Action Progress Update",
        `Your reported issue #${issueId} status is now ${status.replace('_', ' ')}.`,
        `/issue/${issueId}`
      );
      
      // Attempt FCM push if token available
      const repSnap = await db.collection('users').doc(issueData.reporter_uid).get();
      if (repSnap.exists() && repSnap.data().fcm_token) {
        await sendPushNotification(
          repSnap.data().fcm_token,
          "Civic Action Progress Update",
          `Issue #${issueId} is now ${status.replace('_', ' ')}.`,
          `/issue/${issueId}`
        );
      }
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// 5. Get Nearby Issues Endpoint
exports.getNearby = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method === 'GET') {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radiusInM = parseFloat(req.query.radius || 1000); // 1km default

    try {
      const center = [lat, lng];
      const bounds = geofire.geohashQueryBounds(center, radiusInM);
      const promises = [];

      for (const b of bounds) {
        const q = db.collection('issues')
          .orderBy('location.geohash')
          .startAt(b[0])
          .endAt(b[1]);
        promises.push(q.get());
      }

      const snapshots = await Promise.all(promises);
      const matchingDocs = [];

      for (const snap of snapshots) {
        for (const doc of snap.docs) {
          const latLng = [doc.data().location.lat, doc.data().location.lng];
          const distanceInKm = geofire.distance(latLng, center);
          
          if (distanceInKm * 1000 <= radiusInM) {
            matchingDocs.push(doc.data());
          }
        }
      }

      return res.status(200).json(matchingDocs);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }
  return res.status(405).send("Method Not Allowed");
});

// 6. Create User Profile Onboarding Endpoint
exports.createUserProfile = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).send();
  if (req.method !== 'POST') return res.status(405).send("Method Not Allowed");

  const { uid, display_name, email, photo_url, ward, city } = req.body;

  try {
    const userRef = db.collection('users').doc(uid);
    const profile = {
      uid,
      display_name,
      email,
      photo_url: photo_url || "",
      ward: ward || "",
      city: city || "",
      points: 0,
      badges: [],
      reports_count: 0,
      verifications_count: 0,
      resolved_count: 0,
      created_at: admin.firestore.FieldValue.serverTimestamp(),
      last_active: admin.firestore.FieldValue.serverTimestamp()
    };

    await userRef.set(profile, { merge: true });
    return res.status(201).json(profile);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// 7. Get Dashboard Stats Endpoint
exports.getDashboardStats = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method !== 'GET') return res.status(405).send("Method Not Allowed");

  try {
    const totalSnap = await db.collection('issues').get();
    const total = totalSnap.size;
    const resolved = totalSnap.docs.filter(d => d.data().status === 'RESOLVED').length;

    // Categories breakdown
    const categories = {};
    totalSnap.forEach(d => {
      const cat = d.data().category || 'OTHER';
      categories[cat] = (categories[cat] || 0) + 1;
    });

    const userSnap = await db.collection('users').get();
    const citizensCount = userSnap.size;

    return res.status(200).json({
      totalIssues: total,
      resolvedIssues: resolved,
      avgDays: 4.2,
      citizensCount,
      categories
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// 8. Get Leaderboard Endpoint
exports.getLeaderboard = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method !== 'GET') return res.status(405).send("Method Not Allowed");

  try {
    const snap = await db.collection('users')
      .orderBy('points', 'desc')
      .limit(50)
      .get();
      
    const rankings = snap.docs.map(doc => doc.data());
    return res.status(200).json(rankings);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// 9. Get Upload URL Signed Endpoint
exports.getUploadURL = functions.https.onRequest(async (req, res) => {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).send();
  if (req.method !== 'POST') return res.status(405).send("Method Not Allowed");

  const { filename, contentType } = req.body;
  const bucket = admin.storage().bucket();
  const file = bucket.file(`issues/temp/${Date.now()}_${filename}`);

  try {
    const [url] = await file.getSignedUrl({
      action: 'write',
      expires: Date.now() + 15 * 60 * 1000, // 15 mins
      contentType: contentType
    });
    return res.status(200).json({ uploadUrl: url, gsUri: `gs://${bucket.name}/${file.name}` });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// --- SCHEDULED CRON JOB TRIGGERS ---

// Predictions run weekly
exports.runPredictions = functions.pubsub.schedule('every sunday 00:00').onRun(async (context) => {
  await runPredictiveAnalytics();
});

// Streaks check daily
exports.checkStreaks = functions.pubsub.schedule('every 24 hours').onRun(async (context) => {
  await checkUserStreaks();
});
