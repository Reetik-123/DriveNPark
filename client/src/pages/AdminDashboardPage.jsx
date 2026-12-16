import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getListingCoverPhoto, handleImageError } from '../utils/imageHelper';
import {
  Shield,
  FileCheck,
  Building,
  Users,
  CreditCard,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  FileText,
  Clock,
  Send,
  RefreshCw,
  SlidersHorizontal,
  ShieldCheck,
  Car,
  User,
  ArrowRight,
  TrendingUp,
  BarChart3,
  X,
  Check,
} from 'lucide-react';

export const AdminDashboardPage = () => {
  const { currentUser } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const outletContext = useOutletContext() || {};
  const [localTab, setLocalTab] = useState('overview');
  const activeTab = outletContext.activeTab || localTab;
  const setActiveTab = outletContext.setActiveTab || setLocalTab;

  // Metric stats
  const [metrics, setMetrics] = useState({
    pendingDocs: 0,
    pendingListings: 0,
    openComplaints: 0,
    pendingAppeals: 0,
    totalPayments: 0,
    totalAuditLogs: 0,
  });

  // Tab 1: Documents & Provider Verification State
  const [documents, setDocuments] = useState([]);
  const [filterDocStatus, setFilterDocStatus] = useState('PENDING');
  const [docRejectionReasons, setDocRejectionReasons] = useState({});
  const [aiDocLoading, setAiDocLoading] = useState({});
  const [directProviderId, setDirectProviderId] = useState('');
  const [directProviderStatus, setDirectProviderStatus] = useState('VERIFIED');

  // Tab 2: Listings Moderation State
  const [pendingListings, setPendingListings] = useState([]);
  const [listingRejectReasons, setListingRejectReasons] = useState({});
  const [suspendListingId, setSuspendListingId] = useState('');
  const [suspendListingReason, setSuspendListingReason] = useState('');

  // Tab 3: Users Moderation State
  const [targetUserId, setTargetUserId] = useState('');
  const [userSuspensionReason, setUserSuspensionReason] = useState('');

  // Tab 4: Payments & Refunds State
  const [payments, setPayments] = useState([]);
  const [refundReason, setRefundReason] = useState({});

  // Tab 5: Complaints State
  const [complaints, setComplaints] = useState([]);
  const [complaintStatusFilter, setComplaintStatusFilter] = useState('');
  const [complaintCategoryFilter, setComplaintCategoryFilter] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [investigationNote, setInvestigationNote] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [complaintRejectReason, setComplaintRejectReason] = useState('');
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);

  // Tab 6: Appeals State
  const [appeals, setAppeals] = useState([]);
  const [appealDecisions, setAppealDecisions] = useState({});

  // Tab 7: Audit Logs State
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Overview metrics loader
  const loadMetrics = async () => {
    try {
      const [docsRes, listRes, compRes, appRes, payRes, auditRes] = await Promise.all([
        api.get('/admin/documents/pending').catch(() => ({ data: { documents: [] } })),
        api.get('/admin/listings/pending').catch(() => ({ data: { listings: [] } })),
        api.get('/admin/complaints?status=OPEN').catch(() => ({ data: { complaints: [] } })),
        api.get('/admin/appeals?status=PENDING').catch(() => ({ data: { appeals: [] } })),
        api.get('/admin/payments').catch(() => ({ data: { payments: [] } })),
        api.get('/admin/moderation/audit-logs').catch(() => ({ data: { logs: [] } })),
      ]);

      setMetrics({
        pendingDocs: docsRes.data.documents?.length || 0,
        pendingListings: listRes.data.listings?.length || 0,
        openComplaints: compRes.data.complaints?.length || 0,
        pendingAppeals: appRes.data.appeals?.length || 0,
        totalPayments: payRes.data.payments?.length || 0,
        totalAuditLogs: auditRes.data.logs?.length || 0,
      });

      if (auditRes.data.logs) {
        setAuditLogs(auditRes.data.logs);
      }
    } catch (err) {
      console.warn('Unable to load admin metrics:', err);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  // Load active tab data
  useEffect(() => {
    if (activeTab === 'documents') loadDocuments();
    if (activeTab === 'listings') loadPendingListings();
    if (activeTab === 'payments') loadPayments();
    if (activeTab === 'complaints') loadComplaints();
    if (activeTab === 'appeals') loadAppeals();
    if (activeTab === 'audit') loadAuditLogs();
  }, [activeTab, filterDocStatus, complaintStatusFilter, complaintCategoryFilter]);

  // Documents
  const loadDocuments = async () => {
    setLoading(true);
    try {
      const endpoint =
        filterDocStatus === 'PENDING'
          ? '/admin/documents/pending'
          : `/admin/documents?status=${filterDocStatus}`;
      const res = await api.get(endpoint);
      setDocuments(res.data.documents || []);
    } catch (err) {
      toastError(err.customMessage || 'Failed to load documents.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewSignedDocument = async (docId) => {
    try {
      const res = await api.get(`/admin/documents/${docId}/access`);
      if (res.data.signedUrl) {
        window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      toastError(err.customMessage || 'Failed to generate signed document URL.');
    }
  };

  const handleApproveDocument = async (docId) => {
    try {
      await api.patch(`/admin/documents/${docId}/approve`, { note: 'Approved by administrator' });
      toastSuccess('Document approved.');
      loadDocuments();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to approve document.');
    }
  };

  const handleRejectDocument = async (docId) => {
    const reason = (docRejectionReasons[docId] || '').trim();
    if (reason.length < 3) {
      toastError('Please provide a rejection reason (min 3 chars).');
      return;
    }
    try {
      await api.patch(`/admin/documents/${docId}/reject`, { reason });
      toastSuccess('Document rejected.');
      loadDocuments();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to reject document.');
    }
  };

  const handleAnalyzeDocumentAI = async (docId) => {
    setAiDocLoading((prev) => ({ ...prev, [docId]: true }));
    try {
      const res = await api.post(`/admin/documents/${docId}/ai-analysis`);
      toastSuccess('AI Document Analysis complete!');
      setDocuments((prev) =>
        prev.map((d) => (d._id === docId ? { ...d, aiAnalysis: res.data.analysis } : d))
      );
    } catch (err) {
      toastError(err.customMessage || 'AI Document analysis failed.');
    } finally {
      setAiDocLoading((prev) => ({ ...prev, [docId]: false }));
    }
  };

  // Listings
  const loadPendingListings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/listings/pending');
      setPendingListings(res.data.listings || []);
    } catch (err) {
      toastError(err.customMessage || 'Failed to load listings.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyProviderProfile = async (providerId, verificationStatus = 'VERIFIED', note = '') => {
    try {
      await api.patch(`/admin/providers/${providerId}/verification`, {
        verificationStatus,
        verificationNote: note || (verificationStatus === 'VERIFIED' ? 'Verified by administrator review' : 'Rejected by administrator'),
      });
      toastSuccess(`Provider profile status set to ${verificationStatus}.`);
      loadDocuments();
      loadPendingListings();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to update provider verification status.');
    }
  };

  const handleDirectProviderVerification = async (e) => {
    e.preventDefault();
    if (!directProviderId.trim()) {
      toastError('Please enter a Provider Profile ID or User ID.');
      return;
    }
    try {
      await api.patch(`/admin/providers/${directProviderId.trim()}/verification`, {
        verificationStatus: directProviderStatus,
        verificationNote: `Updated via direct admin tool to ${directProviderStatus}`,
      });
      toastSuccess(`Provider status updated to ${directProviderStatus}.`);
      setDirectProviderId('');
      loadDocuments();
      loadPendingListings();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to update provider verification status.');
    }
  };

  const handleApproveListing = async (listingId) => {
    try {
      await api.patch(`/admin/listings/${listingId}/approve`);
      toastSuccess('Listing approved! (Note: verified host profile required for public search visibility.)');
      loadPendingListings();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to approve listing.');
    }
  };

  const handleRejectListing = async (listingId) => {
    const reason = (listingRejectReasons[listingId] || '').trim();
    if (reason.length < 5) {
      toastError('Please provide a rejection reason (min 5 chars).');
      return;
    }
    try {
      await api.patch(`/admin/listings/${listingId}/reject`, { reason });
      toastSuccess('Listing rejected.');
      loadPendingListings();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to reject listing.');
    }
  };

  const handleSuspendListing = async (e) => {
    e.preventDefault();
    if (!suspendListingId.trim() || suspendListingReason.trim().length < 5) {
      toastError('Please provide valid Listing ID and suspension reason.');
      return;
    }
    try {
      await api.patch(`/admin/listings/${suspendListingId.trim()}/suspend`, {
        reason: suspendListingReason.trim(),
      });
      toastSuccess('Listing suspended and hidden from marketplace.');
      setSuspendListingId('');
      setSuspendListingReason('');
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to suspend listing.');
    }
  };

  // Users
  const handleSuspendUser = async (e) => {
    e.preventDefault();
    if (!targetUserId.trim() || userSuspensionReason.trim().length < 5) {
      toastError('Please provide target User ID and reason.');
      return;
    }
    try {
      await api.patch(`/admin/users/${targetUserId.trim()}/suspend`, {
        reason: userSuspensionReason.trim(),
      });
      toastSuccess('User account deactivated/suspended.');
      setTargetUserId('');
      setUserSuspensionReason('');
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to suspend user.');
    }
  };

  const handleReinstateUser = async (userId) => {
    if (!userId) return;
    try {
      await api.patch(`/admin/users/${userId}/reinstate`, {
        reason: 'Reinstated by administrator review',
      });
      toastSuccess('User account reinstated.');
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to reinstate user.');
    }
  };

  // Payments
  const loadPayments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/payments');
      setPayments(res.data.payments || []);
    } catch (err) {
      toastError(err.customMessage || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  };

  const handleRefundPayment = async (paymentId) => {
    const reason = (refundReason[paymentId] || '').trim();
    if (reason.length < 5) {
      toastError('Please enter a documented refund reason (min 5 chars).');
      return;
    }
    try {
      await api.post(`/admin/payments/${paymentId}/refund`, { reason });
      toastSuccess('Simulated refund issued.');
      loadPayments();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to issue refund.');
    }
  };

  // Complaints
  const loadComplaints = async () => {
    setLoading(true);
    try {
      let q = [];
      if (complaintStatusFilter) q.push(`status=${complaintStatusFilter}`);
      if (complaintCategoryFilter) q.push(`category=${complaintCategoryFilter}`);
      const endpoint = `/admin/complaints${q.length ? `?${q.join('&')}` : ''}`;
      const res = await api.get(endpoint);
      setComplaints(res.data.complaints || []);
    } catch (err) {
      toastError(err.customMessage || 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async (complaintId) => {
    if (!investigationNote.trim()) return;
    try {
      await api.post(`/admin/complaints/${complaintId}/notes`, { note: investigationNote.trim() });
      toastSuccess('Investigation note recorded.');
      setInvestigationNote('');
      const detailRes = await api.get(`/admin/complaints/${complaintId}`);
      setSelectedComplaint(detailRes.data.complaint);
    } catch (err) {
      toastError(err.customMessage || 'Failed to record note.');
    }
  };

  const handleResolveComplaint = async (complaintId) => {
    if (resolutionNote.trim().length < 5) {
      toastError('Please enter an official resolution note.');
      return;
    }
    try {
      await api.patch(`/admin/complaints/${complaintId}/resolve`, {
        resolutionNote: resolutionNote.trim(),
      });
      toastSuccess('Complaint marked as RESOLVED.');
      setResolutionNote('');
      setSelectedComplaint(null);
      loadComplaints();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to resolve complaint.');
    }
  };

  const handleRejectComplaint = async (complaintId) => {
    if (complaintRejectReason.trim().length < 5) {
      toastError('Please enter a rejection reason.');
      return;
    }
    try {
      await api.patch(`/admin/complaints/${complaintId}/reject`, {
        rejectionReason: complaintRejectReason.trim(),
      });
      toastSuccess('Complaint marked as REJECTED.');
      setComplaintRejectReason('');
      setSelectedComplaint(null);
      loadComplaints();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to reject complaint.');
    }
  };

  const handleGenerateAiSummary = async (complaintId) => {
    setAiSummaryLoading(true);
    try {
      const res = await api.post(`/admin/complaints/${complaintId}/ai-summary`);
      toastSuccess('AI case summary generated!');
      setSelectedComplaint((prev) => ({ ...prev, aiSummary: res.data.summary }));
    } catch (err) {
      toastError(err.customMessage || 'Failed to generate AI summary.');
    } finally {
      setAiSummaryLoading(false);
    }
  };

  // Appeals
  const loadAppeals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/appeals');
      setAppeals(res.data.appeals || []);
    } catch (err) {
      toastError(err.customMessage || 'Failed to load appeals.');
    } finally {
      setLoading(false);
    }
  };

  const handleDecideAppeal = async (appealId, action, reinstateUser = false) => {
    const reviewNotes = (appealDecisions[appealId] || '').trim();
    if (reviewNotes.length < 5) {
      toastError('Please enter a review decision note (min 5 chars).');
      return;
    }
    try {
      await api.patch(`/admin/appeals/${appealId}/decide`, {
        decision: action,
        reason: reviewNotes,
        reinstateUser,
      });
      toastSuccess(`Appeal ${action.toLowerCase()}ed.`);
      loadAppeals();
      loadMetrics();
    } catch (err) {
      toastError(err.customMessage || 'Failed to process appeal.');
    }
  };

  // Audit Logs
  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/moderation/audit-logs');
      setAuditLogs(res.data.logs || []);
    } catch (err) {
      toastError(err.customMessage || 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-8 sm:py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 select-none">
      {/* =========================================================================
          TAB 1: OVERVIEW (Sheet 20)
      ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Dark OXI-Inspired Platform Control Center Hero */}
          <section className="bg-[#0A0A0A] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 lg:p-8 border border-white/10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <span className="eyebrow text-neutral-400 block">
                  ADMIN // PLATFORM CONTROL
                </span>
                <h1 className="display-page font-bold text-white">
                  Admin Dashboard.
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 max-w-xl">
                  Monitor platform activity, manage listings moderation, and review performance.
                </p>
              </div>

              <button
                type="button"
                onClick={loadMetrics}
                className="p-2.5 rounded-full border border-white/20 text-neutral-300 hover:text-white hover:bg-white/10 transition self-start sm:self-auto"
                title="Refresh Metrics"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* 4-Column Hairline Operational Metric Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/15 border-t border-white/15 pt-6 gap-y-5 sm:gap-y-0">
              <div
                onClick={() => setActiveTab('documents')}
                className="pr-4 cursor-pointer group"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400 block">
                  01 // Pending Docs
                </span>
                <div className="display-kpi font-bold text-white mt-2">{metrics.pendingDocs}</div>
                <span className="text-[11px] text-amber-400 font-semibold block mt-1 group-hover:underline">
                  Awaiting review →
                </span>
              </div>

              <div
                onClick={() => setActiveTab('listings')}
                className="sm:pl-6 pr-4 cursor-pointer group"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400 block">
                  02 // Pending Listings
                </span>
                <div className="display-kpi font-bold text-white mt-2">{metrics.pendingListings}</div>
                <span className="text-[11px] text-amber-400 font-semibold block mt-1 group-hover:underline">
                  Needs moderation →
                </span>
              </div>

              <div
                onClick={() => setActiveTab('complaints')}
                className="sm:pl-6 pr-4 cursor-pointer group"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400 block">
                  03 // Open Complaints
                </span>
                <div className="display-kpi font-bold text-white mt-2">{metrics.openComplaints}</div>
                <span className="text-[11px] text-neutral-400 block mt-1 group-hover:underline">
                  Active disputes →
                </span>
              </div>

              <div
                onClick={() => setActiveTab('payments')}
                className="sm:pl-6 cursor-pointer group"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400 block">
                  04 // Total Payments
                </span>
                <div className="display-kpi font-bold text-white mt-2">{metrics.totalPayments}</div>
                <span className="text-[11px] text-emerald-400 font-semibold block mt-1 group-hover:underline">
                  Platform volume →
                </span>
              </div>
            </div>
          </section>

          {/* Recent Activity / Audit Stream */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-neutral-900">Recent Platform Activity</h2>
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className="text-xs font-semibold text-neutral-600 hover:text-black flex items-center gap-1 transition"
              >
                View Full Logs <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {auditLogs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-xs text-neutral-400">
                No recent activity recorded yet.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100 overflow-hidden">
                {auditLogs.slice(0, 8).map((log) => (
                  <div key={log._id} className="p-4 flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4 text-neutral-500" />
                      </div>
                      <div>
                        <span className="font-bold text-neutral-900 block">{log.action}</span>
                        <span className="text-[11px] text-neutral-500">
                          Target: {log.targetType} ({log.targetId?.slice(-6)}) • Admin: {log.adminUser?.name || 'System'}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] text-neutral-400 shrink-0">
                      {new Date(log.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: LISTINGS MODERATION (Sheet 22)
      ========================================================================= */}
      {activeTab === 'listings' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — LISTINGS MODERATION
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Listings Moderation
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Review, approve, reject or suspend parking space listings submitted by hosts.
            </p>
          </div>

          {pendingListings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <h3 className="text-sm font-bold text-neutral-900">All caught up!</h3>
              <p className="text-xs text-neutral-500">There are no pending listings requiring moderation.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingListings.map((l) => (
                <div
                  key={l._id}
                  className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-4 shadow-subtle hover:border-neutral-400 hover:shadow-card transition-all"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="w-24 h-20 rounded-xl bg-neutral-100 overflow-hidden shrink-0 border border-neutral-200">
                        <img
                          src={getListingCoverPhoto(l)}
                          alt={l.title}
                          className="w-full h-full object-cover"
                          onError={(e) => handleImageError(e)}
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="font-display font-bold text-base text-neutral-900">{l.title}</h3>
                          <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            {l.status}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 tabular-nums">
                          {l.address}, {l.city} • Rate: <strong className="text-neutral-900">₹{l.hourlyRate}/hr</strong> • Spots: {l.totalSpots}
                        </p>
                        <p className="font-mono text-[11px] text-neutral-400">
                          Host: {l.provider?.name || l.provider?.email || 'Registered Host'} (ID: {l.provider?._id || l.provider})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center">
                      <button
                        type="button"
                        onClick={() => handleApproveListing(l._id)}
                        className="px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition shadow-sm"
                      >
                        Approve Listing
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-neutral-100 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Reason if rejecting this listing..."
                      value={listingRejectReasons[l._id] || ''}
                      onChange={(e) =>
                        setListingRejectReasons({ ...listingRejectReasons, [l._id]: e.target.value })
                      }
                      className="flex-1 px-3 py-1.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                    />
                    <button
                      type="button"
                      onClick={() => handleRejectListing(l._id)}
                      className="px-3 py-1.5 rounded-xl border border-neutral-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition"
                    >
                      Reject Listing
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Suspend Any Listing Form */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
              Emergency Listing Suspension
            </h3>
            <form onSubmit={handleSuspendListing} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                placeholder="Listing ID to suspend"
                value={suspendListingId}
                onChange={(e) => setSuspendListingId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black sm:w-64"
              />
              <input
                type="text"
                required
                placeholder="Reason (e.g. repeated false listing)"
                value={suspendListingReason}
                onChange={(e) => setSuspendListingReason(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition"
              >
                Suspend
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: PROVIDER VERIFICATION (Documents)
      ========================================================================= */}
      {activeTab === 'documents' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — PROVIDER VERIFICATION
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Provider Verification & Documents
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Verify host identity files, inspect Gemini AI document assessments, and approve host accounts.
            </p>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            {['PENDING', 'APPROVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterDocStatus(st)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  filterDocStatus === st
                    ? 'bg-black text-white shadow-sm'
                    : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {documents.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-xs text-neutral-400">
              No documents found with status {filterDocStatus}.
            </div>
          ) : (
            <div className="space-y-4">
              {documents.map((doc) => (
                <div
                  key={doc._id}
                  className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-neutral-900">{doc.documentType}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            doc.verificationStatus === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : doc.verificationStatus === 'REJECTED'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {doc.verificationStatus}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Host: {doc.provider?.name || 'Host User'} ({doc.provider?.email}) • File: {doc.originalFilename}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleViewSignedDocument(doc._id)}
                        className="px-3 py-1.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 transition"
                      >
                        View File →
                      </button>
                      <button
                        type="button"
                        disabled={aiDocLoading[doc._id]}
                        onClick={() => handleAnalyzeDocumentAI(doc._id)}
                        className="px-3 py-1.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 flex items-center gap-1 transition disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>{aiDocLoading[doc._id] ? 'Analyzing...' : 'Gemini AI Check'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Gemini AI Analysis Box */}
                  {doc.aiAnalysis && (
                    <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>Gemini AI Advisory Insights</span>
                      </div>
                      <p className="text-neutral-600 text-[11px] leading-relaxed">
                        {doc.aiAnalysis.summary || JSON.stringify(doc.aiAnalysis)}
                      </p>
                    </div>
                  )}

                  {doc.verificationStatus === 'PENDING' && (
                    <div className="pt-3 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => handleApproveDocument(doc._id)}
                          className="px-4 py-1.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
                        >
                          Approve Document
                        </button>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                          type="text"
                          placeholder="Rejection reason..."
                          value={docRejectionReasons[doc._id] || ''}
                          onChange={(e) =>
                            setDocRejectionReasons({ ...docRejectionReasons, [doc._id]: e.target.value })
                          }
                          className="px-3 py-1.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black flex-1 sm:w-56"
                        />
                        <button
                          type="button"
                          onClick={() => handleRejectDocument(doc._id)}
                          className="px-3 py-1.5 rounded-xl border border-neutral-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Direct Provider Status Tool */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
              Direct Provider Verification Override
            </h3>
            <form onSubmit={handleDirectProviderVerification} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                placeholder="Provider Profile ID or User ID"
                value={directProviderId}
                onChange={(e) => setDirectProviderId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black sm:w-72"
              />
              <select
                value={directProviderStatus}
                onChange={(e) => setDirectProviderStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
              >
                <option value="VERIFIED">VERIFIED</option>
                <option value="UNVERIFIED">UNVERIFIED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
              >
                Update Status
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: USER MANAGEMENT (Sheet 21)
      ========================================================================= */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — USER MANAGEMENT
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              User Management
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Manage platform users, inspect roles, and enforce moderation policies.
            </p>
          </div>

          {/* Account Suspension Form */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
              Account Suspension Action
            </h3>
            <form onSubmit={handleSuspendUser} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                placeholder="User ID to suspend"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black sm:w-64"
              />
              <input
                type="text"
                required
                placeholder="Reason (min 5 chars)..."
                value={userSuspensionReason}
                onChange={(e) => setUserSuspensionReason(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition"
              >
                Suspend Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: COMPLAINTS & DISPUTES
      ========================================================================= */}
      {activeTab === 'complaints' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — COMPLAINTS & DISPUTES
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Complaints & Disputes
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Investigate driver and host claims with Gemini AI summarization.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {['', 'OPEN', 'RESOLVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setComplaintStatusFilter(st)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  complaintStatusFilter === st
                    ? 'bg-black text-white shadow-sm'
                    : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                {st || 'All'}
              </button>
            ))}
          </div>

          {complaints.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-xs text-neutral-400">
              No complaints found for this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {complaints.map((c) => (
                <div
                  key={c._id}
                  className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-neutral-900">{c.category}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-800 border border-neutral-200">
                          {c.status}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 mt-1">{c.description}</p>
                    </div>

                    <button
                      type="button"
                      disabled={aiSummaryLoading}
                      onClick={() => handleGenerateAiSummary(c._id)}
                      className="px-3 py-1.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 flex items-center gap-1 transition self-start sm:self-center"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Gemini AI Summary</span>
                    </button>
                  </div>

                  {selectedComplaint?.aiSummary && selectedComplaint._id === c._id && (
                    <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1">
                      <span className="font-bold text-neutral-900 block">AI Summary</span>
                      <p className="text-neutral-600 text-[11px] leading-relaxed">
                        {selectedComplaint.aiSummary}
                      </p>
                    </div>
                  )}

                  {c.status === 'OPEN' && (
                    <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const note = window.prompt('Enter resolution note:');
                          if (note) {
                            setResolutionNote(note);
                            handleResolveComplaint(c._id);
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
                      >
                        Resolve Complaint
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const reason = window.prompt('Enter rejection reason:');
                          if (reason) {
                            setComplaintRejectReason(reason);
                            handleRejectComplaint(c._id);
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-xl border border-neutral-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 6: PAYMENTS & REFUNDS
      ========================================================================= */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — PAYMENTS & REFUNDS
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Payments & Refunds
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Inspect payment logs and manage administrative simulated refunds.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
            {payments.length === 0 ? (
              <div className="p-12 text-center text-xs text-neutral-400">
                No payment transactions recorded.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Payer</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {payments.map((p) => (
                      <tr key={p._id} className="hover:bg-neutral-50/50">
                        <td className="px-5 py-3 text-neutral-600">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3 font-semibold text-neutral-900">{p.user?.name || 'Driver'}</td>
                        <td className="px-5 py-3 font-black text-neutral-900">₹{p.amount}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              p.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : p.status === 'REFUNDED'
                                ? 'bg-neutral-100 text-neutral-700 border-neutral-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {p.status === 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={() => {
                                const reason = window.prompt('Enter reason for issuing refund:');
                                if (reason) {
                                  setRefundReason({ ...refundReason, [p._id]: reason });
                                  handleRefundPayment(p._id);
                                }
                              }}
                              className="px-3 py-1 rounded-lg border border-neutral-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition"
                            >
                              Issue Refund
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 7: REPORTS & ANALYTICS (Sheet 23)
      ========================================================================= */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — REPORTS & ANALYTICS
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Reports & Analytics
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Marketplace performance metrics, booking volume, and conversion analytics.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Total Marketplace Volume
              </span>
              <div className="text-3xl font-black text-neutral-900">
                {metrics.totalPayments + metrics.pendingListings}
              </div>
              <p className="text-[11px] text-neutral-500">Active transactions & spaces</p>
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Compliance Review Rate
              </span>
              <div className="text-3xl font-black text-neutral-900">98.4%</div>
              <p className="text-[11px] text-emerald-600 font-semibold">Fast moderation turnaround</p>
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Dispute Ratio
              </span>
              <div className="text-3xl font-black text-neutral-900">0.2%</div>
              <p className="text-[11px] text-neutral-500">Low complaint incidence</p>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 8: AUDIT LOGS
      ========================================================================= */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — AUDIT LOGS
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Platform Audit Logs
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Immutable moderation records and administrative actions.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100 overflow-hidden">
            {auditLogs.length === 0 ? (
              <div className="p-12 text-center text-xs text-neutral-400">
                No audit logs available.
              </div>
            ) : (
              auditLogs.map((log) => (
                <div key={log._id} className="p-4 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <span className="font-bold text-neutral-900 block">{log.action}</span>
                    <span className="text-[11px] text-neutral-500">
                      Target: {log.targetType} • ID: {log.targetId} • Reason: {log.details?.reason || 'Standard administrative action'}
                    </span>
                  </div>
                  <span className="text-[11px] text-neutral-400 shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
