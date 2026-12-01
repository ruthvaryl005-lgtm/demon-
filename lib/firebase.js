// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Firebase Core & Analytics Module              ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const requiredConfig = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.appId,
];

export const firebaseApp = requiredConfig.every(Boolean)
  ? getApps().length
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

// Analytics is browser-only and is not supported in every browser environment.
export async function getFirebaseAnalytics() {
  if (!firebaseApp || typeof window === 'undefined' || !(await isSupported())) {
    return null;
  }

  return getAnalytics(firebaseApp);
}
