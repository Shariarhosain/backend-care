import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './docs/swagger.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import postRoutes from './routes/postRoutes.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

// In production the API runs behind a reverse proxy (hosting panel / Nginx).
// Trust that one proxy so rate limiting sees the real client IP, not the proxy's.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

/* ----------------------------- Security ----------------------------- */

// Secure HTTP headers (also removes "X-Powered-By: Express").
app.use(helmet());

// CORS: only the frontend origin(s) from .env may call this API.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, '')) // "https://site.com/" -> "https://site.com"
  .filter(Boolean);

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

/* ---------------------------- API docs ---------------------------- */

// Swagger UI: http://localhost:5000/api-docs  (raw spec: /api-docs.json)
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'SecureNotes API Docs',
    swaggerOptions: { persistAuthorization: true }, // keep the JWT after a page refresh
  })
);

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
