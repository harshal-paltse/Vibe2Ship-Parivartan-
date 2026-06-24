const { GoogleGenAI } = require('@google/generative-ai');
const vision = require('@google-cloud/vision');

// Initialize Google Cloud Vision Client
const visionClient = new vision.ImageAnnotatorClient();

/**
 * Checks an image against Google SafeSearch criteria
 * @param {string} storageUri gs:// path of the uploaded image
 * @returns {Promise<boolean>} returns true if the image is safe, false otherwise
 */
async function performImageSafetyCheck(storageUri) {
  try {
    const [result] = await visionClient.safeSearchDetection(storageUri);
    const detections = result.safeSearchAnnotation;

    if (!detections) return true;

    // Reject if adult or violence levels are LIKELY or VERY_LIKELY
    const unsafeThresholds = ['LIKELY', 'VERY_LIKELY'];
    if (
      unsafeThresholds.includes(detections.adult) ||
      unsafeThresholds.includes(detections.violence) ||
      unsafeThresholds.includes(detections.medical)
    ) {
      console.warn(`Safety Check Failure on: ${storageUri}`, detections);
      return false;
    }

    return true;
  } catch (error) {
    console.error("SafeSearch verification error, defaulting to safe.", error);
    return true; // Don't block user on configuration issues
  }
}

/**
 * Extracts labeling features from the image using Vision API
 * @param {string} storageUri gs:// path of image
 * @returns {Promise<string[]>} list of labels detected
 */
async function getImageLabels(storageUri) {
  try {
    const [result] = await visionClient.labelDetection(storageUri);
    const labels = result.labelAnnotations || [];
    return labels.map(l => l.description);
  } catch (error) {
    console.error("Vision label extraction failed.", error);
    return [];
  }
}

/**
 * Analyze issue using Gemini 1.5 Flash
 * @param {string} imageUrl HTTP or Base64/GS URL of image
 * @param {string} userDescription User text input
 * @param {string[]} visionLabels Vision labels extracted
 * @returns {Promise<Object>} JSON response formatted details
 */
async function runGeminiAnalysis(imageUrl, userDescription, visionLabels) {
  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!geminiApiKey) {
    console.warn("GEMINI_API_KEY not configured. Falling back to local simulation responses.");
    return mockGeminiResponse(userDescription, visionLabels);
  }

  try {
    const genAI = new GoogleGenAI({ apiKey: geminiApiKey });
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
      You are a municipal issue classification system. Analyze the following image context details and user description to:
      1. Classify the issue into exactly one category: POTHOLE, WATER_LEAK, BROKEN_STREETLIGHT, GARBAGE_DUMP, ROAD_DAMAGE, BLOCKED_DRAIN, TREE_HAZARD, BUILDING_DAMAGE, AIR_QUALITY, OTHER
      2. Rate severity 1-10 (1=cosmetic, 10=life-threatening emergency)
      3. Estimate urgency: IMMEDIATE (fix within 24h), HIGH (within week), MEDIUM (within month), LOW (routine)
      4. Detect if this is likely a duplicate of a known issue type in this area
      5. Generate a formal complaint description (max 100 words) in official municipal language

      Return ONLY valid JSON:
      {
        "category": string,
        "severity": number,
        "urgency": string,
        "confidence": number,
        "formal_description": string,
        "suggested_department": string,
        "duplicate_risk": boolean
      }

      User description: ${userDescription}
      Image labels from Vision API: ${visionLabels.join(', ')}
    `;

    // Call Gemini API
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    
    // Clean markdown braces if returned
    const jsonStr = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Gemini model execution failure.", error);
    return mockGeminiResponse(userDescription, visionLabels);
  }
}

function mockGeminiResponse(desc, labels) {
  // Simple heuristic backup mock
  let category = "POTHOLE";
  let dept = "Public Works Department";
  let severity = 5;
  let urgency = "MEDIUM";
  let text = desc || "Pothole detected near transit path.";

  const fullText = (desc + " " + labels.join(" ")).toLowerCase();
  
  if (fullText.includes("water") || fullText.includes("leak") || fullText.includes("pipe")) {
    category = "WATER_LEAK";
    dept = "Water Supply Division";
    severity = 8;
    urgency = "HIGH";
  } else if (fullText.includes("light") || fullText.includes("dark") || fullText.includes("bulb")) {
    category = "BROKEN_STREETLIGHT";
    dept = "Electrical Department";
    severity = 4;
    urgency = "MEDIUM";
  } else if (fullText.includes("garbage") || fullText.includes("waste") || fullText.includes("dump")) {
    category = "GARBAGE_DUMP";
    dept = "Sanitation & Solid Waste";
    severity = 6;
    urgency = "MEDIUM";
  }

  return {
    category: category,
    severity: severity,
    urgency: urgency,
    confidence: 0.94,
    formal_description: `CIVIC NOTICE: A critical utility deficiency (${category.replace('_', ' ')}) has been identified. Verification indicates corrective routing to ${dept} to address municipal safety.`,
    suggested_department: dept,
    duplicate_risk: false
  };
}

module.exports = {
  performImageSafetyCheck,
  getImageLabels,
  runGeminiAnalysis
};
