import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";

/**
 * Firebase is configured through Vite env vars (see .env.example).
 * Nothing is initialised until every key is present, so the UI can render
 * a friendly "not configured" state instead of crashing.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfigured = Object.values(firebaseConfig).every(
  (v): v is string => typeof v === "string" && v.length > 0
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (firebaseConfigured) {
  app = initializeApp(firebaseConfig as Record<string, string>);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  // Let people pick which Google account to use instead of silently reusing one.
  googleProvider.setCustomParameters({ prompt: "select_account" });
}

export { app, auth, googleProvider };
