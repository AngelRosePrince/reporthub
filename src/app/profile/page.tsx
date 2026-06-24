/**
 * User Profile Page
 * View details and change password
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { changeUserPassword } from '@/lib/auth';
import { formatDate } from '@/utils/helpers';
import { User, Shield, Lock, Eye, EyeOff, CheckCircle, Clock, ArrowLeft, Edit2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createOrUpdateUser } from '@/lib/firestore';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const router = useRouter();

  // Profile details edit state
  const [profileName, setProfileName] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Sync profile edit state when user is loaded
  useEffect(() => {
    if (user) {
      setProfileName(user.name);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="flex justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6f4e37]"></div>
      </div>
    );
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (!profileName.trim()) {
      setProfileError('Name is required.');
      return;
    }

    try {
      setProfileLoading(true);
      
      // Update details in Firestore (sets lastModified automatically)
      // Email is kept as is.
      await createOrUpdateUser({
        ...user,
        name: profileName.trim(),
      });

      // Instantly refresh displayed context user info
      await refreshUser();
      setProfileSuccess('Profile updated successfully.');
      setIsEditingName(false); // Close edit mode on success
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update profile';
      setProfileError(message);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await changeUserPassword(currentPassword, newPassword);
      setSuccess('Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      // Refresh to update lastPasswordChanged and lastModified fields instantly
      await refreshUser();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to change password';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push(user.role === 'admin' ? '/admin' : '/marketer');
  };

  return (
    <div className="p-8 bg-[#f5f0e6] min-h-screen">
      <div className="mb-8">
        <button 
          onClick={handleBack}
          className="flex items-center gap-2 mb-4 text-slate-600 hover:text-amber-800 transition font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <h1 className="text-3xl font-bold text-[#3f2d1f]">My Profile</h1>
        <p className="text-[#5f4a3b] mt-2">Manage your account settings and security.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
        {/* Left Column: User Details with Inline Edit */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 relative overflow-hidden h-full">
            <div className="absolute top-0 right-0 p-4">
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                user.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {user.status === 'active' ? 'Active' : 'Inactive'}
              </span>
            </div>
            
            <div className="flex flex-col items-center mb-6">
              <div className="w-20 h-20 bg-amber-100 text-amber-800 rounded-full flex items-center justify-center text-2xl font-bold mb-4">
                {user.name.charAt(0).toUpperCase()}
              </div>
              
              {isEditingName ? (
                <form onSubmit={handleUpdateProfile} className="flex flex-col items-center w-full px-4 mb-2">
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full text-center text-xl font-bold text-slate-900 border-b-2 border-amber-400 focus:outline-none bg-transparent pb-1 mb-3"
                    autoFocus
                  />
                  <div className="flex items-center gap-2">
                    <button type="submit" disabled={profileLoading} className="text-sm font-medium bg-amber-700 text-white px-4 py-1.5 rounded-md hover:bg-amber-800 transition disabled:opacity-50">
                      {profileLoading ? 'Saving...' : 'Save'}
                    </button>
                    <button type="button" onClick={() => { setIsEditingName(false); setProfileName(user.name); }} className="text-sm font-medium bg-slate-100 text-slate-700 px-4 py-1.5 rounded-md hover:bg-slate-200 transition">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center gap-2 group mb-1">
                  <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
                  <button onClick={() => setIsEditingName(true)} className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-amber-700 focus:opacity-100" title="Edit Name">
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              
              <p className="text-slate-500">{user.role === 'admin' ? 'Administrator' : 'Marketer'}</p>

              {profileError && (
                <p className="text-red-600 text-sm mt-3 bg-red-50 px-3 py-1.5 rounded-md w-full text-center">{profileError}</p>
              )}
              {profileSuccess && (
                <p className="text-green-700 text-sm mt-3 flex items-center justify-center gap-1.5 bg-green-50 px-3 py-1.5 rounded-md w-full"><CheckCircle className="w-4 h-4" />{profileSuccess}</p>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <User className="w-5 h-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Email Address</p>
                  {/* Email is read-only and explicitly styled as uneditable text */}
                  <p className="text-sm text-slate-500">{user.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Account Created</p>
                  <p className="text-sm text-slate-500">{formatDate(user.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Last Password Change</p>
                  <p className="text-sm text-slate-500">
                    {user.lastPasswordChanged ? formatDate(user.lastPasswordChanged) : 'Never'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Last Changed</p>
                  <p className="text-sm text-slate-500">
                    {user.lastModified ? formatDate(user.lastModified) : 'Never'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Change Password */}
        <div className="lg:col-span-1">
          {/* Change Password Form */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 h-full flex flex-col">
            <h2 className="text-lg font-bold text-slate-800 mb-6">Change Password</h2>

            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-700 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                {success}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-6 flex-grow flex flex-col">
              <div className="space-y-5 flex-grow">
                {/* Current Password */}
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-2">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full pl-4 pr-10 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200"
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-4 pr-10 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200"
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Confirm New Password */}
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-2">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-4 pr-10 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-200"
                      placeholder="Confirm new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 mt-auto">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full px-6 py-2.5 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Updating...' : 'Change Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
