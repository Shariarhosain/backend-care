import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { signToken } from '../utils/token.js';
import { parseInterests } from '../utils/interests.js';

const sendAuthResponse = (res, statusCode, user) => {
  res.status(statusCode).json({ success: true, token: signToken(user), data: user });
};

// POST /api/auth/register  (public)
export const register = async (req, res) => {
  const { name, email, password, interests } = req.body;

  // `role` is never read from the body: public sign-ups are always "user".
  // Admins are created by the seed script or by another admin.
  const user = await User.create({
    name,
    email,
    password,
    interests: parseInterests(interests),
    role: 'user',
  });

  sendAuthResponse(res, 201, user);
};

// POST /api/auth/login  (public)
export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  // Uses the unique { email: 1 } index.
  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
    '+password'
  );

  // Same message for "no user" and "wrong password" so emails can't be probed.
  if (!user || !(await user.comparePassword(String(password)))) {
    throw new AppError('Invalid email or password', 401);
  }

  sendAuthResponse(res, 200, user);
};

// GET /api/auth/me  (logged in)
export const getMe = async (req, res) => {
  res.json({ success: true, data: req.user });
};

// PATCH /api/auth/me  (logged in) - update own name / interests
export const updateMe = async (req, res) => {
  const { name, interests } = req.body;

  if (name !== undefined) req.user.name = name;
  if (interests !== undefined) req.user.interests = parseInterests(interests);

  await req.user.save();
  res.json({ success: true, data: req.user });
};
