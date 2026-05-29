import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { formatDate } from '../../utils/helpers';
import { Search } from 'lucide-react';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export default function DepartmentApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const deptId = user?.departmentInfo?.departmentId?._id || user?.departmentInfo?.departmentId;
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const url = isAdmin
      ? `/applications${statusFilter ? `?status=${statusFilter}` : ''}`
      : deptId
      ? `/applications/department/${deptId}${statusFilter ? `?status=${statusFilter}` : ''}`
      : null;

    if (!url) { setLoading(false); return; }

    setLoading(true);
    api.get(url)
      .then((res) => setApplications(res.data.applications))
      .finally(() => setLoading(false));
  }, [deptId, statusFilter, isAdmin]);

  const filtered = applications.filter((app) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      app.student?.name?.toLowerCase().includes(q) ||
      app.student?.studentInfo?.rollNumber?.toLowerCase().includes(q) ||
      app.applicationNumber?.toLowerCase().includes(q)
    );
  });

  const basePath = isAdmin ? '/admin' : '/department';

  return (
    <Layout>
      <h1 className="text-2xl font-bold mb-6">Applications</h1>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, roll no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === f.value
                  ? 'bg-primary-600 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">No applications found</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const myClearance = isAdmin
              ? null
              : app.departmentClearances?.find(
                  (d) => d.department?._id === deptId || d.department === deptId
                );

            return (
              <Link
                key={app._id}
                to={`${basePath}/applications/${app._id}`}
                className="card block hover:border-primary-300 hover:shadow-md transition-all"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {app.student?.avatar && (
                        <img src={app.student.avatar} alt="" className="h-7 w-7 rounded-full" />
                      )}
                      <p className="font-semibold">{app.student?.name}</p>
                    </div>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {app.student?.studentInfo?.rollNumber} · {app.student?.studentInfo?.branch}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {app.applicationNumber} · {formatDate(app.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {myClearance && <StatusBadge status={myClearance.status} />}
                    {isAdmin && <StatusBadge status={app.overallStatus} />}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
