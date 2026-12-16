import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  CreditCard,
  Download,
  Calendar,
  Check,
  X,
  RotateCcw,
  Clock,
  Search,
  ExternalLink,
  Receipt,
} from 'lucide-react';

export const PaymentHistoryPage = () => {
  const { currentUser } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/payments/my');
      setPayments(res.data.payments || []);
    } catch (err) {
      console.warn('Failed to load payments:', err);
      setError(err.response?.data?.message || 'Unable to retrieve your payment records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDownloadInvoice = (payment) => {
    // Generate text/csv receipt for demo
    const receiptData = `DRIVENPARK PAYMENT RECEIPT\nPayment ID: ${payment._id}\nMock Order ID: ${payment.mockOrderId || 'N/A'}\nAmount: INR ${payment.amount}\nDate: ${new Date(payment.createdAt).toLocaleString()}\nStatus: ${payment.paymentStatus}\nMethod: ${payment.paymentMethod || 'UPI'}`;
    const blob = new Blob([receiptData], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DriveNPark-Receipt-${payment._id.slice(-6)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredPayments = payments.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const idMatch = p._id?.toLowerCase().includes(q);
    const methodMatch = p.paymentMethod?.toLowerCase().includes(q);
    const amountMatch = String(p.amount).includes(q);
    return idMatch || methodMatch || amountMatch;
  });

  const totalSpent = payments
    .filter((p) => p.paymentStatus === 'SUCCESS')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="py-8 sm:py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-widest text-neutral-400 uppercase">
            — Payments
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 mt-0.5">
            Payments
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            View your payment history, transaction records and download receipts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-neutral-50 border border-neutral-200/80 px-4 py-2 rounded-2xl text-left">
            <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">
              Total Spent
            </span>
            <span className="text-base sm:text-lg font-black text-neutral-900">
              ₹{totalSpent}
            </span>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="flex items-center bg-white rounded-2xl border border-neutral-200/90 p-2 shadow-xs max-w-md">
        <Search className="w-4 h-4 text-neutral-400 ml-2 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by Payment ID, method, or amount..."
          className="w-full px-3 py-1 text-xs text-neutral-900 bg-transparent focus:outline-none placeholder-neutral-400"
        />
      </div>

      {/* Payments Table / List */}
      <div className="bg-white rounded-3xl border border-neutral-200/90 overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
        {loading ? (
          <div className="p-12 text-center text-xs text-neutral-400 animate-pulse">
            Loading payment history...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-red-600 bg-red-50">
            {error}
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Receipt className="w-8 h-8 text-neutral-300 mx-auto" />
            <h3 className="text-sm font-bold text-neutral-900">No Payment Records</h3>
            <p className="text-xs text-neutral-500">
              You haven't made any transactions yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50/80 border-b border-neutral-200/80 text-neutral-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Date</th>
                  <th className="py-3.5 px-4 sm:px-6">Payment ID</th>
                  <th className="py-3.5 px-4 sm:px-6">Method</th>
                  <th className="py-3.5 px-4 sm:px-6">Amount</th>
                  <th className="py-3.5 px-4 sm:px-6">Status</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredPayments.map((p) => {
                  const dateStr = p.createdAt
                    ? new Date(p.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Recent';

                  const isSuccess = p.paymentStatus === 'SUCCESS';
                  const isRefunded = p.paymentStatus === 'REFUNDED';
                  const isFailed = p.paymentStatus === 'FAILED';

                  return (
                    <tr key={p._id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="py-4 px-4 sm:px-6 font-medium text-neutral-900 whitespace-nowrap">
                        {dateStr}
                      </td>
                      <td className="py-4 px-4 sm:px-6 font-mono text-[11px] text-neutral-600">
                        #{p._id.slice(-8).toUpperCase()}
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-neutral-700 capitalize font-medium">
                        {p.paymentMethod ? p.paymentMethod.replace('_', ' ').toLowerCase() : 'UPI'}
                      </td>
                      <td className="py-4 px-4 sm:px-6 font-bold text-neutral-900">
                        ₹{p.amount || 0}
                      </td>
                      <td className="py-4 px-4 sm:px-6">
                        {isSuccess && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-3 h-3 stroke-[2.5]" />
                            <span>Paid</span>
                          </span>
                        )}
                        {isRefunded && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                            <RotateCcw className="w-3 h-3 stroke-[2.5]" />
                            <span>Refunded</span>
                          </span>
                        )}
                        {isFailed && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                            <X className="w-3 h-3 stroke-[2.5]" />
                            <span>Failed</span>
                          </span>
                        )}
                        {!isSuccess && !isRefunded && !isFailed && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3 stroke-[2.5]" />
                            <span>Pending</span>
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(p)}
                          className="p-1.5 rounded-lg border border-neutral-200 hover:border-black text-neutral-700 hover:text-black transition-colors"
                          title="Download receipt"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentHistoryPage;
