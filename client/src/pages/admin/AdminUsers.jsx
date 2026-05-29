import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../utils/api';
import { ROLE_LABELS, ROLES } from '../../utils/helpers';
import toast from 'react-hot-toast';
import { Search, Edit2, Check, X, UserPlus, User } from 'lucide-react';

// Roles that are department staff (not student/admin)
const DEPT_ROLES = ROLES.filter((r) => !['student', 'admin'].includes(r.value));
const STUDENT_ROLE = ROLES.find((r) => r.value === 'student');

// ── Create User Modal ─────────────────────────────────────────────────────────
function CreateUserModal({ onClose, onCreated }) {
  const BRANCHES = ['CSE', 'ECE', 'CCE', 'MECH', 'PHY', 'Other'];

  const emptyForm = {
    name: '', email: '', userId: '', role: 'student', password: '',
    rollNumber: '', branch: '', semester: '', batch: '',
  };
  const [form, setForm]       = useState(emptyForm);
  const [saving, setSaving]   = useState(false);

  const isStudent = form.role === 'student';

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.userId || !form.role) {
      return toast.error('Name, email, user ID and role are required');
    }
    setSaving(true);
    try {
      const payload = {
        name:     form.name.trim(),
        email:    form.email.trim(),
        userId:   form.userId.trim(),
        role:     form.role,
        password: form.password.trim() || form.userId.trim(),
      };
      if (isStudent) {
        payload.studentInfo = {
          rollNumber:    form.rollNumber.trim(),
          branch:        form.branch.trim(),
          semester:      form.semester ? Number(form.semester) : undefined,
          batch:         form.batch.trim(),
          enrollmentYear: form.batch ? Number(form.batch.split(/[-–]/)[0]) : undefined,
        };
      }
      const res = await api.post('/admin/users', payload);
      toast.success(`User "${res.data.user.name}" created`);
      onCreated();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100"
          style={{ borderTop: '3px solid #9b1c1c' }}>
          <div className="flex items-center gap-3">
            <UserPlus className="h-5 w-5" style={{ color: '#9b1c1c' }} />
            <div>
              <h2 className="text-base font-bold text-gray-900">Create New User</h2>
              <p className="text-xs text-gray-400">Default password = User ID if left blank</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">

          {/* Role selector */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Role</label>
            <div className="flex gap-2 mb-2">
              {['student', 'admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, role: r }))}
                  className="flex-1 py-2 rounded text-sm font-medium border transition-colors"
                  style={form.role === r
                    ? { backgroundColor: '#9b1c1c', color: '#fff', borderColor: '#9b1c1c' }
                    : { backgroundColor: '#fff', color: '#374151', borderColor: '#d1d5db' }}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
              <select
                name="role"
                value={DEPT_ROLES.find((r) => r.value === form.role) ? form.role : ''}
                onChange={(e) => e.target.value && setForm((p) => ({ ...p, role: e.target.value }))}
                className="flex-1 py-2 rounded text-sm font-medium border px-2 focus:outline-none"
                style={DEPT_ROLES.find((r) => r.value === form.role)
                  ? { backgroundColor: '#9b1c1c', color: '#fff', borderColor: '#9b1c1c' }
                  : { backgroundColor: '#fff', color: '#374151', borderColor: '#d1d5db' }}
              >
                <option value="">Dept. Staff ▾</option>
                {DEPT_ROLES.map((r) => (
                  <option key={r.value} value={r.value} style={{ backgroundColor: '#fff', color: '#1a1a1a' }}>{r.label}</option>
                ))}
              </select>
            </div>
            {form.role && (
              <p className="text-xs font-medium" style={{ color: '#9b1c1c' }}>
                Selected: {ROLE_LABELS[form.role]}
              </p>
            )}
          </div>

          {/* Basic info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input
                name="name" value={form.name} onChange={handleChange} required
                placeholder="e.g. John Smith"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                style={{ '--tw-ring-color': '#9b1c1c' }}
                onFocus={e => e.target.style.borderColor = '#9b1c1c'}
                onBlur={e => e.target.style.borderColor = '#d1d5db'}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input
                name="email" type="email" value={form.email} onChange={handleChange} required
                placeholder="e.g. john@lnmiit.ac.in"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                onFocus={e => e.target.style.borderColor = '#9b1c1c'}
                onBlur={e => e.target.style.borderColor = '#d1d5db'}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {isStudent ? 'Enrollment ID *' : 'Employee ID *'}
              </label>
              <input
                name="userId" value={form.userId} onChange={handleChange} required
                placeholder={isStudent ? 'e.g. 21CS001' : 'e.g. EMP042'}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                onFocus={e => e.target.style.borderColor = '#9b1c1c'}
                onBlur={e => e.target.style.borderColor = '#d1d5db'}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input
                name="password" type="text" value={form.password} onChange={handleChange}
                placeholder="Defaults to User ID"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                onFocus={e => e.target.style.borderColor = '#9b1c1c'}
                onBlur={e => e.target.style.borderColor = '#d1d5db'}
              />
            </div>
          </div>

          {/* Student-specific fields */}
          {isStudent && (
            <div className="border-t border-gray-100 pt-4 space-y-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Student Info</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Roll Number</label>
                  <input
                    name="rollNumber" value={form.rollNumber} onChange={handleChange}
                    placeholder="e.g. 21CS001"
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                    onFocus={e => e.target.style.borderColor = '#9b1c1c'}
                    onBlur={e => e.target.style.borderColor = '#d1d5db'}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
                  <select
                    name="branch" value={form.branch} onChange={handleChange}
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                    onFocus={e => e.target.style.borderColor = '#9b1c1c'}
                    onBlur={e => e.target.style.borderColor = '#d1d5db'}
                  >
                    <option value="">Select branch</option>
                    {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <input
                    name="semester" type="number" min={1} max={10}
                    value={form.semester} onChange={handleChange}
                    placeholder="e.g. 8"
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                    onFocus={e => e.target.style.borderColor = '#9b1c1c'}
                    onBlur={e => e.target.style.borderColor = '#d1d5db'}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Batch</label>
                  <input
                    name="batch" value={form.batch} onChange={handleChange}
                    placeholder="e.g. 2021-2025"
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                    onFocus={e => e.target.style.borderColor = '#9b1c1c'}
                    onBlur={e => e.target.style.borderColor = '#d1d5db'}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Info box */}
          <div className="rounded p-3 text-xs" style={{ backgroundColor: '#fdf2f2', color: '#7a1515' }}>
            {isStudent
              ? 'Student can log in with their Enrollment ID and password (defaults to Enrollment ID).'
              : 'Staff will be auto-assigned to their department on first login.'}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1" disabled={saving}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 text-white text-sm font-medium py-2 px-4 rounded transition-opacity disabled:opacity-50"
              style={{ backgroundColor: '#9b1c1c' }}
            >
              {saving
                ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                : <UserPlus className="h-4 w-4" />}
              {saving ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AdminUsers() {
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [editingId, setEditingId]   = useState(null);
  const [editRole, setEditRole]     = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const fetchUsers = () => {
    const url = `/admin/users${roleFilter ? `?role=${roleFilter}` : ''}`;
    setLoading(true);
    api.get(url)
      .then((res) => setUsers(res.data.users))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, [roleFilter]);

  const handleRoleUpdate = async (userId) => {
    await api.patch(`/admin/users/${userId}`, { role: editRole });
    toast.success('Role updated');
    setEditingId(null);
    fetchUsers();
  };

  const handleToggleActive = async (user) => {
    await api.patch(`/admin/users/${user._id}`, { isActive: !user.isActive });
    toast.success(`User ${user.isActive ? 'deactivated' : 'activated'}`);
    fetchUsers();
  };

  const filtered = users.filter((u) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.userId?.toLowerCase().includes(q)
    );
  });

  return (
    <Layout>
      {showCreate && (
        <CreateUserModal onClose={() => setShowCreate(false)} onCreated={fetchUsers} />
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Manage Users</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="btn-primary flex items-center gap-2"
        >
          <UserPlus className="h-4 w-4" />
          Create User
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">All Roles</option>
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-2 font-medium text-gray-600">User</th>
                <th className="text-left py-3 px-2 font-medium text-gray-600">ID</th>
                <th className="text-left py-3 px-2 font-medium text-gray-600">Role</th>
                <th className="text-left py-3 px-2 font-medium text-gray-600">Status</th>
                <th className="text-left py-3 px-2 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u._id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      {u.avatar
                        ? <img src={u.avatar} alt="" className="h-8 w-8 rounded-full" />
                        : <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                            <User className="h-4 w-4 text-gray-400" />
                          </div>
                      }
                      <div>
                        <p className="font-medium">{u.name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                        {u.role === 'student' && u.studentInfo?.batch && (
                          <p className="text-xs text-gray-400">Batch: {u.studentInfo.batch}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <span className="font-mono text-xs text-gray-600">{u.userId}</span>
                  </td>
                  <td className="py-3 px-2">
                    {editingId === u._id ? (
                      <div className="flex items-center gap-1">
                        <select
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          className="border border-gray-300 rounded px-2 py-1 text-xs"
                        >
                          {ROLES.map((r) => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                          ))}
                        </select>
                        <button onClick={() => handleRoleUpdate(u._id)} className="p-1 text-green-600 hover:text-green-700">
                          <Check className="h-4 w-4" />
                        </button>
                        <button onClick={() => setEditingId(null)} className="p-1 text-gray-400 hover:text-gray-600">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <span className="text-gray-700">{ROLE_LABELS[u.role] || u.role}</span>
                        <button
                          onClick={() => { setEditingId(u._id); setEditRole(u.role); }}
                          className="p-0.5 text-gray-400 hover:text-primary-600"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-2">
                    <span className={`badge ${u.isActive ? 'badge-approved' : 'badge-rejected'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    <button
                      onClick={() => handleToggleActive(u)}
                      className={`text-xs px-2 py-1 rounded font-medium transition-colors ${
                        u.isActive
                          ? 'bg-red-50 text-red-600 hover:bg-red-100'
                          : 'bg-green-50 text-green-600 hover:bg-green-100'
                      }`}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center text-gray-400 py-8">No users found</p>
          )}
        </div>
      )}
    </Layout>
  );
}
