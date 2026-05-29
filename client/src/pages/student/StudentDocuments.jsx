import React, { useEffect, useState, useRef } from 'react';
import Layout from '../../components/Layout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Upload, Trash2, FileText, ExternalLink } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

export default function StudentDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [label, setLabel] = useState('');
  const fileRef = useRef();

  const fetchDocs = () => {
    api.get('/documents/my')
      .then((res) => setDocuments(res.data.documents))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchDocs(); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    const file = fileRef.current?.files[0];
    if (!file) return toast.error('Please select a file');
    if (!label.trim()) return toast.error('Please enter a document label');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('label', label);

    setUploading(true);
    try {
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Document uploaded successfully');
      setLabel('');
      fileRef.current.value = '';
      fetchDocs();
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this document?')) return;
    await api.delete(`/documents/${id}`);
    toast.success('Document deleted');
    setDocuments((prev) => prev.filter((d) => d._id !== id));
  };

  return (
    <Layout>
      <h1 className="text-2xl font-bold mb-6">My Documents</h1>

      {/* Upload form */}
      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-4">Upload New Document</h2>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Document Label
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Fee Receipt, Library Card"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              File (PDF, JPG, PNG — max 5MB)
            </label>
            <input
              type="file"
              ref={fileRef}
              accept=".pdf,.jpg,.jpeg,.png"
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
            />
          </div>
          <button type="submit" disabled={uploading} className="btn-primary flex items-center gap-2">
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : 'Upload Document'}
          </button>
        </form>
      </div>

      {/* Document list */}
      {loading ? (
        <LoadingSpinner />
      ) : documents.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No documents uploaded yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <div key={doc._id} className="card flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <FileText className="h-5 w-5 text-gray-500" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{doc.label}</p>
                  <p className="text-xs text-gray-400">{formatDate(doc.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <a
                  href={doc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 text-gray-400 hover:text-primary-600 transition-colors"
                  aria-label="View document"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  onClick={() => handleDelete(doc._id)}
                  className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                  aria-label="Delete document"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
