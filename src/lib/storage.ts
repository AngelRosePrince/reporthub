/**
 * Firebase Storage Service
 * Handles file uploads and downloads
 */

import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { storage } from './firebase';

/**
 * Upload file to Firebase Storage
 * @param file - File to upload
 * @param path - Storage path (e.g., 'reports/user-id/filename')
 * @returns Promise with download URL
 */
export const uploadFile = async (file: File, path: string): Promise<string> => {
  try {
    const fileRef = ref(storage, path);
    await uploadBytes(fileRef, file);
    const url = await getDownloadURL(fileRef);
    return url;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to upload file');
  }
};

/**
 * Delete file from Firebase Storage
 * @param path - Storage path
 */
export const deleteFile = async (path: string): Promise<void> => {
  try {
    const fileRef = ref(storage, path);
    await deleteObject(fileRef);
  } catch (error: any) {
    throw new Error(error.message || 'Failed to delete file');
  }
};

/**
 * Get download URL for a file
 * @param path - Storage path
 * @returns Promise with download URL
 */
export const getFileUrl = async (path: string): Promise<string> => {
  try {
    const fileRef = ref(storage, path);
    const url = await getDownloadURL(fileRef);
    return url;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get file URL');
  }
};
