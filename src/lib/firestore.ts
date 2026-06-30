/**
 * Firestore Database Service
 * Handles all CRUD operations for users and reports
 */

import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  Timestamp,
  orderBy,
  writeBatch,
  QueryConstraint,
  QueryCompositeFilterConstraint,
  QueryFilterConstraint,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  User,
  Report,
  ReportFilter,
  AdminStats,
  MarketerStats,
  ReportStatus,
} from '@/types';

/**
 * Create or update user document in Firestore
 * @param user - User object
 */
export const createOrUpdateUser = async (user: User) => {
  try {
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, {
      ...user,
      createdAt: user.createdAt instanceof Timestamp ? user.createdAt : Timestamp.fromDate(user.createdAt),
      updatedAt: Timestamp.fromDate(new Date()),
      lastModified: Timestamp.fromDate(new Date()),
    }, { merge: true });
  } catch (error: any) {
    throw new Error(error.message || 'Failed to create/update user');
  }
};

/**
 * Get user by UID
 * @param uid - User UID
 * @returns User object or null
 */
export const getUserByUid = async (uid: string): Promise<User | null> => {
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const data = userSnap.data();
      return {
        uid: userSnap.id,
        name: data.name,
        email: data.email,
        role: data.role,
        status: data.status,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        lastPasswordChanged: data.lastPasswordChanged?.toDate(),
        lastModified: data.lastModified?.toDate(),
      };
    }

    return null;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get user');
  }
};

/**
 * Get all marketers
 * @returns Array of marketer users
 */
export const getAllMarketers = async (): Promise<User[]> => {
  try {
    const q = query(
      collection(db, 'users'),
      where('role', '==', 'marketer'),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const marketers: User[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      marketers.push({
        uid: doc.id,
        name: data.name,
        email: data.email,
        role: data.role,
        status: data.status,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        lastPasswordChanged: data.lastPasswordChanged?.toDate(),
        lastModified: data.lastModified?.toDate(),
      });
    });

    return marketers;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get marketers');
  }
};

/**
 * Get all admin users
 * @returns Array of admin users
 */
export const getAllAdmins = async (): Promise<User[]> => {
  try {
    const q = query(
      collection(db, 'users'),
      where('role', '==', 'admin'),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const admins: User[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      admins.push({
        uid: doc.id,
        name: data.name,
        email: data.email,
        role: data.role,
        status: data.status,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        lastPasswordChanged: data.lastPasswordChanged?.toDate(),
        lastModified: data.lastModified?.toDate(),
      });
    });

    return admins;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get admins');
  }
};

/**
 * Update user status
 * @param uid - User UID
 * @param status - New status
 */
export const updateUserStatus = async (uid: string, status: 'active' | 'inactive') => {
  try {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      status,
      updatedAt: Timestamp.fromDate(new Date()),
    });
  } catch (error: any) {
    throw new Error(error.message || 'Failed to update user status');
  }
};



export const updateReportStatus = async (
  reportId: string,
  status: ReportStatus,
  reviewComment?: string
) => {
  try {
    const reportRef = doc(db, 'reports', reportId);
    const updateData: any = {
      status,
      updatedAt: Timestamp.fromDate(new Date()),
    };
    if (reviewComment !== undefined) {
      updateData.reviewComment = reviewComment;
    }
    await updateDoc(reportRef, updateData);
  } catch (error: any) {
    throw new Error(error.message || 'Failed to update report status');
  }
};

/**
 * Create a new report
 * Assigns a sequential serialId (R01, R02, R03...) for display purposes.
 * @param report - Report object
 */
export const createReport = async (report: Report) => {
  try {
    // Count existing reports to determine the next serial number
    const countSnap = await getDocs(query(collection(db, 'reports')));
    const nextNum = countSnap.size + 1;
    const serialId = `R${String(nextNum).padStart(2, '0')}`;

    const reportRef = collection(db, 'reports');
    const docRef = await addDoc(reportRef, {
      ...report,
      serialId,
      reportDate: Timestamp.fromDate(
        report.reportDate instanceof Timestamp
          ? report.reportDate.toDate()
          : report.reportDate
      ),
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date()),
    });

    return docRef.id;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to create report');
  }
};

