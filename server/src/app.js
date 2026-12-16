import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import providerRoutes from './routes/provider.routes.js';
import adminRoutes from './routes/admin.routes.js';
import listingRoutes from './routes/listing.routes.js';
import bookingRoutes from './routes/booking.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import locationRoutes from './routes/location.routes.js';
import negotiationRoutes from './routes/negotiation.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import reviewRoutes from './routes/review.routes.js';
import complaintRoutes from './routes/complaint.routes.js';
import appealRoutes from './routes/appeal.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';

const app = express();

// ==============================================================
// 1. Cross-Origin Resource Sharing (CORS) Configuration
// ==============================================================
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS policy`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ==============================================================
// 2. Request Parsing Middleware
// ==============================================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ==============================================================
// 3. Root API Welcome Route
// ==============================================================
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    name: 'DriveNPark – Smart Parking Marketplace API',
    tagline: 'Connect Finders, Providers, and Admins seamlessly',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      provider: '/api/provider',
      admin: '/api/admin',
      listings: '/api/listings',
      bookings: '/api/bookings',
      payments: '/api/payments',
      location: '/api/location',
      negotiations: '/api/negotiations',
      notifications: '/api/notifications',
      reviews: '/api/reviews',
      complaints: '/api/complaints',
      incidents: '/api/incidents',
      appeals: '/api/appeals',
    },
  });
});

// ==============================================================
// 4. API Endpoints
// ==============================================================
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/provider', providerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/negotiations', negotiationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/incidents', complaintRoutes);
app.use('/api/appeals', appealRoutes);

// ==============================================================
// 5. 404 & Centralized Error Handling
// ==============================================================
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

