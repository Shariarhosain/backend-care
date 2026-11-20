import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

// Verifies the JWT from "Authorization: Bearer <token>" and loads the user.
export const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;

  if (!token) {
    throw new AppError('Not authorized, please log in', 401);
  }

  // Throws JsonWebTokenError / TokenExpiredError -> handled by the error handler.
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  // Load the user again (default _id index) so deleted users or changed
  // roles take effect immediately, even with an old token.
  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError('User for this token no longer exists', 401);
  }

  req.user = user;
  next();
};

// Role-based access control: authorize('admin')
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError('You do not have permission to perform this action', 403);
    }
    next();
  };
