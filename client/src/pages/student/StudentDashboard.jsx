import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { formatDate } from '../../utils/helpers';
import { FileText, Plus, CheckCircle, Clock, AlertCircle, Ban, RefreshCw, ChevronRight } from 'lucide-react';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/applications/my')
      .then((res) => setApplications(res.data.applications))
      .finally(() => setLoading(false));
  }, []);

  const latest   = applications[0];
  const isApproved = latest?.overallStatus === 'approved' || latest?.isFullyCleared;
  const isActive   = latest && !['approved', 'rejected'].includes(latest.overallStatus);
  const isRejected = latest?.overallStatus === 'rejected';

  const stats = {
    total:    applications.length,
    approved: applications.filter((a) => a.overallStatus === 'approved').length,
    pending:  applications.filter((a) => ['pending', 'under_review', 'resubmit'].includes(a.overallStatus)).length,
  };

  const applyButton = () => {
    if (isApproved) return { to: `/student/applications/${latest._id}`, label: 'No Dues Approved', sub: 'Download your certificate', icon: <CheckCircle className="h-4 w-4" />, accent: '#166534' };
    if (isActive)   return { to: `/student/applications/${latest._id}`, label: 'Application In Progress', sub: 'View current status', icon: <Clock className="h-4 w-4" />, accent: '#92400e' };
    if (isRejected) return { to: `/student/applications/${latest._id}`, label: 'Reapply for No Dues', sub: 'Previous application was rejected', icon: <RefreshCw className="h-4 w-4" />, accent: '#991b1b' };
    return { to: '/student/applications/new', label: 'Apply for No Dues', sub: 'Submit a new clearance request', icon: <Plus className="h-4 w-4" />, accent: '#9b1c1c' };
  };
  const btn = applyButton();

  return (
    <Layout>
      {/* Page header */}
      <div className="page-header">
        <h1>{user?.name?.split(' ')[0]}'s Dashboard</h1>
        <p>
          {user?.studentInfo?.rollNumber
            ? `${user.studentInfo.rollNumber} · ${user.studentInfo.branch || ''} · Batch ${user.studentInfo.batch || 'N/A'}`
            : 'Update your profile to complete setup'}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Applications', value: stats.total },
          { label: 'In Progress',  value: stats.pending },
          { label: 'Cleared',      value: stats.approved },
        ].map((s) => (
          <div key={s.label} className="card text-center py-4">
            <p className="stat-number">{s.value}</p>
            <p className="stat-label">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Primary action button */}
      <Link
        to={btn.to}
        className="flex items-center justify-between w-full rounded-lg px-5 py-3.5 mb-3 text-white transition-opacity hover:opacity-90"
        style={{ backgroundColor: btn.accent }}
      >
        <div className="flex items-center gap-2.5">
          {btn.icon}
          <div>
            <p className="font-semibold text-sm">{btn.label}</p>
            <p className="text-xs opacity-75">{btn.sub}</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 opacity-60" />
      </Link>

      <Link
        to="/student/applications"
        className="flex items-center justify-between w-full bg-white border border-gray-200 rounded-lg px-5 py-3.5 mb-6 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2.5 text-gray-700">
          <FileText className="h-4 w-4 text-gray-400" />
          <div>
            <p className="font-medium text-sm">My Applications</p>
            <p className="text-xs text-gray-400">View full history and status</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-gray-300" />
      </Link>

      {/* Policy notice */}
      {(isActive || isApproved) && (
        <div className={`mb-5 p-3 rounded-lg border text-sm flex items-start gap-2 ${
          isApproved ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}>
          {isApproved ? <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5" /> : <Ban className="h-4 w-4 flex-shrink-0 mt-0.5" />}
          <span>
            {isApproved
              ? <><strong>No dues cleared.</strong> Certificate available for download.</>
              : <><strong>One application at a time.</strong> You can reapply only after a full rejection.</>}
          </span>
        </div>
      )}

      {/* Latest application */}
      {loading ? <LoadingSpinner /> : latest ? (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-gray-500">{latest.applicationNumber}</span>
              <span className="text-gray-200">·</span>
              <span className="text-xs text-gray-400">{formatDate(latest.createdAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={latest.overallStatus} />
              <Link to="/student/applications" className="text-xs text-gray-400 hover:text-gray-600">All →</Link>
            </div>
          </div>

          <div>
            {latest.departmentClearances?.filter((dc) => dc.department?.name).map((dc) => (
              <div key={dc._id} className="list-row">
                <span className="text-sm text-gray-700">{dc.department?.name}</span>
                <StatusBadge status={dc.status} />
              </div>
            ))}
          </div>

          {latest.isFullyCleared && (
            <div className="px-5 py-3 bg-green-50 border-t border-green-100 flex items-center justify-between">
              <span className="text-sm text-green-700 font-medium">All departments cleared</span>
              <Link to={`/student/applications/${latest._id}`} className="text-xs text-green-700 underline">Download certificate</Link>
            </div>
          )}
          {latest.overallStatus === 'rejected' && (
            <div className="px-5 py-3 bg-red-50 border-t border-red-100 flex items-center justify-between">
              <span className="text-sm text-red-700">Application rejected</span>
              <Link to={`/student/applications/${latest._id}`} className="text-xs text-white px-3 py-1 rounded font-medium" style={{ backgroundColor: '#9b1c1c' }}>Reapply</Link>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-dashed border-gray-300 rounded-lg text-center py-10">
          <AlertCircle className="h-8 w-8 text-gray-300 mx-auto mb-2" />
          <p className="text-sm text-gray-500 mb-3">No applications submitted yet</p>
          <Link to="/student/applications/new" className="btn-primary">Apply for No Dues</Link>
        </div>
      )}
    </Layout>
  );
}
