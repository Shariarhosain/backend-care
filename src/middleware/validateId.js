import AppError from '../utils/AppError.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;

// Rejects bad ids like /api/notes/abc with a clean 400 before hitting the DB.
const validateId = (req, res, next) => {
  if (!OBJECT_ID.test(req.params.id)) {
    throw new AppError('Invalid id', 400);
  }
  next();
};

export default validateId;