/**
 * Update existing report
 * @param reportId - Report ID
 * @param updates - Partial report updates
 */
export const updateReport = async (reportId: string, updates: Partial<Report>) => {
  try {
    const reportRef = doc(db, 'reports', reportId);
    const updateData: any = {
      ...updates,
      updatedAt: Timestamp.fromDate(new Date()),
    };

    if (updates.reportDate) {
      updateData.reportDate = Timestamp.fromDate(
        updates.reportDate instanceof Timestamp
          ? updates.reportDate.toDate()
          : updates.reportDate
      );
    }

    await updateDoc(reportRef, updateData);
  } catch (error: any) {
    throw new Error(error.message || 'Failed to update report');
  }
};

/**
 * Get report by ID
 * @param reportId - Report ID
 * @returns Report object or null
 */
export const getReportById = async (reportId: string): Promise<Report | null> => {
  try {
    const reportRef = doc(db, 'reports', reportId);
    const reportSnap = await getDoc(reportRef);

    if (reportSnap.exists()) {
      const data = reportSnap.data();
      return {
        id: reportSnap.id,
        serialId: data.serialId,
        marketerId: data.marketerId,
        marketerName: data.marketerName,
        activity: data.activity,
        activityData: data.activityData || {},
        reportDate: data.reportDate?.toDate() || new Date(),
        status: data.status || 'submitted',
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      };
    }

    return null;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get report');
  }
};

/**
 * Get all reports for a marketer
 * @param marketerId - Marketer UID
 * @returns Array of reports
 */
export const getMarketerReports = async (marketerId: string): Promise<Report[]> => {
  try {
    const q = query(
      collection(db, 'reports'),
      where('marketerId', '==', marketerId),
      orderBy('reportDate', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const reports: Report[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      reports.push({
        id: doc.id,
        serialId: data.serialId,
        marketerId: data.marketerId,
        marketerName: data.marketerName,
        activity: data.activity,
        activityData: data.activityData || {},
        reportDate: data.reportDate?.toDate() || new Date(),
        status: data.status || 'submitted',
        reviewComment: data.reviewComment || undefined,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      });
    });

    return reports;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get marketer reports');
  }
};

/**
 * Get all reports with optional filtering
 * @param filter - Report filter options
 * @returns Array of reports
 */
export const getAllReports = async (filter?: ReportFilter): Promise<Report[]> => {
  try {
    const constraints: QueryConstraint[] = [];

    if (filter?.marketerId) {
      constraints.push(where('marketerId', '==', filter.marketerId));
    }

    if (filter?.status) {
      constraints.push(where('status', '==', filter.status));
    }

    if (filter?.startDate && filter?.endDate) {
      constraints.push(
        where('reportDate', '>=', Timestamp.fromDate(filter.startDate))
      );
      constraints.push(
        where('reportDate', '<=', Timestamp.fromDate(filter.endDate))
      );
    }

    const q = query(
      collection(db, 'reports'),
      ...constraints,
      orderBy('reportDate', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const reports: Report[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      reports.push({
        id: doc.id,
        serialId: data.serialId,
        marketerId: data.marketerId,
        marketerName: data.marketerName,
        activity: data.activity,
        activityData: data.activityData || {},
        reportDate: data.reportDate?.toDate() || new Date(),
        status: data.status || 'submitted',
        reviewComment: data.reviewComment || undefined,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      });
    });

    return reports;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get reports');
  }
};

/**
 * Delete a report
 * @param reportId - Report ID
 */
export const deleteReport = async (reportId: string) => {
  try {
    const reportRef = doc(db, 'reports', reportId);
    await deleteDoc(reportRef);
  } catch (error: any) {
    throw new Error(error.message || 'Failed to delete report');
  }
};

/**
 * Get admin dashboard statistics
 * @returns Admin statistics
 */
export const getAdminStats = async (): Promise<AdminStats> => {
  try {
    // Get total marketers
    const marketersQuery = query(
      collection(db, 'users'),
      where('role', '==', 'marketer')
    );
    const marketersSnap = await getDocs(marketersQuery);
    const totalMarketers = marketersSnap.size;

    // Get active marketers
    const activeMarketersQuery = query(
      collection(db, 'users'),
      where('role', '==', 'marketer'),
      where('status', '==', 'active')
    );
    const activeMarketersSnap = await getDocs(activeMarketersQuery);

    // Get total reports
    const reportsQuery = query(collection(db, 'reports'));
    const reportsSnap = await getDocs(reportsQuery);
    const totalReports = reportsSnap.size;

    // Get reports submitted today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayReportsQuery = query(
      collection(db, 'reports'),
      where('reportDate', '>=', Timestamp.fromDate(today)),
      where('reportDate', '<', Timestamp.fromDate(tomorrow))
    );
    const todayReportsSnap = await getDocs(todayReportsQuery);

    // Get reports submitted this month
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);

    const monthReportsQuery = query(
      collection(db, 'reports'),
      where('reportDate', '>=', Timestamp.fromDate(monthStart)),
      where('reportDate', '<', Timestamp.fromDate(monthEnd))
    );
    const monthReportsSnap = await getDocs(monthReportsQuery);

    return {
      totalMarketers,
      totalReports,
      reportsSubmittedToday: todayReportsSnap.size,
      reportsSubmittedThisMonth: monthReportsSnap.size,
      activeMarketers: activeMarketersSnap.size,
      inactiveMarketers: totalMarketers - activeMarketersSnap.size,
    };
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get admin statistics');
  }
};

