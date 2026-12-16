import React, { useState } from 'react';
import api from '../services/api';
import Button from './common/Button';
import { Star, X } from 'lucide-react';

export const ReviewModal = ({ isOpen, onClose, booking, onReviewSubmitted }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !booking) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await api.post('/reviews', {
        bookingId: booking._id,
        rating: Number(rating),
        comment: comment.trim(),
      });

      if (onReviewSubmitted) {
        onReviewSubmitted(res.data.review);
      }
      onClose();
    } catch (err) {
      setError(err.customMessage || err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-content-primary/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white border border-surface-border rounded-3xl p-6 sm:p-7 shadow-elevated space-y-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            Rate Your Parking Experience
          </h3>
          <button
            onClick={onClose}
            className="text-content-secondary hover:text-content-primary p-1 rounded-lg hover:bg-surface-secondary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-content-secondary">
          Booking #{booking._id.toString().slice(-6)} • <strong className="text-content-primary">{booking.listing?.title || 'Parking Space'}</strong>
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-content-primary mb-2">
              Overall Rating (1 to 5 Stars)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className="p-1 text-2xl transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rating
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-surface-border'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-bold text-content-primary ml-2 bg-surface-secondary px-2.5 py-1 rounded-lg">
                {rating} / 5 Stars
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-content-primary mb-1.5">
              Review Comments
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the space access, lighting, security, and host communication?"
              className="w-full p-3 rounded-2xl bg-surface-secondary border border-surface-border text-xs text-content-primary placeholder-content-muted focus:outline-none focus:border-brand-500 focus:bg-white resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={loading}>
              Submit Review
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReviewModal;
