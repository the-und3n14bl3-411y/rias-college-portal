const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();
const { auth, requiresAuth } = require('express-openid-connect');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const createAuthConfig = require('./config/auth');
const connectDB = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const {
  createRequireRegistrarApi,
  createRequireRegistrarPage,
  requireAuthenticatedApi,
} = require('./middleware/accessControl');

const authConfig = createAuthConfig(process.env);
const app = express();
const PORT = process.env.PORT || 5000;
const rolesClaim = process.env.AUTH0_ROLES_CLAIM;
const requireRegistrarApi = createRequireRegistrarApi(rolesClaim);
const requireRegistrarPage = createRequireRegistrarPage(rolesClaim);
const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
});
const registrationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many registration attempts. Please try again later.' },
});

// Middleware
app.use(helmet());
app.use(auth(authConfig));
app.use('/src', express.static(path.resolve(__dirname, '../Client/src')));

app.get('/', requiresAuth(), requireRegistrarPage, (req, res) => {
  res.sendFile(path.resolve(__dirname, '../Client/index.html'));
});

app.use('/api', apiRateLimit, requireAuthenticatedApi, requireRegistrarApi, express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => {
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'unavailable';
  res.status(database === 'connected' ? 200 : 503).json({
    status: 'ok',
    database,
  });
});

app.use('/api/students', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Student records are unavailable because the database is not connected.' });
  }
  next();
}, (req, res, next) => {
  if (req.method === 'POST') {
    return registrationRateLimit(req, res, next);
  }
  next();
}, studentRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

connectDB().catch((error) => {
  const causeName = error.cause instanceof Error ? error.cause.name : 'UnknownError';
  console.error(`MongoDB connection failed (${causeName}). Check the server configuration and database availability.`);
});
