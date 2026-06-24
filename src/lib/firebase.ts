/**
 * Firebase configuration and initialization
 * Add your Firebase credentials in .env.local file
 */

import { initializeApp, getApps } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';

// Firebase configuration from environment variables
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
console.log("API Key:", process.env.NEXT_PUBLIC_FIREBASE_API_KEY);
/**
 * Initialize Firebase app
 * Only initialize if not already done (prevents multiple initializations)
 */
let app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

/**
 * Get Firebase Authentication instance
 */
export const auth = getAuth(app);

/**
 * Get Firestore Database instance
 */
export const db = getFirestore(app);

/**
 * Get Firebase Storage instance
 */
export const storage = getStorage(app);

// Optional: Connect to Firebase emulators for development
// Uncomment these lines if you want to use Firebase emulators locally
/*
if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
  try {
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, 'localhost', 8080);
    connectStorageEmulator(storage, 'localhost', 9199);
  } catch (error) {
    // Emulator already connected or other error
  }
}
*/

export default app;
