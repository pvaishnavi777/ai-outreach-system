import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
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

// Security Middlewares Enforcements
// app.use(helmet({ crossOriginResourcePolicy: false }));  // Disabled temporarily to guarantee localhost Vite fetches
app.use(cors());
app.use(express.json());

// API Rate Limiting (Prevent brute force & DDoS vectors)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins block
  max: 100, 
  message: { message: 'Rate limit tripped! Too many requests from this IP sequence, try again later.' }
});

app.use('/api/', apiLimiter);

app.get('/', (req, res) => {
  res.send('API is running securely...');
});

app.get('/api/test', (req, res) => {
  res.json({ message: 'Hello from the backend API!' });
});

// Mounted Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/ai', aiRoutes);

app.get('/api/protected', verifyToken, (req, res) => {
  res.json({ message: 'You have accessed protected data!', user: req.user });
});

// -------------- DEPLOYMENT: Serve React Build --------------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.env.NODE_ENV === 'production') {
  console.log('Production mode enabled. Serving static React build.');
  app.use(express.static(path.join(__dirname, '../client/dist')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, '../client/dist', 'index.html'));
  });
}
// -----------------------------------------------------------

// Global Error Handler mapped definitively to the absolute bottom stack interceptor
app.use(errorHandler);

const server = http.createServer(app);

const PORT = process.env.PORT || 5001;

server.listen(PORT, () => {
  console.log(`Server actively running on port ${PORT} with API limiters engaged`);
});
