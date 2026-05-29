import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../utils/api';
import { formatDate } from '../../utils/helpers';
import { Plus, FileText } from 'lucide-react';

export default function StudentApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/applications/my')
      .then((res) => setApplications(res.data.applications))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Applications</h1>
        <Link to="/student/applications/new" className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> New Application
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : applications.length === 0 ? (
        <div className="card text-center py-16">
          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">No applications found</p>
          <Link to="/student/applications/new" className="btn-primary">
            Apply for No Dues
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const cleared = app.departmentClearances?.filter((d) => d.status === 'approved').length || 0;
            const total = app.departmentClearances?.length || 0;

            return (
              <Link
                key={app._id}
                to={`/student/applications/${app._id}`}
                className="card block hover:border-primary-300 hover:shadow-md transition-all"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm text-gray-500">{app.applicationNumber}</p>
                    <p className="font-semibold text-gray-900 mt-0.5">{app.reason}</p>
                    <p className="text-sm text-gray-400 mt-1">{formatDate(app.createdAt)}</p>
                  </div>
                  <StatusBadge status={app.overallStatus} />
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Department clearances</span>
                    <span>{cleared}/{total} cleared</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full transition-all"
                      style={{ width: total > 0 ? `${(cleared / total) * 100}%` : '0%' }}
                    />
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
