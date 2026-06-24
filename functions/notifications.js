const admin = require('firebase-admin');

/**
 * Dispatches an FCM push notification
 * @param {string} token Target FCM registration token
 * @param {string} title Alert heading title
 * @param {string} body Alert message description text
 * @param {string} url Target URL route to open on click
 */
async function sendPushNotification(token, title, body, url) {
  if (!token) return;

  const message = {
    notification: {
      title: title,
      body: body
    },
    data: {
      url: url || '/'
    },
    token: token
  };

  try {
    const response = await admin.messaging().send(message);
    console.log("FCM Notification dispatched successfully:", response);
    return response;
  } catch (error) {
    console.error("FCM dispatch failure.", error);
    throw error;
  }
}

/**
 * Create a notification record in Firestore
 * @param {string} uid User ID
 * @param {string} type Notification category
 * @param {string} title Header title
 * @param {string} body Body copy text
 * @param {string} url Target link path
 */
async function createInAppNotification(uid, type, title, body, url) {
  try {
    const db = admin.firestore();
    const notesRef = db.collection('notifications');
    await notesRef.add({
      user_uid: uid,
      type: type,
      title: title,
      body: body,
      url: url || '/',
      read: false,
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log(`Saved In-App Notification log for: ${uid}`);
  } catch (error) {
    console.error("Failed to create Firestore In-App notification log", error);
  }
}

module.exports = {
  sendPushNotification,
  createInAppNotification
};
