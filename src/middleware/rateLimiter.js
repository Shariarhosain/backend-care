import rateLimit from 'express-rate-limit';

const message = (text) => ({ success: false, message: text });

// Applied to every /api route.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: message('Too many requests, please try again later'),
});

// Stricter limit for login/register to slow down brute-force attacks.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: message('Too many login attempts, please try again in 15 minutes'),
});