/**
 * Get marketer dashboard statistics
 * @param marketerId - Marketer UID
 * @returns Marketer statistics
 */
export const getMarketerStats = async (marketerId: string): Promise<MarketerStats> => {
  try {
    // Get total reports
    const reportsQuery = query(
      collection(db, 'reports'),
      where('marketerId', '==', marketerId)
    );
    const reportsSnap = await getDocs(reportsQuery);
    const totalReports = reportsSnap.size;

    // Get reports this month
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);

    const monthReportsQuery = query(
      collection(db, 'reports'),
      where('marketerId', '==', marketerId),
      where('reportDate', '>=', Timestamp.fromDate(monthStart)),
      where('reportDate', '<', Timestamp.fromDate(monthEnd))
    );
    const monthReportsSnap = await getDocs(monthReportsQuery);

    // Get reports this week
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weekReportsQuery = query(
      collection(db, 'reports'),
      where('marketerId', '==', marketerId),
      where('reportDate', '>=', Timestamp.fromDate(weekStart))
    );
    const weekReportsSnap = await getDocs(weekReportsQuery);

    // Get reports today
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayReportsQuery = query(
      collection(db, 'reports'),
      where('marketerId', '==', marketerId),
      where('reportDate', '>=', Timestamp.fromDate(today)),
      where('reportDate', '<', Timestamp.fromDate(tomorrow))
    );
    const todayReportsSnap = await getDocs(todayReportsQuery);

    return {
      totalReports,
      reportsThisMonth: monthReportsSnap.size,
      reportsThisWeek: weekReportsSnap.size,
      reportsToday: todayReportsSnap.size,
    };
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get marketer statistics');
  }
};

/**
 * Create a new Institution Profile
 */
export const createInstitutionProfile = async (profile: Omit<import('@/types').InstitutionProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
  try {
    const profileRef = collection(db, 'institutionProfiles');
    const docRef = await addDoc(profileRef, {
      ...profile,
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date()),
    });
    return docRef.id;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to create institution profile');
  }
};

/**
 * Get all Institution Profiles
 */
