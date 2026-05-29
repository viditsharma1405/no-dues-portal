import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { formatDate, ROLE_LABELS } from '../../utils/helpers';
import { ChevronRight, AlertCircle } from 'lucide-react';

export default function DepartmentDashboard() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const deptId   = user?.departmentInfo?.departmentId?._id || user?.departmentInfo?.departmentId;
  const deptName = user?.departmentInfo?.departmentId?.name || 'No department assigned';

  useEffect(() => {
    if (!deptId) { setLoading(false); return; }
    api.get(`/applications/department/${deptId}`)
      .then((res) => setApplications(res.data.applications))
      .finally(() => setLoading(false));
  }, [deptId]);

  const myDeptClearances = applications.map((app) => {
    const dc = app.departmentClearances?.find((d) => d.department?._id === deptId || d.department === deptId);
    return { ...app, myClearance: dc };
  });

  const pending  = myDeptClearances.filter((a) => ['pending', 'under_review'].includes(a.myClearance?.status));
  const approved = myDeptClearances.filter((a) => a.myClearance?.status === 'approved').length;
  const rejected = myDeptClearances.filter((a) => a.myClearance?.status === 'rejected').length;

  return (
    <Layout>
      <div className="page-header">
        <h1>{deptName}</h1>
        <p>{ROLE_LABELS[user?.role]} · No Dues Review Panel</p>
      </div>

      {!deptId && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800 mb-5">
          You are not assigned to any department. Contact the admin.
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Awaiting Review', value: pending.length },
          { label: 'Approved',        value: approved },
          { label: 'Rejected',        value: rejected },
        ].map((s) => (
          <div key={s.label} className="card text-center py-4">
            <p className="stat-number">{s.value}</p>
            <p className="stat-label">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Pending list */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">Pending Applications</h2>
          <Link to="/department/applications" className="text-xs text-gray-400 hover:text-gray-600">View all →</Link>
        </div>

        {loading ? (
          <div className="py-8"><LoadingSpinner /></div>
        ) : pending.length === 0 ? (
          <div className="py-10 text-center">
            <AlertCircle className="h-7 w-7 text-gray-200 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No pending applications</p>
          </div>
        ) : (
          <div>
            {pending.slice(0, 8).map((app) => (
              <Link key={app._id} to={`/department/applications/${app._id}`} className="list-row">
                <div>
                  <p className="text-sm font-medium text-gray-800">{app.student?.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {app.student?.studentInfo?.rollNumber}
                    {app.student?.studentInfo?.branch ? ` · ${app.student.studentInfo.branch}` : ''}
                    {' · '}{formatDate(app.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={app.myClearance?.status} />
                  <ChevronRight className="h-4 w-4 text-gray-300" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
