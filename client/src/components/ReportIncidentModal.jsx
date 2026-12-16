import React, { useState } from 'react';
import api from '../services/api';
import Button from './common/Button';
import { AlertTriangle, Upload, X } from 'lucide-react';

const CATEGORIES = [
  { value: 'SPACE_UNAVAILABLE', label: 'Parking space unavailable despite confirmation' },
  { value: 'VEHICLE_DAMAGE', label: 'Vehicle damage or property issue' },
  { value: 'UNAUTHORIZED_ACCESS', label: 'Unauthorized access or blocked entry' },
  { value: 'MISLEADING_LISTING', label: 'Misleading listing details or amenities' },
  { value: 'SAFETY_CONCERN', label: 'Safety or security concern' },
  { value: 'PAYMENT_DISPUTE', label: 'Payment or pricing dispute' },
  { value: 'HOST_CONDUCT', label: 'Host conduct issue' },
  { value: 'FINDER_CONDUCT', label: 'Driver conduct issue' },
  { value: 'OTHER', label: 'Other parking-related issue' },
];

export const ReportIncidentModal = ({ isOpen, onClose, booking, onReportSubmitted }) => {
  const [category, setCategory] = useState('SPACE_UNAVAILABLE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please provide at least 10 characters in the description.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('type', 'INCIDENT');
      formData.append('category', category);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      if (booking?._id) {
        formData.append('bookingId', booking._id);
      }

      if (files.length > 0) {
        for (let i = 0; i < files.length; i++) {
          formData.append('evidence', files[i]);
        }
      }

      const res = await api.post('/complaints', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (onReportSubmitted) {
        onReportSubmitted(res.data.complaint);
      }
      onClose();
    } catch (err) {
      setError(err.customMessage || err.response?.data?.message || 'Failed to submit incident report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-content-primary/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-white border border-surface-border rounded-3xl p-6 sm:p-7 shadow-elevated space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Report Safety Incident or Dispute
          </h3>
          <button
            onClick={onClose}
            className="text-content-secondary hover:text-content-primary p-1 rounded-lg hover:bg-surface-secondary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-content-secondary">
          Reports are handled by platform administrators. Uploaded photo evidence is stored privately and securely in Cloudinary.
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-content-primary font-semibold mb-1">Issue Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-surface-secondary border border-surface-border text-content-primary text-xs focus:outline-none focus:border-brand-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-content-primary font-semibold mb-1">Brief Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Blocked entry gate with no host response"
              className="w-full p-2.5 rounded-xl bg-surface-secondary border border-surface-border text-content-primary text-xs focus:outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-content-primary font-semibold mb-1">Incident Description *</label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State what occurred, timeline of events, and any communication with the counterparty..."
              className="w-full p-2.5 rounded-xl bg-surface-secondary border border-surface-border text-content-primary text-xs focus:outline-none focus:border-brand-500 focus:bg-white resize-none"
            />
          </div>

          <div>
            <label className="block text-content-primary font-semibold mb-1">
              Attach Supporting Evidence (Max 3 files, 10MB each)
            </label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="block w-full text-xs text-content-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-surface-secondary file:text-brand-600 hover:file:bg-brand-50"
            />
            {files.length > 0 && (
              <span className="text-[11px] text-brand-600 font-semibold block mt-1">
                ✓ {files.length} file(s) staged for secure upload
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={loading}>
              Submit Incident Report
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportIncidentModal;
