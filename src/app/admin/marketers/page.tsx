/**
 * Admin Marketers Page
 * Manage all marketer accounts
 */

'use client';

import React, { useState, useEffect } from 'react';
import { DataTable } from '@/components';
import { getAllMarketers, updateUserStatus, createOrUpdateUser } from '@/lib/firestore';
import { createUserAccount } from '@/lib/auth';
import { User, UserStatus } from '@/types';
import { formatDate } from '@/utils/helpers';
import { Plus, ToggleLeft, Eye, EyeOff } from 'lucide-react';

interface CreateMarketerForm {
  name: string;
  email: string;
  password: string;
}

export default function AdminMarketersPage() {
  const [marketers, setMarketers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<CreateMarketerForm>({
    name: '',
    email: '',
    password: '',
  });
  const [formError, setFormError] = useState<string | null>(null);

  async function loadMarketers() {
    try {
      setLoading(true);
      const data = await getAllMarketers();
      setMarketers(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load marketers';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMarketers();
  }, []);

  const handleToggleStatus = async (marketer: User) => {
    try {
      const newStatus: UserStatus = marketer.status === 'active' ? 'inactive' : 'active';
      await updateUserStatus(marketer.uid, newStatus);

      // Update local state
      setMarketers((prev) =>
        prev.map((m) =>
          m.uid === marketer.uid ? { ...m, status: newStatus } : m
        )
      );
    } catch (err: any) {
      alert(`Error updating status: ${err.message}`);
    }
  };

  const handleCreateMarketer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name || !formData.email || !formData.password) {
      setFormError('All fields are required');
      return;
    }

    try {
      setIsSubmitting(true);

      // Create auth account
      const firebaseUser = await createUserAccount(
        formData.email,
        formData.password,
        formData.name
      );

      // Create user document in Firestore
      await createOrUpdateUser({
        uid: firebaseUser.uid,
        name: formData.name,
        email: formData.email,
        role: 'marketer',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Add to local state
      setMarketers((prev) => [
        ...prev,
        {
          uid: firebaseUser.uid,
          name: formData.name,
          email: formData.email,
          role: 'marketer',
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      // Reset form
      setFormData({ name: '', email: '', password: '' });
      setShowCreateForm(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create marketer';
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-8">
      {/* Page Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manage Marketers</h1>
          <p className="text-gray-600 mt-2">Create and manage marketer accounts</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="flex items-center gap-2 px-4 py-2 bg-[#a67b5b] text-white rounded-lg hover:bg-[#8b6244] transition"
        >
          <Plus className="w-5 h-5" />
          Create Marketer
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Create Form */}
      {showCreateForm && (
        <div className="mb-8 bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Marketer</h2>
          {formError && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-700 text-sm">{formError}</p>
            </div>
          )}
          <form onSubmit={handleCreateMarketer} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Full name"
                  className="w-full px-4 py-2 border border-[#d6b88c] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#a67b5b]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="email@example.com"
                  className="w-full px-4 py-2 border border-[#d6b88c] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#a67b5b]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    placeholder="••••••••"
                    className="w-full pl-4 pr-10 py-2 border border-[#d6b88c] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#a67b5b]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setFormData({ name: '', email: '', password: '' });
                  setFormError(null);
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-[#a67b5b] text-white rounded-lg hover:bg-[#8b6244] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmitting && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                Create Marketer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Marketers Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6f4e37]"></div>
          </div>
        ) : marketers.length > 0 ? (
          <DataTable
            columns={[
              { key: 'name', label: 'Name', sortable: true },
              { key: 'email', label: 'Email', sortable: true },
              {
                key: 'status',
                label: 'Status',
                render: (value) => (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      value === 'active'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {value === 'active' ? 'Active' : 'Inactive'}
                  </span>
                ),
              },
              {
                key: 'createdAt',
                label: 'Created',
                sortable: true,
                render: (value) => formatDate(value),
              },
              {
                key: 'uid',
                label: 'Actions',
                render: (value, row: User) => (
                  <button
                    onClick={() => handleToggleStatus(row)}
                    className="flex items-center gap-1 px-3 py-1 rounded-lg text-sm font-medium transition"
                    title={`Click to ${row.status === 'active' ? 'deactivate' : 'activate'}`}
                  >
                    <ToggleLeft className="w-4 h-4" />
                    {row.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                ),
              },
            ]}
            data={marketers}
            keyField="uid"
            pageSize={10}
          />
        ) : (
          <p className="text-center text-gray-500 py-8">
            No marketers found. Click "Create Marketer" to add one.
          </p>
        )}
      </div>
    </div>
  );
}
