import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Users, FileText, Building2, GraduationCap, Plus, Trash2, ChevronRight, Download } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats]               = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [allowedYears, setAllowedYears] = useState([]);
  const [newYear, setNewYear]           = useState('');
  const [savingYears, setSavingYears]   = useState(false);
  const [exporting, setExporting]       = useState(false);

  useEffect(() => {
    api.get('/admin/stats').then((r) => setStats(r.data.stats)).finally(() => setStatsLoading(false));
    api.get('/admin/allowed-batches').then((r) => setAllowedYears(r.data.allowedYears));
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      const token   = localStorage.getItem('token');
      const apiBase = import.meta.env.VITE_API_URL || '';
      const response = await fetch(`${apiBase}/api/admin/export/approved`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Export failed');
      const blob = await response.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `LNMIIT_NoDues_Approved_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    } catch {
      toast.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleAddYear = () => {
    const y = parseInt(newYear);
    if (!y || y < 2000 || y > 2100) return toast.error('Enter a valid year');
    if (allowedYears.includes(y)) return toast.error('Already in list');
    setAllowedYears((p) => [...p, y].sort((a, b) => b - a));
    setNewYear('');
  };

  const handleSaveYears = async () => {
    setSavingYears(true);
    try { await api.put('/admin/allowed-batches', { years: allowedYears }); toast.success('Saved'); }
    finally { setSavingYears(false); }
  };

  const statItems = stats ? [
    { label: 'Students',     value: stats.totalStudents },
    { label: 'Applications', value: stats.totalApplications },
    { label: 'Pending',      value: stats.pendingApplications },
    { label: 'Approved',     value: stats.approvedApplications },
    { label: 'Rejected',     value: stats.rejectedApplications },
    { label: 'Departments',  value: stats.totalDepartments },
  ] : [];

  return (
    <Layout>
      <div className="page-header">
        <h1>Admin Panel</h1>
        <p>LNMIIT No Dues Portal — System Overview</p>
      </div>

      {/* Stats grid */}
      {statsLoading ? <LoadingSpinner /> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          {statItems.map((s) => (
            <div key={s.label} className="card text-center py-4">
              <p className="stat-number">{s.value}</p>
              <p className="stat-label">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Quick links */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-2.5 bg-gray-50 border-b border-gray-100">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Quick Access</p>
        </div>
        {[
          { to: '/admin/users',        label: 'Manage Users',     desc: 'Create, edit and assign roles',        icon: Users     },
          { to: '/admin/departments',  label: 'Departments',      desc: 'View hierarchy and assigned staff',    icon: Building2 },
          { to: '/admin/applications', label: 'All Applications', desc: 'Review and track clearance requests', icon: FileText  },
        ].map((item, i, arr) => (
          <Link
            key={item.to}
            to={item.to}
            className={`list-row ${i < arr.length - 1 ? '' : 'border-b-0'}`}
          >
            <div className="flex items-center gap-3">
              <item.icon className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-800">{item.label}</p>
                <p className="text-xs text-gray-400">{item.desc}</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300" />
          </Link>
        ))}
        {/* Export row */}
        <button
          onClick={handleExport}
          disabled={exporting}
          className="list-row w-full text-left border-t border-gray-100 disabled:opacity-50"
        >
          <div className="flex items-center gap-3">
            <Download className="h-4 w-4 text-gray-400" />
            <div>
              <p className="text-sm font-medium text-gray-800">Export Approved Students</p>
              <p className="text-xs text-gray-400">Download CSV of all fully cleared applications</p>
            </div>
          </div>
          <span className="text-xs text-gray-400">{exporting ? 'Exporting...' : 'CSV'}</span>
        </button>
      </div>

      {/* Eligible Batches */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-5 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-gray-400" />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Eligible Passing Years</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-gray-400 mb-4">
            Only students whose batch ends in these years can submit a no dues application.
          </p>
          <div className="flex flex-wrap gap-2 mb-4 min-h-[2rem]">
            {allowedYears.length === 0 && (
              <p className="text-xs text-gray-400 italic">No years set — all students blocked</p>
            )}
            {allowedYears.map((y) => (
              <span key={y} className="inline-flex items-center gap-1.5 border border-gray-200 text-gray-700 text-sm font-medium px-3 py-1 rounded">
                {y}
                <button onClick={() => setAllowedYears((p) => p.filter((x) => x !== y))} className="text-gray-300 hover:text-red-500 transition-colors">
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={newYear}
              onChange={(e) => setNewYear(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddYear()}
              placeholder="e.g. 2026"
              min={2000} max={2100}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm w-28 focus:outline-none focus:ring-1 focus:ring-gray-400"
            />
            <button onClick={handleAddYear} className="btn-secondary text-sm py-1.5 px-3 flex items-center gap-1">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
            <button onClick={handleSaveYears} disabled={savingYears} className="btn-primary text-sm py-1.5 px-4 ml-auto">
              {savingYears ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