export const getInstitutionProfiles = async (): Promise<import('@/types').InstitutionProfile[]> => {
  try {
    const q = query(collection(db, 'institutionProfiles'), orderBy('name', 'asc'));
    const querySnapshot = await getDocs(q);
    const profiles: import('@/types').InstitutionProfile[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      profiles.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      } as import('@/types').InstitutionProfile);
    });
    
    return profiles;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get institution profiles');
  }
};

/**
 * Create a new Hospital Profile
 */
export const createHospitalProfile = async (profile: Omit<import('@/types').HospitalProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
  try {
    const profileRef = collection(db, 'hospitalProfiles');
    const docRef = await addDoc(profileRef, {
      ...profile,
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date()),
    });
    return docRef.id;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to create hospital profile');
  }
};

/**
 * Get all Hospital Profiles
 */
export const getHospitalProfiles = async (): Promise<import('@/types').HospitalProfile[]> => {
  try {
    const q = query(collection(db, 'hospitalProfiles'), orderBy('name', 'asc'));
    const querySnapshot = await getDocs(q);
    const profiles: import('@/types').HospitalProfile[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      profiles.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      } as import('@/types').HospitalProfile);
    });
    
    return profiles;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get hospital profiles');
  }
};

/**
 * Update an existing Institution Profile
 */
export const updateInstitutionProfile = async (
  id: string,
  data: Partial<Omit<import('@/types').InstitutionProfile, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> => {
  try {
    const ref = doc(db, 'institutionProfiles', id);
    await updateDoc(ref, {
      ...data,
      updatedAt: Timestamp.fromDate(new Date()),
    });
  } catch (error: any) {
    throw new Error(error.message || 'Failed to update institution profile');
  }
};

/**
 * Update an existing Hospital Profile
 */
export const updateHospitalProfile = async (
  id: string,
  data: Partial<Omit<import('@/types').HospitalProfile, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> => {
  try {
    const ref = doc(db, 'hospitalProfiles', id);
    await updateDoc(ref, {
      ...data,
      updatedAt: Timestamp.fromDate(new Date()),
    });
  } catch (error: any) {
    throw new Error(error.message || 'Failed to update hospital profile');
  }
};

/**
 * Get all reports linked to a specific profile (by profileId stored in activityData)
 */
export const getReportsByProfileId = async (profileId: string): Promise<Report[]> => {
  try {
    // Reports store the profileId in activityData.profileId
    // We fetch all reports and filter client-side since Firestore can't query nested map fields easily
    const q = query(collection(db, 'reports'), orderBy('reportDate', 'desc'));
    const querySnapshot = await getDocs(q);
    const reports: Report[] = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.activityData?.profileId === profileId) {
        reports.push({
          id: docSnap.id,
          serialId: data.serialId,
          marketerId: data.marketerId,
          marketerName: data.marketerName,
          activity: data.activity,
          activityData: data.activityData || {},
          reportDate: data.reportDate?.toDate() || new Date(),
          status: data.status || 'submitted',
          reviewComment: data.reviewComment || undefined,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        });
      }
    });

    return reports;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get reports for profile');
  }
};

/**
 * Get single Institution Profile by ID
 */
export const getInstitutionProfileById = async (id: string): Promise<import('@/types').InstitutionProfile | null> => {
  try {
    const snap = await getDoc(doc(db, 'institutionProfiles', id));
    if (snap.exists()) {
      const data = snap.data();
      return {
        id: snap.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      } as import('@/types').InstitutionProfile;
    }
    return null;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get institution profile');
  }
};

/**
 * Get single Hospital Profile by ID
 */
export const getHospitalProfileById = async (id: string): Promise<import('@/types').HospitalProfile | null> => {
  try {
    const snap = await getDoc(doc(db, 'hospitalProfiles', id));
    if (snap.exists()) {
      const data = snap.data();
      return {
        id: snap.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      } as import('@/types').HospitalProfile;
    }
    return null;
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get hospital profile');
  }
};
