/**
 * TypeScript types and interfaces for ReportHub application
 */

/**
 * User role type
 */
export type UserRole = 'admin' | 'marketer';

/**
 * User status type
 */
export type UserStatus = 'active' | 'inactive';

/**
 * Report status type
 */
export type ReportStatus =
  | 'draft'
  | 'submitted'
  | 'pending'
  | 'reviewed'
  | 'changes_requested'
  | 'approved';



/**
 * User document interface
 * Stored in Firestore collection: users
 */
export interface User {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
  lastPasswordChanged?: Date;
  lastModified?: Date;
}

/**
 * Report document interface
 * Stored in Firestore collection: reports
 */
export interface Report {
  id: string;
  serialId?: string;
  marketerId: string;
  marketerName: string;
  activity: string;
  activityData: Record<string, string>;
  reportDate: Date;
  reviewStatus?: ReportStatus;
  reviewComment?: string;
  status: ReportStatus;
  createdAt: Date;
  updatedAt: Date;
  title?: string;
  clientName?: string;
  projectName?: string;
  workDescription?: string;
  tasksCompleted?: string;
  issues?: string;
  nextPlan?: string;
}



/**
 * Dashboard statistics for admin
 */
export interface AdminStats {
  totalMarketers: number;
  totalReports: number;
  reportsSubmittedToday: number;
  reportsSubmittedThisMonth: number;
  activeMarketers: number;
  inactiveMarketers: number;
}

/**
 * Dashboard statistics for marketer
 */
export interface MarketerStats {
  totalReports: number;
  reportsThisMonth: number;
  reportsThisWeek: number;
  reportsToday: number;
}

/**
 * Report filter options
 */
export interface ReportFilter {
  startDate?: Date;
  endDate?: Date;
  marketerId?: string;
  status?: ReportStatus;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Authentication context type
 */
export interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  signup?: (email: string, password: string, name: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

/**
 * API response wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Institution Profile Data Structure
 */
export interface InstitutionProfile {
  id: string;
  name: string;
  location: string;
  address: string;
  district: string;
  state: string;
  headName: string;
  headContact: string;
  spocName: string;
  spocContact: string;
  spocEmail: string;
  finalYearStudents: number;
  remarks: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Hospital Profile Data Structure
 */
export interface HospitalProfile {
  id: string;
  name: string;
  location: string;
  address: string;
  district: string;
  state: string;
  beds: number;
  employees: number;
  headName: string;
  headContact: string;
  spocName: string;
  spocContact: string;
  spocEmail: string;
  remarks: string;
  createdAt: Date;
  updatedAt: Date;
}
