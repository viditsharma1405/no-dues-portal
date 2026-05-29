import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Building2, Users, Zap, Lock, ArrowRight } from 'lucide-react';

const LEVEL_LABELS = {
  1: { label: 'Level 1 — Independent',           color: 'bg-green-100 text-green-700 border-green-200' },
  2: { label: 'Level 2 — First-Tier Dependency',  color: 'bg-blue-100 text-blue-700 border-blue-200' },
  3: { label: 'Level 3 — Second-Tier Dependency', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  4: { label: 'Level 4 — Final Clearance',        color: 'bg-red-100 text-red-700 border-red-200' },
};

const LEVEL_BADGE = {
  1: 'bg-green-100 text-green-700',
  2: 'bg-blue-100 text-blue-700',
  3: 'bg-amber-100 text-amber-700',
  4: 'bg-red-100 text-red-700',
};

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [seeding, setSeeding]         = useState(false);

  const fetchDepts = () => {
    api.get('/departments')
      .then((res) => setDepartments(res.data.departments))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchDepts(); }, []);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await api.post('/admin/seed-departments');
      toast.success(res.data.message);
      fetchDepts();
    } finally {
      setSeeding(false);
    }
  };

  // Group departments by level
  const byLevel = [1, 2, 3, 4].map((lvl) => ({
    level: lvl,
    depts: departments.filter((d) => d.level === lvl),
  })).filter((g) => g.depts.length > 0);

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Departments</h1>
          <p className="text-sm text-gray-500 mt-0.5">Clearance hierarchy — departments unlock in order</p>
        </div>
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="btn-secondary flex items-center gap-2"
        >
          <Zap className="h-4 w-4" />
          {seeding ? 'Seeding...' : 'Seed Default Departments'}
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : departments.length === 0 ? (
        <div className="card text-center py-12">
          <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">No departments configured</p>
          <button onClick={handleSeed} className="btn-primary">
            Seed Default Departments
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {byLevel.map(({ level, depts }) => {
            const lvlMeta = LEVEL_LABELS[level];
            return (
              <div key={level}>
                {/* Level header */}
                <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold mb-4 ${lvlMeta.color}`}>
                  {level > 1 && <Lock className="h-3 w-3" />}
                  {lvlMeta.label}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {depts.map((dept) => (
                    <div key={dept._id} className="card hover:shadow-md transition-shadow">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-gray-900">{dept.name}</h3>
                            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${LEVEL_BADGE[dept.level]}`}>
                              L{dept.level}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 capitalize mt-0.5">{dept.type.replace(/_/g, ' ')}</p>
                        </div>
                        <span className={`badge flex-shrink-0 ${dept.isActive ? 'badge-approved' : 'badge-rejected'}`}>
                          {dept.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      {/* Depends on */}
                      {dept.dependsOn?.length > 0 && (
                        <div className="mb-3 p-2 bg-gray-50 rounded-lg border border-gray-100">
                          <p className="text-xs font-medium text-gray-500 mb-1.5 flex items-center gap-1">
                            <Lock className="h-3 w-3" /> Requires approval from:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {dept.dependsOn.map((dep) => (
                              <span
                                key={dep._id || dep}
                                className="inline-flex items-center gap-1 text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full"
                              >
                                <ArrowRight className="h-2.5 w-2.5 text-gray-400" />
                                {dep.name || dep}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Assigned staff */}
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 pt-2 border-t border-gray-100">
                        <Users className="h-3 w-3 flex-shrink-0" />
                        {dept.assignedStaff?.length > 0
                          ? dept.assignedStaff.map((s) => s.name).join(', ')
                          : <span className="text-gray-400 italic">No staff assigned</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
