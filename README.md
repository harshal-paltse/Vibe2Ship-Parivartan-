# ⚡ Parivartan — Hyperlocal Civic Action

> Empowering communities to report local hazards, verify civic issues, and track municipal resolutions in real-time.

Parivartan is a next-generation hyperlocal civic action platform designed to bridge the gap between citizens and municipal authorities. By utilizing modern web mapping, gamification, and generative AI, Parivartan makes civic report submissions intuitive, verified, and actionable.

---

## 🌟 Key Features

- 🗺️ **Interactive Dark-Mode Civic Map**: Uses dynamic Leaflet Maps and CartoDB Dark Matter layers to visualize geotagged community issues (Potholes, Water Leaks, Broken Streetlights, Solid Waste) with status-colored indicators.
- 📸 **AI-Powered Reporting Wizard**: A structured five-step wizard that:
  - Supports image and video uploads.
  - Performs moderation checks using the **Google Cloud Vision API** (SafeSearch detection).
  - Categorizes hazards, evaluates severity (1–10), and assigns urgency levels using **Gemini 1.5 Flash**.
  - Generates formal, municipal-grade complaints from simple user descriptions.
- 📊 **Impact Analytics & Predictive Forecasts**: Real-time charts showing civic statistics alongside predictive AI forecasts for structural degradation risks in specific municipal wards.
- 🏆 **Gamified Leaderboard**: Citizen contribution points, verification badges (e.g., *First Report*, *Serial Reporter*, *Night Watch*), and rankings to drive positive community engagement.
- 🛡️ **Municipal Officer Portal**: A secure dashboard for administrative engineers to manage assigned issues, update work status (Open, In Progress, Resolved), and log official resolution notes.
- 📱 **Progressive Web App (PWA)**: Fully responsive design with service workers for offline caching and push notifications.

---

## 🛠️ Architecture & Tech Stack

### Frontend / Client
- **Core**: Vanilla HTML5, CSS3, Modern ES Modules (SPA Router)
- **Mapping**: [Leaflet.js](https://leafletjs.com/) (Dark Matte Carto Tiles)
- **Charts**: [Chart.js](https://www.chartjs.org/)
- **Icons**: [Lucide Icons](https://lucide.dev/)
- **Bundler**: [Vite](https://vite.dev/)

### Backend / Serverless
- **Runtime Environment**: Firebase Cloud Functions (Node.js 20)
- **Database & Auth**: Firebase Auth & Google Cloud Firestore (Real-time DB)
- **AI / Computer Vision**:
  - **Google Cloud Vision API** (Image safety & label annotation)
  - **Gemini 1.5 Flash** (Issue analysis & official report generator)

---

## 🚀 Setup & Local Development

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v20 or higher recommended)
- [Firebase CLI](https://firebase.google.com/docs/cli)

### 2. Installation
Clone the repository and install dependencies in both the root folder and functions directory:

```bash
# Install frontend dependencies
npm install

# Install functions dependencies
cd functions
npm install
cd ..
```

### 3. Environment Variables
Create a `.env` file in the project root:
```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket_url
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

### 4. Running Locally
Run the Vite development server:
```bash
npm run dev
```

---

## ☁️ Deployment Guide

To deploy the system to **Firebase Hosting & Cloud Functions**:

```bash
# 1. Login to Firebase CLI
npx firebase login

# 2. Add your Firebase project
npx firebase use --add

# 3. Build the frontend assets
npm run build

# 4. Set the Gemini API Key secret for backend functions
npx firebase secrets:set GEMINI_API_KEY="your_gemini_api_key"

# 5. Deploy everything live!
npx firebase deploy
```
*(If you are on the free Spark plan and wish to skip functions and storage deployment, use `npx firebase deploy --only hosting,firestore` instead.)*

---

## 📁 Directory Structure

```text
├── .firebaserc             # Firebase project configuration
├── firebase.json           # Firebase build/hosting settings
├── firestore.rules         # Security rules for Firestore
├── storage.rules           # Security rules for Cloud Storage
├── index.html              # Entrypoint HTML
├── functions/              # Cloud Functions directory (Node.js 20)
│   ├── ai.js               # Gemini & Vision integration
│   ├── notifications.js    # FCM notification handlers
│   ├── scheduler.js        # Scheduled analytics chron jobs
│   └── index.js            # Main backend entry point
├── src/                    # Frontend source files
│   ├── main.js             # Client bootstrapper & router
│   ├── components/         # Reusable UI elements (MapView.js, etc.)
│   ├── lib/                # Database/Firebase connectors (db.js, firebase.js)
│   ├── pages/              # Application pages (Report, Map, Dashboard, etc.)
│   └── styles/             # Application styles (globals.css, tokens.css)
└── LICENSE                 # MIT License
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE) - see the [LICENSE](LICENSE) file for details.
