import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import postRoutes from './routes/postRoutes.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

/* ----------------------------- Security ----------------------------- */

// Secure HTTP headers (also removes "X-Powered-By: Express").
app.use(helmet());

// CORS: only the frontend origin(s) from .env may call this API.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Rate limiting for every API route (login/register have a stricter one).
app.use('/api', apiLimiter);

// Parse JSON bodies, with a size limit.
app.use(express.json({ limit: '10kb' }));

// Express 5 leaves req.body undefined when there is no body; default to {}.
app.use((req, res, next) => {
  req.body ??= {};
  next();
});

/* ------------------------------ Routes ------------------------------ */

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/posts', postRoutes);

/* -------------------------- Error handling -------------------------- */

app.use(notFound); // unknown routes -> 404
app.use(errorHandler); // global error handler (must be last)

export default app;
