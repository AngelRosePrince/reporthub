/**
 * Report Form Component
 * Form for creating and editing reports with dynamic fields based on activity.
 * Supports an optional initialProfileType/initialProfileId to pre-filter activities
 * and pre-fill profile data when navigating from the Profiles page.
 */

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Report, InstitutionProfile, HospitalProfile } from '@/types';
import { getInstitutionProfiles, getHospitalProfiles } from '@/lib/firestore';

interface ReportFormProps {
  onSubmit: (data: {
    activity: string;
    dynamicFields: Record<string, string>;
    reportDate: string;
  }) => Promise<void>;
  initialData?: Report;
  isLoading?: boolean;
  error?: string | null;
  /** When coming from a profile card, lock activities to this profile type */
  initialProfileType?: 'hospital' | 'institution' | null;
  /** When coming from a profile card, auto-select this profile */
  initialProfileId?: string | null;
}

interface ActivityField {
  key: string;
  label: string;
  type: 'text' | 'email' | 'date' | 'number' | 'textarea' | 'institutionSelect' | 'hospitalSelect' | 'readonly';
}

interface ActivityFieldConfig {
  [key: string]: ActivityField[];
}

const commonFields: ActivityField[] = [
  { key: 'visitCost', label: 'Cost of Visit', type: 'number' },
  { key: 'marketingObservation', label: 'Marketing Observation', type: 'textarea' },
];

const pocFields: ActivityField[] = [
  { key: 'pocName', label: 'Point of Contact Name', type: 'text' },
  { key: 'pocContact', label: 'Point of Contact Number', type: 'text' },
  { key: 'pocEmail', label: 'Point of Contact Email', type: 'email' },
];

const instProfileFields: ActivityField[] = [
  { key: 'profileId', label: 'Select Institution', type: 'institutionSelect' },
  { key: 'institutionName', label: 'Institution Name', type: 'readonly' },
  { key: 'location', label: 'Location', type: 'readonly' },
  { key: 'headName', label: 'Head of Institute', type: 'readonly' },
  { key: 'headContact', label: 'Head Contact', type: 'readonly' },
  { key: 'spocName', label: 'SPOC Name', type: 'readonly' },
  { key: 'spocContact', label: 'SPOC Contact', type: 'readonly' },
  { key: 'finalYearStudents', label: 'Final Year Students', type: 'readonly' },
];

const hospProfileFields: ActivityField[] = [
  { key: 'profileId', label: 'Select Hospital', type: 'hospitalSelect' },
  { key: 'hospitalName', label: 'Hospital Name', type: 'readonly' },
  { key: 'location', label: 'Location', type: 'readonly' },
  { key: 'beds', label: 'Number of Beds', type: 'readonly' },
  { key: 'employees', label: 'Number of Employees', type: 'readonly' },
  { key: 'headName', label: 'Head of Hospital', type: 'readonly' },
  { key: 'headContact', label: 'Head Contact', type: 'readonly' },
];

// ─── Activity configurations ────────────────────────────────────────────────

const allActivityFields: ActivityFieldConfig = {
  'Follow up with Institutes': [
    ...instProfileFields,
    { key: 'followUps', label: 'No. of Follow-Ups', type: 'number' },
    { key: 'meetingMode', label: 'Mode of Meeting', type: 'text' },
    ...pocFields,
    { key: 'feedback', label: 'Feedback from Client', type: 'textarea' },
    ...commonFields,
  ],
  'Campaigns conducted': [
    { key: 'campaignsCount', label: 'No. of Campaigns Conducted', type: 'number' },
    { key: 'institution', label: 'Institution', type: 'text' },
    { key: 'location', label: 'Location', type: 'text' },
    { key: 'studentsAttended', label: 'No. of Students Attended', type: 'number' },
    { key: 'studentsRegistered', label: 'No. of Students Registered', type: 'number' },
    { key: 'studentsList', label: 'List of Students Captured', type: 'textarea' },
    { key: 'visitCost', label: 'Cost of Visit', type: 'number' },
    { key: 'marketingObservation', label: 'Marketing Observation', type: 'textarea' },
  ],
  'Participation in conferences': [
    { key: 'conferencesAttended', label: 'No. of Conferences Attended', type: 'number' },
    { key: 'conferenceName', label: 'Conference Name', type: 'text' },
    { key: 'location', label: 'Location', type: 'text' },
    { key: 'targetProfessionals', label: 'Target Professionals', type: 'text' },
    { key: 'conferenceParticipants', label: 'No. of Participants of Conference', type: 'number' },
    { key: 'footfalls', label: 'Footfalls of Participants', type: 'number' },
    { key: 'registrations', label: 'No. of Registrations', type: 'number' },
    ...commonFields,
  ],
  'Follow up with Hospitals': [
    ...hospProfileFields,
    { key: 'followUps', label: 'No. of Follow-Ups', type: 'number' },
    { key: 'meetingMode', label: 'Mode of Meeting', type: 'text' },
    ...pocFields,
    { key: 'feedback', label: 'Feedback from Client', type: 'textarea' },
    ...commonFields,
  ],
};

