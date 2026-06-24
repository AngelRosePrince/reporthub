/**
 * Utility functions
 */

import { format, parseISO } from 'date-fns';

/**
 * Format date to readable string
 * @param date - Date object or string
 * @returns Formatted date string
 */
export const formatDate = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'dd/MM/yyyy');
  } catch {
    return 'Invalid date';
  }
};

/**
 * Format string date 'YYYY-MM-DD' to 'DD/MM/YYYY'
 * @param dateStr - Date string in 'YYYY-MM-DD' or ISO format
 * @returns Formatted date string 'DD/MM/YYYY'
 */
export const formatDateString = (dateStr: string): string => {
  if (!dateStr) return '';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return formatDate(dateStr);
};

/**
 * Format date and time
 * @param date - Date object or string
 * @returns Formatted date and time string
 */
export const formatDateTime = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'dd/MM/yyyy h:mm a');
  } catch {
    return 'Invalid date';
  }
};

/**
 * Format time only
 * @param date - Date object or string
 * @returns Formatted time string
 */
export const formatTime = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'h:mm a');
  } catch {
    return 'Invalid time';
  }
};

/**
 * Check if email is valid
 * @param email - Email string
 * @returns True if email is valid
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Check if password is strong
 * @param password - Password string
 * @returns Object with isStrong and reason
 */
export const checkPasswordStrength = (password: string): { isStrong: boolean; reasons: string[] } => {
  const reasons: string[] = [];

  if (password.length < 8) {
    reasons.push('Must be at least 8 characters');
  }
  if (!/[A-Z]/.test(password)) {
    reasons.push('Must contain uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    reasons.push('Must contain lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    reasons.push('Must contain number');
  }
  if (!/[!@#$%^&*]/.test(password)) {
    reasons.push('Must contain special character (!@#$%^&*)');
  }

  return {
    isStrong: reasons.length === 0,
    reasons,
  };
};

/**
 * Get initials from name
 * @param name - Full name
 * @returns Initials
 */
export const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

/**
 * Truncate text to specified length
 * @param text - Text to truncate
 * @param length - Max length
 * @returns Truncated text
 */
export const truncateText = (text: string, length: number): string => {
  if (text.length <= length) return text;
  return text.slice(0, length) + '...';
};

/**
 * Format file size
 * @param bytes - File size in bytes
 * @returns Formatted file size
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Generate random color for avatar
 * @param name - Name for consistent color
 * @returns Hex color code
 */
export const generateAvatarColor = (name: string): string => {
  const colors = [
    '#FF6B6B',
    '#4ECDC4',
    '#45B7D1',
    '#FFA07A',
    '#98D8C8',
    '#F7DC6F',
    '#BB8FCE',
    '#85C1E2',
  ];

  const charCode = name.charCodeAt(0);
  const colorIndex = charCode % colors.length;

  return colors[colorIndex];
};

/**
 * Debounce function
 * @param func - Function to debounce
 * @param delay - Delay in ms
 * @returns Debounced function
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeoutId: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

/**
 * Get date range for filters
 * @param rangeType - Type of range (today, week, month, year)
 * @returns Object with startDate and endDate
 */
export const getDateRange = (
  rangeType: 'today' | 'week' | 'month' | 'year'
): { startDate: Date; endDate: Date } => {
  const now = new Date();
  const startDate = new Date();

  switch (rangeType) {
    case 'today':
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'week':
      startDate.setDate(now.getDate() - now.getDay());
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'month':
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'year':
      startDate.setMonth(0);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      break;
  }

  return { startDate, endDate: now };
};
