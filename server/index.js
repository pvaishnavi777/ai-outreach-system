import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

import db from '../database/db.js';
import authRoutes from './routes/auth.js';
import leadsRoutes from './routes/leads.js';
import campaignRoutes from './routes/campaigns.js';
import analyticsRoutes from './routes/analytics.js';
import performanceRoutes from './routes/performance.js';
import aiRoutes from './routes/ai.js';
import { verifyToken } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorMiddleware.js';

dotenv.config();

const app = express();

/// ====================== 1. CORS - MUST BE THE VERY FIRST MIDDLEWARE ======================
app.use(cors({
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  credentials: true
}));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Static Files (For uploaded CSVs)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 4. Routes
app.get('/', (req, res) => res.send('API is running securely...'));
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/ai', aiRoutes);

// Protected user route (Required for Dashboard verification)
app.get('/api/protected', verifyToken, (req, res) => {
  res.json({ user: req.user });
});

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server actively running on port ${PORT}`);
  console.log(`Database initialized successfully.`);
});