import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import RenterLayout from '../layouts/RenterLayout';
import ProviderLayout from '../layouts/ProviderLayout';
import AdminLayout from '../layouts/AdminLayout';
import LandingPage from '../pages/LandingPage';
import FeaturesPage from '../pages/FeaturesPage';
import ForRentersPage from '../pages/ForRentersPage';
import ForOwnersPage from '../pages/ForOwnersPage';
import HowItWorksPage from '../pages/HowItWorksPage';
import AboutPage from '../pages/AboutPage';
import HelpSupportPage from '../pages/HelpSupportPage';
import ListingsPage from '../pages/ListingsPage';
import ParkingSpaceDetailsPage from '../pages/ParkingSpaceDetailsPage';
import BookingConfirmationPage from '../pages/BookingConfirmationPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import SuspendedPage from '../pages/SuspendedPage';
import ForbiddenPage from '../pages/ForbiddenPage';
import FinderDashboardPage from '../pages/finder/FinderDashboardPage';
import FinderBookingsPage from '../pages/finder/FinderBookingsPage';
import SavedSpacesPage from '../pages/finder/SavedSpacesPage';
import ProviderDashboardPage from '../pages/ProviderDashboardPage';
import AdminDashboardPage from '../pages/AdminDashboardPage';
import CheckoutPage from '../pages/CheckoutPage';
import PaymentHistoryPage from '../pages/PaymentHistoryPage';
import ProfilePage from '../pages/ProfilePage';
import SettingsPage from '../pages/SettingsPage';
import NotFoundPage from '../pages/NotFoundPage';
import ProtectedRoute from '../components/common/ProtectedRoute';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Renter / Finder App Shell Routes */}
      <Route element={<RenterLayout />}>
        <Route
          path="finder/dashboard"
          element={
            <ProtectedRoute allowedRoles={['FINDER']}>
              <FinderDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finder/bookings"
          element={
            <ProtectedRoute allowedRoles={['FINDER']}>
              <FinderBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finder/saved"
          element={
            <ProtectedRoute allowedRoles={['FINDER']}>
              <SavedSpacesPage />
            </ProtectedRoute>
          }
        />

        {/* Find Parking & Space Details */}
        <Route path="listings" element={<ListingsPage />} />
        <Route path="listings/:id" element={<ParkingSpaceDetailsPage />} />

        {/* Booking Flow: Checkout & Confirmation */}
        <Route
          path="checkout"
          element={
            <ProtectedRoute allowedRoles={['FINDER', 'PROVIDER', 'ADMIN']}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="checkout/:bookingId"
          element={
            <ProtectedRoute allowedRoles={['FINDER', 'PROVIDER', 'ADMIN']}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="booking/confirmation/:bookingId"
          element={
            <ProtectedRoute allowedRoles={['FINDER', 'PROVIDER', 'ADMIN']}>
              <BookingConfirmationPage />
            </ProtectedRoute>
          }
        />

        {/* Payments History */}
        <Route
          path="payments"
          element={
            <ProtectedRoute allowedRoles={['FINDER', 'PROVIDER', 'ADMIN']}>
              <PaymentHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="payments/my"
          element={
            <ProtectedRoute allowedRoles={['FINDER', 'PROVIDER', 'ADMIN']}>
              <PaymentHistoryPage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* 2. Provider / Owner App Shell Routes */}
      <Route element={<ProviderLayout />}>
        <Route
          path="provider/dashboard"
          element={
            <ProtectedRoute allowedRoles={['PROVIDER']}>
              <ProviderDashboardPage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* 3. Admin App Shell Routes */}
      <Route element={<AdminLayout />}>
        <Route path="admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route
          path="admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* 4. Public Informational & Marketing Routes */}
      <Route path="/" element={<MainLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="features" element={<FeaturesPage />} />
        <Route path="for-renters" element={<ForRentersPage />} />
        <Route path="for-owners" element={<ForOwnersPage />} />
        <Route path="how-it-works" element={<HowItWorksPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="help" element={<HelpSupportPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="forbidden" element={<ForbiddenPage />} />
        <Route path="suspended" element={<SuspendedPage />} />

        {/* Shared Profile & Settings Routes */}
        <Route
          path="profile"
          element={
            <ProtectedRoute allowedRoles={['FINDER', 'PROVIDER', 'ADMIN']}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute allowedRoles={['FINDER', 'PROVIDER', 'ADMIN']}>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Fallback 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
