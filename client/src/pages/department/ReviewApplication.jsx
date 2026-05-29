import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { formatDate } from '../../utils/helpers';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle, XCircle, PauseCircle, Eye, FileText, AlertCircle, Lock } from 'lucide-react';

// Inline review panel used for both dept-staff and admin per-dept rows
function ReviewPanel({ applicationId, departmentId, currentStatus, onUpdated }) {
  const [remarks, setRemarks]     = useState('');
  const [remarksError, setRemarksError] = useState('');
  const [submitting, setSubmitting] = useState(null); // 'approved'|'rejected'|'resubmit'

  const requiresRemarks = (action) => ['rejected', 'resubmit'].includes(action);

  const handleAction = async (action) => {
    // Validate remarks for reject / hold
    if (requiresRemarks(action) && !remarks.trim()) {
      setRemarksError(
        action === 'rejected'
          ? 'Please provide a reason for rejection before submitting.'
          : 'Please explain what needs to be resubmitted.'
      );
      return;
    }
    setRemarksError('');
    setSubmitting(action);
    try {
      const res = await api.patch(
        `/applications/${applicationId}/clearance/${departmentId}`,
        { status: action, remarks: remarks.trim() }
      );
      toast.success(
        action === 'approved' ? 'Clearance approved' :
        action === 'rejected' ? 'Clearance rejected' :
        'Sent back for resubmission'
      );
      setRemarks('');
      onUpdated(res.data.application);
    } finally {
      setSubmitting(null);
    }
  };

  if (!['pending', 'under_review', 'resubmit'].includes(currentStatus)) return null;

  return (
    <div className="space-y-3">
      {/* Remarks field */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Remarks
          <span className="ml-1 text-xs text-gray-400 font-normal">
            (required for Reject / Hold)
          </span>
        </label>
        <textarea
          value={remarks}
          onChange={(e) => { setRemarks(e.target.value); setRemarksError(''); }}
          rows={3}
          placeholder="Add remarks, reason for rejection, or what needs to be corrected..."
          className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors ${
            remarksError
              ? 'border-red-400 focus:ring-red-300 bg-red-50'
              : 'border-gray-300 focus:ring-primary-500'
          }`}
        />
        {remarksError && (
          <div className="flex items-center gap-1.5 mt-1.5 text-red-600 text-xs">
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
            {remarksError}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => handleAction('approved')}
          disabled={!!submitting}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
        >
          {submitting === 'approved'
            ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            : <CheckCircle className="h-4 w-4" />}
          Approve
        </button>

        <button
          onClick={() => handleAction('resubmit')}
          disabled={!!submitting}
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          title="Put on hold — student must resubmit"
        >
          {submitting === 'resubmit'
            ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            : <PauseCircle className="h-4 w-4" />}
          Hold / Resubmit
          {!remarks.trim() && (
            <span className="ml-1 text-xs bg-amber-400/40 px-1 rounded">remarks required</span>
          )}
        </button>

        <button
          onClick={() => handleAction('rejected')}
          disabled={!!submitting}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          title="Reject — student will need to reapply"
        >
          {submitting === 'rejected'
            ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            : <XCircle className="h-4 w-4" />}
          Reject
          {!remarks.trim() && (
            <span className="ml-1 text-xs bg-red-400/40 px-1 rounded">remarks required</span>
          )}
        </button>
      </div>

      {/* Contextual hint */}
      <p className="text-xs text-gray-400">
        <strong>Hold / Resubmit</strong> — student can upload corrected documents and the application stays active.
        &nbsp;<strong>Reject</strong> — student must start a new application entirely.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function ReviewApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);

  const deptId  = user?.departmentInfo?.departmentId?._id || user?.departmentInfo?.departmentId;
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    api.get(`/applications/${id}`)
      .then((res) => setApplication(res.data.application))
      .finally(() => setLoading(false));
  }, [id]);

  const myClearance = isAdmin
    ? null
    : application?.departmentClearances?.find(
        (dc) => dc.department?._id === deptId || dc.department === deptId
      );

  if (loading) return <Layout><LoadingSpinner /></Layout>;
  if (!application) return <Layout><p className="text-center text-gray-500">Application not found</p></Layout>;

  const student = application.student;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {/* ── Student info ── */}
        <div className="card mb-6">
          <div className="flex items-start gap-4">
            {student?.avatar && (
              <img src={student.avatar} alt={student.name} className="h-14 w-14 rounded-full" />
            )}
            <div className="flex-1">
              <h1 className="text-xl font-bold">{student?.name}</h1>
              <p className="text-sm text-gray-500">{student?.email}</p>
              <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-600">
                <span>ID: <span className="font-mono">{student?.userId || 'N/A'}</span></span>
                <span>Roll: {student?.studentInfo?.rollNumber || 'N/A'}</span>
                <span>Branch: {student?.studentInfo?.branch || 'N/A'}</span>
                <span>Batch: {student?.studentInfo?.batch || 'N/A'}</span>
              </div>
            </div>
            <StatusBadge status={application.overallStatus} />
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 text-sm text-gray-500 flex flex-wrap gap-2">
            <span className="font-mono">{application.applicationNumber}</span>
            <span>·</span>
            <span>{application.reason}</span>
            <span>·</span>
            <span>{formatDate(application.submittedAt)}</span>
          </div>
        </div>

        {/* ── Centralised documents ── */}
        {application.centralDocuments?.length > 0 ? (
          <div className="card mb-6">
            <h2 className="text-lg font-semibold mb-3">Student Documents</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {application.centralDocuments.map((doc) => (
                <a
                  key={doc.key}
                  href={doc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-colors group"
                >
                  <FileText className="h-4 w-4 text-gray-400 group-hover:text-primary-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-700 truncate">{doc.label}</p>
                    <p className="text-xs text-gray-400">{formatDate(doc.uploadedAt)}</p>
                  </div>
                  <Eye className="h-4 w-4 text-gray-300 group-hover:text-primary-500 ml-auto flex-shrink-0" />
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div className="card mb-6 flex items-center gap-2 text-amber-700 bg-amber-50 border-amber-200">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <p className="text-sm">Student has not uploaded any documents yet.</p>
          </div>
        )}

        {/* ── My department review (dept staff only) ── */}
        {!isAdmin && myClearance && (
          <div className="card mb-6">
            <h2 className="text-lg font-semibold mb-4">Your Department Review</h2>

            {/* Locked — prerequisites not yet approved */}
            {!myClearance.isUnlocked ? (
              <div className="flex items-center gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg text-gray-500">
                <Lock className="h-5 w-5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-sm text-gray-700">Waiting for prerequisites</p>
                  <p className="text-xs mt-0.5">This department cannot be reviewed until all prerequisite departments have approved the application.</p>
                </div>
              </div>
            ) : !['pending', 'under_review', 'resubmit'].includes(myClearance.status) ? (
              /* Already reviewed — show result */
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={myClearance.status} />
                  {myClearance.reviewedBy && (
                    <span className="text-xs text-gray-400">
                      by {myClearance.reviewedBy.name} · {formatDate(myClearance.reviewedAt)}
                    </span>
                  )}
                </div>
                {myClearance.remarks && (
                  <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700 border border-gray-200">
                    <p className="font-medium text-xs text-gray-500 mb-1">Remarks</p>
                    {myClearance.remarks}
                  </div>
                )}
              </div>
            ) : (
              <ReviewPanel
                applicationId={id}
                departmentId={deptId}
                currentStatus={myClearance.status}
                onUpdated={setApplication}
              />
            )}
          </div>
        )}

        {/* ── All department clearances ── */}
        <h2 className="text-lg font-semibold mb-3">All Department Clearances</h2>
        <div className="space-y-3">
          {application.departmentClearances?.filter((dc) => dc.department?.name).map((dc) => (
            <div key={dc._id} className={`card ${!dc.isUnlocked ? 'opacity-60 bg-gray-50' : ''}`}>
              {/* Header row */}
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    {!dc.isUnlocked && <Lock className="h-3.5 w-3.5 text-gray-400" />}
                    <p className="font-medium text-sm">{dc.department?.name}</p>
                    {dc.department?.level && (
                      <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                        L{dc.department.level}
                      </span>
                    )}
                  </div>
                  {dc.reviewedBy && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      by {dc.reviewedBy.name} · {formatDate(dc.reviewedAt)}
                    </p>
                  )}
                </div>
                {dc.isUnlocked
                  ? <StatusBadge status={dc.status} />
                  : <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Locked</span>
                }
              </div>

              {/* Remarks (read-only display) */}
              {dc.remarks && (
                <div className="bg-gray-50 rounded-lg p-2.5 text-sm text-gray-700 border border-gray-100 mb-3">
                  <p className="font-medium text-xs text-gray-400 mb-0.5">Remarks</p>
                  {dc.remarks}
                </div>
              )}

              {/* Admin inline review panel per department — only if unlocked */}
              {isAdmin && dc.isUnlocked && (
                <ReviewPanel
                  applicationId={id}
                  departmentId={dc.department?._id}
                  currentStatus={dc.status}
                  onUpdated={setApplication}
                />
              )}
              {isAdmin && !dc.isUnlocked && (
                <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                  <Lock className="h-3 w-3" /> Prerequisites not yet approved
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
