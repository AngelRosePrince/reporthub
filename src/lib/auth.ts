/**
 * Firebase Authentication Service
 * Handles login, logout, signup, and password management
 */

import { initializeApp, deleteApp } from 'firebase/app';
import {
  signInWithEmailAndPassword,
  signOut,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
  getAuth,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { auth, db, firebaseConfig } from './firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { User } from '@/types';

/**
 * Login with email and password
 * @param email - User email
 * @param password - User password
 * @returns Firebase user credential
 */
export const loginUser = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to login');
  }
};

/**
 * Logout current user
 */
export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error: any) {
    throw new Error(error.message || 'Failed to logout');
  }
};

/**
 * Create a new user account (Admin only - should be restricted)
 * @param email - User email
 * @param password - User password
 * @param name - User name
 * @returns Firebase user credential
 */
export const createUserAccount = async (
  email: string,
  password: string,
  name: string
) => {
  let secondaryApp;
  try {
    // Initialize a secondary App to avoid logging out the current admin session
    const appName = `SecondaryApp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    secondaryApp = initializeApp(firebaseConfig, appName);
    const secondaryAuth = getAuth(secondaryApp);

    const userCredential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email,
      password
    );
    
    // Update profile with name
    if (userCredential.user) {
      await updateProfile(userCredential.user, {
        displayName: name,
      });
    }
    
    const createdUser = userCredential.user;
    
    // Log out of the secondary app session immediately to prevent state mixing
    await signOut(secondaryAuth);
    
    return createdUser;
  } catch (error: any) {
    console.log("Firebase registration error:", error);
    throw new Error(error.message || 'Failed to register marketer');
  } finally {
    // Delete the secondary app instance to release resources
    if (secondaryApp) {
      await deleteApp(secondaryApp);
    }
  }
};

/**
 * Get current authenticated user data
 * @returns Promise with User data or null
 */
export const getCurrentUser = async (): Promise<User | null> => {
  try {
    const currentUser = auth.currentUser;
    
    if (!currentUser) {
      return null;
    }

    // Get user document from Firestore
    const userDocRef = doc(db, 'users', currentUser.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (userDocSnap.exists()) {
      const userData = userDocSnap.data();
      if (userData.status === 'inactive') {
        await signOut(auth);
        throw new Error('Your account has been deactivated. Please contact the administrator.');
      }

      return {
        uid: currentUser.uid,
        email: currentUser.email || '',
        name: userData.name || currentUser.displayName || '',
        role: userData.role || 'marketer',
        status: userData.status || 'active',
        createdAt: userData.createdAt?.toDate() || new Date(),
        updatedAt: userData.updatedAt?.toDate() || new Date(),
        lastPasswordChanged: userData.lastPasswordChanged?.toDate(),
        lastModified: userData.lastModified?.toDate(),
      };
    }

    return null;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get current user');
  }
};

/**
 * Subscribe to authentication state changes
 * @param callback - Function to call when auth state changes
 * @returns Unsubscribe function
 */
export const subscribeToAuthState = (
  callback: (user: User | null) => void,
  onError?: (error: Error) => void
) => {
  return onAuthStateChanged(
    auth,
    async (firebaseUser: FirebaseUser | null) => {
      try {
        if (firebaseUser) {
          const user = await getCurrentUser();
          callback(user);
        } else {
          callback(null);
        }
      } catch (error: any) {
        if (onError) {
          onError(new Error(error.message || 'Failed to load user'));
        }
        callback(null);
      }
    },
    (error: any) => {
      if (onError) {
        onError(new Error(error.message || 'Authentication error'));
      }
    }
  );
};

/**
 * Get current Firebase user (sync)
 * @returns Current Firebase user or null
 */
export const getCurrentFirebaseUser = () => {
  return auth.currentUser;
};

/**
 * Change the current user's password
 */
export const changeUserPassword = async (currentPassword: string, newPassword: string) => {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No user logged in');
    if (!user.email) throw new Error('User has no email');

    // 1. Re-authenticate
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);

    // 2. Update Auth password
    await updatePassword(user, newPassword);

    // 3. Update Firestore with lastPasswordChanged and lastModified
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
      lastPasswordChanged: new Date(),
      lastModified: new Date(),
    });
  } catch (error: any) {
    throw new Error(error.message || 'Failed to change password');
  }
};