const activityMapping: Record<string, string> = {
  'Institution Follow-up Visit': 'Follow up with Institutes',
  'Hospital Follow-up Visit': 'Follow up with Hospitals',
  'Institution Campaign': 'Campaigns conducted',
  'Hospital Campaign': 'Campaigns conducted',
  'Institution Placement Discussion': 'Follow up with Institutes',
  'Hospital Partnership Discussion': 'Follow up with Hospitals',
  'Participation in Conferences': 'Participation in conferences',
};

/** Activities to display for each profile type context */
const institutionActivities = [
  'Follow up with Institutes',
  'Campaigns conducted',
  'Participation in conferences',
];

const hospitalActivities = [
  'Follow up with Hospitals',
  'Campaigns conducted',
  'Participation in conferences',
];

const allActivities = [
  'Follow up with Institutes',
  'Campaigns conducted',
  'Participation in conferences',
  'Follow up with Hospitals',
];

// ────────────────────────────────────────────────────────────────────────────

export const ReportForm: React.FC<ReportFormProps> = ({
  onSubmit,
  initialData,
  isLoading = false,
  error,
  initialProfileType = null,
  initialProfileId = null,
}) => {
  const [instProfiles, setInstProfiles] = useState<InstitutionProfile[]>([]);
  const [hospProfiles, setHospProfiles] = useState<HospitalProfile[]>([]);

  useEffect(() => {
    getInstitutionProfiles().then(setInstProfiles).catch(console.error);
    getHospitalProfiles().then(setHospProfiles).catch(console.error);
  }, []);

  // Determine which activities to show based on the profile type context
  const availableActivities = useMemo(() => {
    if (initialProfileType === 'institution') return institutionActivities;
    if (initialProfileType === 'hospital') return hospitalActivities;
    return allActivities;
  }, [initialProfileType]);

  // Build initial dynamic fields — if we have a pre-selected profile, auto-fill
  const buildInitialDynamicFields = (): Record<string, string> => {
    if (initialData?.activityData) return initialData.activityData;
    if (!initialProfileId) return {};
    return { profileId: initialProfileId };
  };

  const [formData, setFormData] = useState({
    activity: initialData?.activity ? (activityMapping[initialData.activity] || initialData.activity) : '',
    reportDate: new Date().toISOString().split('T')[0],
    dynamicFields: buildInitialDynamicFields(),
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!initialProfileId) return;

    setFormData((prev) => {
      const newFields: Record<string, string> = { ...prev.dynamicFields, profileId: initialProfileId };

      if (initialProfileType === 'institution' && prev.activity === 'Follow up with Institutes') {
        const profile = instProfiles.find((p) => p.id === initialProfileId);
        if (profile) {
          newFields.institutionName = profile.name;
          newFields.location = `${profile.location}, ${profile.district}`;
          newFields.headName = profile.headName;
          newFields.headContact = profile.headContact;
          newFields.spocName = profile.spocName;
          newFields.spocContact = profile.spocContact;
          newFields.finalYearStudents = profile.finalYearStudents.toString();
        }
      } else if (initialProfileType === 'hospital' && prev.activity === 'Follow up with Hospitals') {
        const profile = hospProfiles.find((p) => p.id === initialProfileId);
        if (profile) {
          newFields.hospitalName = profile.name;
          newFields.location = `${profile.location}, ${profile.district}`;
          newFields.beds = profile.beds.toString();
          newFields.employees = profile.employees.toString();
          newFields.headName = profile.headName;
          newFields.headContact = profile.headContact;
        }
      }

      return { ...prev, dynamicFields: newFields };
    });
  }, [initialProfileId, initialProfileType, instProfiles, hospProfiles]);

  const currentFields = useMemo(() => {
    return formData.activity ? allActivityFields[formData.activity] || [] : [];
  }, [formData.activity]);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.activity) {
      errors.activity = 'Activity is required';
    }

    currentFields.forEach((field) => {
      if (field.type === 'readonly') return;
      const value = formData.dynamicFields[field.key];
      if (!value || value.toString().trim() === '') {
        errors[field.key] = `${field.label} is required`;
      }
    });

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleActivityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const activity = e.target.value;
    // Preserve the pre-selected profile ID when switching activities (only if profile-based)
    const preserved: Record<string, string> = {};
    if (initialProfileId && (activity === 'Follow up with Institutes' || activity === 'Follow up with Hospitals')) {
      preserved.profileId = initialProfileId;
    }

    setFormData((prev) => ({
      ...prev,
      activity,
      dynamicFields: preserved,
    }));
    setValidationErrors({});

    // Re-trigger autofill after activity change if we have a profile ID
    if (initialProfileId) {
      setTimeout(() => {
        setFormData((prev) => {
          const newFields = { ...prev.dynamicFields };
          if (activity === 'Follow up with Institutes') {
            const profile = instProfiles.find((p) => p.id === initialProfileId);
            if (profile) {
              newFields.institutionName = profile.name;
              newFields.location = `${profile.location}, ${profile.district}`;
              newFields.headName = profile.headName;
              newFields.headContact = profile.headContact;
              newFields.spocName = profile.spocName;
              newFields.spocContact = profile.spocContact;
              newFields.finalYearStudents = profile.finalYearStudents.toString();
            }
          } else if (activity === 'Follow up with Hospitals') {
            const profile = hospProfiles.find((p) => p.id === initialProfileId);
            if (profile) {
              newFields.hospitalName = profile.name;
              newFields.location = `${profile.location}, ${profile.district}`;
              newFields.beds = profile.beds.toString();
              newFields.employees = profile.employees.toString();
              newFields.headName = profile.headName;
              newFields.headContact = profile.headContact;
            }
          }
          return { ...prev, dynamicFields: newFields };
        });
      }, 0);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const newFields = { ...prev.dynamicFields, [name]: value };

      if (name === 'profileId') {
        if (prev.activity === 'Follow up with Institutes') {
          const profile = instProfiles.find((p) => p.id === value);
          if (profile) {
            newFields.institutionName = profile.name;
            newFields.location = `${profile.location}, ${profile.district}`;
            newFields.headName = profile.headName;
            newFields.headContact = profile.headContact;
            newFields.spocName = profile.spocName;
            newFields.spocContact = profile.spocContact;
            newFields.finalYearStudents = profile.finalYearStudents.toString();
          }
        } else if (prev.activity === 'Follow up with Hospitals') {
          const profile = hospProfiles.find((p) => p.id === value);
          if (profile) {
            newFields.hospitalName = profile.name;
            newFields.location = `${profile.location}, ${profile.district}`;
            newFields.beds = profile.beds.toString();
            newFields.employees = profile.employees.toString();
            newFields.headName = profile.headName;
            newFields.headContact = profile.headContact;
          }
        }
      }

      return { ...prev, dynamicFields: newFields };
    });

    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await onSubmit({
        activity: formData.activity,
        dynamicFields: formData.dynamicFields,
        reportDate: formData.reportDate,
      });
    } catch (err) {
      console.error('Form submission error:', err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {initialProfileType && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800 flex items-center gap-2">
          <span className="font-semibold capitalize">{initialProfileType}</span> profile pre-selected.
          Only {initialProfileType === 'institution' ? 'Institution' : 'Hospital'}-related activities are shown.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Activity Dropdown */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-2">Activity *</label>
          <select
            name="activity"
            value={formData.activity}
            onChange={handleActivityChange}
            className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#a67b5b] ${
              validationErrors.activity ? 'border-red-500' : 'border-[#d6b88c]'
            }`}
          >
            <option value="">Select an activity</option>
            {availableActivities.map((activity) => (
              <option key={activity} value={activity}>
                {activity}
              </option>
            ))}
          </select>
          {validationErrors.activity && (
            <p className="text-red-500 text-xs mt-1">{validationErrors.activity}</p>
          )}
        </div>

        {/* Report Date (Locked to today) */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Report Date (Locked) *
          </label>
          <input
            type="date"
            name="reportDate"
            value={formData.reportDate}
            readOnly
            disabled
            className="w-full px-4 py-2.5 border rounded-lg text-sm bg-gray-50 text-gray-500 border-gray-200 cursor-not-allowed"
          />
        </div>

        {/* Dynamic Fields */}
        {currentFields.map((field) => {
          const isFullWidth = field.type === 'textarea';
          const containerClass = isFullWidth ? 'md:col-span-2' : '';

          return (
            <div key={field.key} className={containerClass}>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                {field.label} {field.type !== 'readonly' && '*'}
              </label>

              {field.type === 'institutionSelect' ? (
                <select
                  name={field.key}
                  value={formData.dynamicFields[field.key] || ''}
                  onChange={handleInputChange}
                  disabled={!!initialProfileId}
                  className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#a67b5b] ${
                    initialProfileId ? 'bg-gray-50 text-gray-600 cursor-not-allowed' : ''
                  } ${validationErrors[field.key] ? 'border-red-500' : 'border-[#d6b88c]'}`}
                >
                  <option value="">Select an Institution Profile</option>
                  {instProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.location}
                    </option>
                  ))}
                </select>
              ) : field.type === 'hospitalSelect' ? (
                <select
                  name={field.key}
                  value={formData.dynamicFields[field.key] || ''}
                  onChange={handleInputChange}
                  disabled={!!initialProfileId}
                  className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#a67b5b] ${
                    initialProfileId ? 'bg-gray-50 text-gray-600 cursor-not-allowed' : ''
                  } ${validationErrors[field.key] ? 'border-red-500' : 'border-[#d6b88c]'}`}
                >
                  <option value="">Select a Hospital Profile</option>
                  {hospProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.location}
                    </option>
                  ))}
                </select>
              ) : field.type === 'readonly' ? (
                <input
                  type="text"
                  name={field.key}
                  value={formData.dynamicFields[field.key] || 'Auto-filled upon selection'}
                  readOnly
                  disabled
                  className="w-full px-4 py-2.5 border rounded-lg text-sm bg-gray-50 text-gray-500 border-gray-200 cursor-not-allowed"
                />
              ) : field.type === 'textarea' ? (
                <textarea
                  name={field.key}
                  value={formData.dynamicFields[field.key] || ''}
                  onChange={handleInputChange}
                  placeholder={
                    field.key === 'studentsList'
                      ? 'Enter student names, one per line or comma-separated...'
                      : field.key === 'marketingObservation'
                      ? 'Share your marketing insights and observations from this visit...'
                      : `Enter ${field.label.toLowerCase()}`
                  }
                  rows={field.key === 'studentsList' ? 6 : 4}
                  className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#a67b5b] resize-y ${
                    validationErrors[field.key] ? 'border-red-500' : 'border-[#d6b88c]'
                  }`}
                />
              ) : (
                <input
                  type={field.type}
                  name={field.key}
                  value={formData.dynamicFields[field.key] || ''}
                  onChange={handleInputChange}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#a67b5b] ${
                    validationErrors[field.key] ? 'border-red-500' : 'border-[#d6b88c]'
                  }`}
                />
              )}

              {validationErrors[field.key] && (
                <p className="text-red-500 text-xs mt-1">{validationErrors[field.key]}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Button */}
      <div className="flex gap-3 justify-end pt-2">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-2.5 bg-amber-700 text-white rounded-lg hover:bg-amber-800 font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Submitting...
            </>
          ) : (
            'Submit Report'
          )}
        </button>
      </div>
    </form>
  );
};
