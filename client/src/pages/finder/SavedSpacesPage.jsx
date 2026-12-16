import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import EmptyState from '../../components/renter/EmptyState';
import { Bookmark, MapPin, ArrowRight, Car, Trash2 } from 'lucide-react';
import { getListingCoverPhoto, handleImageError } from '../../utils/imageHelper';
import { formatListingLocation } from '../../utils/textHelper';

export const SavedSpacesPage = () => {
  const navigate = useNavigate();
  const [savedListings, setSavedListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSavedSpaces = async () => {
    setLoading(true);
    try {
      const savedIds = JSON.parse(localStorage.getItem('drivenpark_saved_spaces') || '[]');
      if (savedIds.length === 0) {
        setSavedListings([]);
        setLoading(false);
        return;
      }

      // Fetch details for saved listing IDs
      const promises = savedIds.map((id) =>
        api.get(`/listings/${id}`).then((res) => res.data?.listing).catch(() => null)
      );

      const results = await Promise.all(promises);
      const valid = results.filter(Boolean);
      setSavedListings(valid);
    } catch (err) {
      console.warn('Failed to load saved spaces:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSavedSpaces();
  }, []);

  const handleRemove = (e, id) => {
    e.stopPropagation();
    const savedIds = JSON.parse(localStorage.getItem('drivenpark_saved_spaces') || '[]');
    const updated = savedIds.filter((item) => item !== id);
    localStorage.setItem('drivenpark_saved_spaces', JSON.stringify(updated));
    setSavedListings((prev) => prev.filter((item) => item._id !== id));
  };

  return (
    <div className="py-8 sm:py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900">
          Saved Spaces
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500">
          Your bookmarked parking spaces for quick access and reservations.
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-xs text-neutral-400 animate-pulse">
          Loading saved parking spaces...
        </div>
      ) : savedListings.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved spaces yet"
          description="Bookmark your favourite parking spots to find and book them quickly anytime."
          actionText="Explore Parking Spaces"
          onAction={() => navigate('/listings')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedListings.map((listing) => {
            const photoUrl = getListingCoverPhoto(listing);

            const locationText = formatListingLocation(listing);

            return (
              <div
                key={listing._id}
                onClick={() => navigate(`/listings/${listing._id}`)}
                className="bg-white rounded-2xl border border-neutral-200/90 overflow-hidden shadow-subtle hover:border-black hover:shadow-card cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div className="h-44 bg-neutral-100 relative">
                  <img
                    src={photoUrl}
                    alt={listing.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => handleImageError(e)}
                  />
                  <button
                    type="button"
                    onClick={(e) => handleRemove(e, listing._id)}
                    className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white text-neutral-600 hover:text-red-600 transition-colors shadow-sm"
                    title="Remove from saved"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 sm:p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-neutral-900 group-hover:text-black transition-colors line-clamp-1">
                      {listing.title}
                    </h3>
                    <span className="text-sm font-black text-neutral-900 whitespace-nowrap">
                      ₹{listing.hourlyRate}/hr
                    </span>
                  </div>

                  <p className="text-xs text-neutral-500 line-clamp-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <span>{locationText}</span>
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
                    <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-[10px] font-semibold text-neutral-700 capitalize">
                      {listing.parkingType ? listing.parkingType.toLowerCase() : 'Covered'}
                    </span>

                    <span className="text-xs font-semibold text-neutral-900 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>View Space</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SavedSpacesPage;

