import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Upload, CheckCircle, FileText, AlertCircle, Ban, ExternalLink } from 'lucide-react';

const MANDATORY_DOCS = [
  { key: 'rfid_card',     label: 'RFID',                              required: true  },
  { key: 'cheque_book',   label: 'Cancelled Cheque / Passbook Photo', required: true  },
  { key: 'offer_letter',  label: 'Offer Letter',                      required: false },
];

export default function NewApplication() {
  const navigate = useNavigate();
  const [checkLoading, setCheckLoading]   = useState(true);  // checking eligibility
  const [blockReason, setBlockReason]     = useState(null);  // null | 'active' | 'approved' | 'batch_not_set' | 'batch_not_eligible'
  const [blockedAppId, setBlockedAppId]   = useState(null);
  const [blockMeta, setBlockMeta]         = useState(null);  // { passingYear, allowedYears }
  const [reason, setReason]               = useState('Graduation / Course Completion');
  const [submitting, setSubmitting]       = useState(false);
  const [application, setApplication]     = useState(null);
  const [uploads, setUploads]             = useState({});
  const fileRefs = useRef({});

  // ── Check eligibility before showing the form ────────────────────────────
  useEffect(() => {
    api.get('/applications/my')
      .then((res) => {
        const apps = res.data.applications || [];
        const approved = apps.find((a) => a.overallStatus === 'approved' || a.isFullyCleared);
        const active   = apps.find((a) => !['approved', 'rejected'].includes(a.overallStatus));

        if (approved) {
          setBlockReason('approved');
          setBlockedAppId(approved._id);
        } else if (active) {
          setBlockReason('active');
          setBlockedAppId(active._id);
        }
      })
      .finally(() => setCheckLoading(false));
  }, []);

  // ── Step 1: create the application ──────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/applications', { reason });
      setApplication(res.data.application);
      toast.success('Application created! Now upload your documents.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Step 2: upload each document ────────────────────────────────────────
  const handleFileChange = (key, file) => {
    if (!file) return;
    setUploads((prev) => ({ ...prev, [key]: { file, uploading: false, done: false } }));
  };

  const handleUpload = async (key) => {
    const entry = uploads[key];
    if (!entry?.file) return toast.error('Select a file first');

    setUploads((prev) => ({ ...prev, [key]: { ...prev[key], uploading: true } }));
    try {
      const formData = new FormData();
      formData.append('file', entry.file);
      formData.append('key', key);

      const res = await api.post(`/applications/${application._id}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const uploaded = res.data.centralDocuments.find((d) => d.key === key);
      setUploads((prev) => ({
        ...prev,
        [key]: { ...prev[key], uploading: false, done: true, url: uploaded?.fileUrl },
      }));
      toast.success(`${MANDATORY_DOCS.find((d) => d.key === key)?.label} uploaded`);
    } catch (_) {
      setUploads((prev) => ({ ...prev, [key]: { ...prev[key], uploading: false } }));
    }
  };

  const requiredKeys    = MANDATORY_DOCS.filter((d) => d.required).map((d) => d.key);
  const allRequiredDone = requiredKeys.every((k) => uploads[k]?.done);

  // ── Render ───────────────────────────────────────────────────────────────
  if (checkLoading) return <Layout><LoadingSpinner /></Layout>;

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {/* ── Blocked: already approved ── */}
        {blockReason === 'approved' && (
          <div className="card border-green-200 bg-green-50">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-green-900">No Dues Already Approved</h2>
                <p className="text-sm text-green-700 mt-1">
                  Your no dues clearance has been fully approved by all departments. You cannot submit another application.
                </p>
                <Link
                  to={`/student/applications/${blockedAppId}`}
                  className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium text-green-700 hover:text-green-900 underline"
                >
                  <ExternalLink className="h-4 w-4" />
                  View approved application & download certificate
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ── Blocked: active application in progress ── */}
        {blockReason === 'active' && (
          <div className="card border-amber-200 bg-amber-50">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <Ban className="h-6 w-6 text-amber-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-amber-900">Application Already In Progress</h2>
                <p className="text-sm text-amber-700 mt-1">
                  You already have an active no dues application being reviewed by departments. You cannot submit a new one until it is fully rejected.
                </p>
                <Link
                  to={`/student/applications/${blockedAppId}`}
                  className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium text-amber-700 hover:text-amber-900 underline"
                >
                  <ExternalLink className="h-4 w-4" />
                  View your current application
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 1: reason (only if not blocked and no application created yet) ── */}
        {!blockReason && !application && (
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                <FileText className="h-5 w-5 text-primary-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Apply for No Dues</h1>
                <p className="text-sm text-gray-500">Step 1 of 2 — Select reason</p>
              </div>
            </div>

            <form onSubmit={handleCreate} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason for No Dues
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option>Graduation / Course Completion</option>
                  <option>Transfer Certificate</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="bg-blue-50 rounded-lg p-4 text-sm text-blue-700 space-y-1">
                <p className="font-medium">What happens next?</p>
                <ul className="list-disc list-inside text-blue-600 space-y-0.5">
                  <li>Upload mandatory documents (RFID, cheque, ID card, fee receipt)</li>
                  <li>Your application is sent to all departments simultaneously</li>
                  <li>Departments review and approve/reject based on your documents</li>
                  <li>Download your certificate once all departments clear you</li>
                </ul>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                <AlertCircle className="h-4 w-4 inline mr-1.5 mb-0.5" />
                <strong>Note:</strong> You can only have one active application at a time. Once submitted, you cannot apply again unless this application is rejected.
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Creating...' : 'Continue to Document Upload →'}
              </button>
            </form>
          </div>
        )}

        {/* ── Step 2: document upload ── */}
        {!blockReason && application && (
          <div className="card">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                <Upload className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Upload Documents</h1>
                <p className="text-sm text-gray-500">
                  Step 2 of 2 — Application{' '}
                  <span className="font-mono">{application.applicationNumber}</span>
                </p>
              </div>
            </div>

            <p className="text-sm text-gray-500 mb-6">
              These documents are shared with all departments. Upload once, reviewed by all.
            </p>

            <div className="space-y-4">
              {MANDATORY_DOCS.map((doc) => {
                const entry      = uploads[doc.key];
                const isDone     = entry?.done;
                const isUploading = entry?.uploading;

                return (
                  <div
                    key={doc.key}
                    className={`border rounded-xl p-4 transition-colors ${
                      isDone ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {isDone
                          ? <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                          : <FileText className="h-5 w-5 text-gray-400 flex-shrink-0" />}
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {doc.label}
                            {doc.required && (
                              <span className="ml-1 text-red-500 text-xs">*required</span>
                            )}
                          </p>
                          {isDone && (
                            <a
                              href={entry.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-green-600 hover:underline"
                            >
                              View uploaded file
                            </a>
                          )}
                        </div>
                      </div>

                      {!isDone && (
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <label className="cursor-pointer">
                            <span className="btn-secondary text-xs py-1.5 px-3">
                              {entry?.file ? 'Change' : 'Choose file'}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="hidden"
                              ref={(el) => (fileRefs.current[doc.key] = el)}
                              onChange={(e) => handleFileChange(doc.key, e.target.files[0])}
                            />
                          </label>
                          {entry?.file && (
                            <button
                              onClick={() => handleUpload(doc.key)}
                              disabled={isUploading}
                              className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
                            >
                              {isUploading
                                ? <div className="h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                : <Upload className="h-3 w-3" />}
                              {isUploading ? 'Uploading...' : 'Upload'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {entry?.file && !isDone && (
                      <p className="text-xs text-gray-400 mt-2 ml-7">
                        Selected: {entry.file.name}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100">
              {!allRequiredDone && (
                <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 rounded-lg p-3 mb-4">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  Upload all required documents (marked *) to activate your application.
                </div>
              )}
              <button
                onClick={() => navigate(`/student/applications/${application._id}`)}
                className={allRequiredDone ? 'btn-primary w-full' : 'btn-secondary w-full'}
              >
                {allRequiredDone ? 'View Application →' : 'Skip for now (upload later)'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
