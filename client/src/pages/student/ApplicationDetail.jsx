import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../utils/api';
import { formatDate } from '../../utils/helpers';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Download, CheckCircle, FileText,
  ExternalLink, AlertCircle, XCircle, RefreshCw, X, Lock,
} from 'lucide-react';

const MANDATORY_DOCS = [
  { key: 'rfid_card',     label: 'RFID',                              required: true  },
  { key: 'cheque_book',   label: 'Cancelled Cheque / Passbook Photo', required: true  },
  { key: 'offer_letter',  label: 'Offer Letter',                      required: false },
];

// ── Reapply confirmation modal ────────────────────────────────────────────────
function ReapplyModal({ application, onConfirm, onCancel, loading }) {
  const rejectedDepts = application.departmentClearances
    .filter((dc) => dc.status === 'rejected');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <RefreshCw className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Reapply for No Dues?</h2>
              <p className="text-sm text-gray-500">This will delete your current application</p>
            </div>
          </div>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* What gets deleted */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
          <p className="text-sm font-medium text-red-800 mb-2">The following will be permanently deleted:</p>
          <ul className="text-sm text-red-700 space-y-1">
            <li>• Application <span className="font-mono">{application.applicationNumber}</span></li>
            <li>• All uploaded documents ({application.centralDocuments?.length || 0} files)</li>
            <li>• All department review history</li>
          </ul>
        </div>

        {/* Rejected departments */}
        {rejectedDepts.length > 0 && (
          <div className="mb-4">
            <p className="text-sm font-medium text-gray-700 mb-2">Rejected by:</p>
            <div className="space-y-2">
              {rejectedDepts.map((dc) => (
                <div key={dc._id} className="bg-gray-50 rounded-lg p-2.5 border border-gray-200">
                  <p className="text-sm font-medium text-gray-800">{dc.department?.name}</p>
                  {dc.remarks && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      <span className="font-medium">Reason:</span> {dc.remarks}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-sm text-gray-600 mb-5">
          A fresh application will be created and sent to all departments. You will need to re-upload all documents.
        </p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="btn-secondary flex-1"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading
              ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              : <RefreshCw className="h-4 w-4" />}
            {loading ? 'Processing...' : 'Yes, Delete & Reapply'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading]         = useState(true);
  const [certLoading, setCertLoading] = useState(false);
  const [uploading, setUploading]     = useState(null);
  const [showReapply, setShowReapply] = useState(false);
  const [reapplying, setReapplying]   = useState(false);
  const fileRefs = useRef({});

  const fetchApp = () =>
    api.get(`/applications/${id}`).then((res) => setApplication(res.data.application));

  useEffect(() => { fetchApp().finally(() => setLoading(false)); }, [id]);

  const handleDownloadCert = async () => {
    setCertLoading(true);
    try {
      const token   = localStorage.getItem('token');
      const apiBase = import.meta.env.VITE_API_URL || '';
      const response = await fetch(`${apiBase}/api/certificates/${id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed');
      const blob = await response.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `NoDues_${application.applicationNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Certificate downloaded');
    } catch {
      toast.error('Download failed. Try again.');
    } finally {
      setCertLoading(false);
    }
  };

  const handleUpload = async (key, file) => {
    if (!file) return;
    setUploading(key);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('key', key);
      await api.post(`/applications/${id}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Document uploaded');
      await fetchApp();
    } finally {
      setUploading(null);
    }
  };

  const handleReapply = async () => {
    setReapplying(true);
    try {
      const res = await api.post(`/applications/${id}/reapply`, {
        reason: application.reason,
      });
      toast.success('New application created. Please upload your documents.');
      navigate(`/student/applications/${res.data.application._id}`);
    } finally {
      setReapplying(false);
      setShowReapply(false);
    }
  };

  if (loading) return <Layout><LoadingSpinner /></Layout>;
  if (!application) return <Layout><p className="text-center text-gray-500">Application not found</p></Layout>;

  const uploadedMap = Object.fromEntries(
    (application.centralDocuments || []).map((d) => [d.key, d])
  );
  const requiredKeys = MANDATORY_DOCS.filter((d) => d.required).map((d) => d.key);
  const allRequiredUploaded = requiredKeys.every((k) => uploadedMap[k]);
  const isRejected = application.overallStatus === 'rejected';
  const isApproved = application.isFullyCleared;

  // Determine if any dept is on hold (resubmit) — show a hint
  const onHoldDepts = application.departmentClearances?.filter((dc) => dc.status === 'resubmit') || [];
  const rejectedDepts = application.departmentClearances?.filter((dc) => dc.status === 'rejected') || [];

  return (
    <>
      {showReapply && (
        <ReapplyModal
          application={application}
          onConfirm={handleReapply}
          onCancel={() => setShowReapply(false)}
          loading={reapplying}
        />
      )}

      <Layout>
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {/* ── Rejection banner with Reapply CTA ── */}
          {isRejected && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-red-800">Application Rejected</p>
                  <p className="text-sm text-red-700 mt-0.5">
                    One or more departments have rejected your application. Review the remarks below,
                    then start a fresh application.
                  </p>
                  {rejectedDepts.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {rejectedDepts.map((dc) => (
                        <li key={dc._id} className="text-sm text-red-700">
                          <span className="font-medium">{dc.department?.name}:</span>{' '}
                          {dc.remarks || 'No reason provided'}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <button
                onClick={() => setShowReapply(true)}
                className="mt-4 w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                Delete & Reapply
              </button>
            </div>
          )}

          {/* ── Hold / resubmit notice ── */}
          {!isRejected && onHoldDepts.length > 0 && (
            <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-800">Action Required</p>
                  <p className="text-sm text-amber-700 mt-0.5">
                    The following departments have put your application on hold and need corrections:
                  </p>
                  <ul className="mt-2 space-y-1">
                    {onHoldDepts.map((dc) => (
                      <li key={dc._id} className="text-sm text-amber-800">
                        <span className="font-medium">{dc.department?.name}:</span>{' '}
                        {dc.remarks || 'Please resubmit your documents'}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-amber-600 mt-2">
                    Replace the relevant documents below and they will be notified automatically.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── Header card ── */}
          <div className="card mb-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-mono text-gray-500">{application.applicationNumber}</p>
                <h1 className="text-xl font-bold mt-1">{application.reason}</h1>
                <p className="text-sm text-gray-400 mt-1">Submitted: {formatDate(application.submittedAt)}</p>
              </div>
              <StatusBadge status={application.overallStatus} />
            </div>

            {isApproved && (
              <div className="mt-4 p-3 bg-green-50 rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="text-sm text-green-700 font-medium">All departments cleared!</span>
                </div>
                <button
                  onClick={handleDownloadCert}
                  disabled={certLoading}
                  className="flex items-center gap-1 text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  {certLoading ? 'Generating...' : 'Download Certificate'}
                </button>
              </div>
            )}
          </div>

          {/* ── Centralised Documents ── */}
          {!isRejected && (
            <div className="card mb-6">
              <h2 className="text-lg font-semibold mb-1">Submitted Documents</h2>
              <p className="text-sm text-gray-500 mb-4">
                Shared with all departments. Upload once, visible to everyone.
              </p>

              {!allRequiredUploaded && (
                <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 rounded-lg p-3 mb-4">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  Upload all required documents (*) to activate department reviews.
                </div>
              )}

              <div className="space-y-3">
                {MANDATORY_DOCS.map((doc) => {
                  const uploaded   = uploadedMap[doc.key];
                  const isUploading = uploading === doc.key;

                  return (
                    <div
                      key={doc.key}
                      className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${
                        uploaded ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {uploaded
                          ? <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                          : <FileText className="h-4 w-4 text-gray-400 flex-shrink-0" />}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">
                            {doc.label}
                            {doc.required && <span className="ml-1 text-red-400 text-xs">*</span>}
                          </p>
                          {uploaded && (
                            <p className="text-xs text-gray-400">{formatDate(uploaded.uploadedAt)}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {uploaded && (
                          <a
                            href={uploaded.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-gray-400 hover:text-primary-600 transition-colors"
                            aria-label="View document"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                        {!isApproved && (
                          <label className="cursor-pointer">
                            <span className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
                              isUploading
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200'
                                : uploaded
                                ? 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                                : 'bg-primary-600 border-primary-600 text-white hover:bg-primary-700'
                            }`}>
                              {isUploading ? (
                                <span className="flex items-center gap-1">
                                  <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
                                  Uploading
                                </span>
                              ) : uploaded ? 'Replace' : 'Upload'}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="hidden"
                              disabled={isUploading}
                              ref={(el) => (fileRefs.current[doc.key] = el)}
                              onChange={(e) => handleUpload(doc.key, e.target.files[0])}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Department Clearances ── */}
          <h2 className="text-lg font-semibold mb-3">Department Clearances</h2>
          <div className="space-y-3">
            {application.departmentClearances?.filter((dc) => dc.department?.name).map((dc) => (
              <div
                key={dc._id}
                className={`card py-3 ${
                  !dc.isUnlocked
                    ? 'border-gray-200 bg-gray-50 opacity-60'
                    : dc.status === 'rejected' ? 'border-red-200 bg-red-50' :
                      dc.status === 'resubmit' ? 'border-amber-200 bg-amber-50' :
                      dc.status === 'approved' ? 'border-green-200 bg-green-50' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {!dc.isUnlocked && <Lock className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />}
                      <p className="font-medium text-sm">{dc.department?.name}</p>
                      {dc.isUnlocked
                        ? <StatusBadge status={dc.status} />
                        : <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Waiting for prerequisites</span>
                      }
                    </div>
                    {dc.remarks && (
                      <div className={`text-sm rounded-lg p-2.5 mt-1 border ${
                        dc.status === 'rejected'
                          ? 'bg-red-100 border-red-200 text-red-800'
                          : dc.status === 'resubmit'
                          ? 'bg-amber-100 border-amber-200 text-amber-800'
                          : 'bg-gray-50 border-gray-200 text-gray-700'
                      }`}>
                        <p className="font-medium text-xs mb-0.5 opacity-70">Remarks from department</p>
                        {dc.remarks}
                      </div>
                    )}
                    {dc.reviewedBy && (
                      <p className="text-xs text-gray-400 mt-1">
                        Reviewed by {dc.reviewedBy.name} · {formatDate(dc.reviewedAt)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Layout>
    </>
  );
}
