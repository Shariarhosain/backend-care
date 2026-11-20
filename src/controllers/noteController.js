import Note from '../models/Note.js';
import AppError from '../utils/AppError.js';
import { getPagination, paginationMeta } from '../utils/pagination.js';

// GET /api/notes?page=&limit=  (logged in) - my notes
export const getMyNotes = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };

  // Both queries use the { user: 1, _id: -1 } index.
  const [notes, total] = await Promise.all([
    Note.find(filter).sort({ _id: -1 }).skip(skip).limit(limit).select('-__v').lean(),
    Note.countDocuments(filter),
  ]);

  res.json({ success: true, data: notes, pagination: paginationMeta(page, limit, total) });
};

// GET /api/notes/all?page=&limit=  (admin) - everyone's notes
export const getAllNotes = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [notes, total] = await Promise.all([
    // No filter + sort by _id -> default _id index.
    // populate() looks owners up by _id -> default _id index on users.
    Note.find()
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name email')
      .select('-__v')
      .lean(),
    Note.estimatedDocumentCount(),
  ]);

  res.json({ success: true, data: notes, pagination: paginationMeta(page, limit, total) });
};

// GET /api/notes/:id  (logged in)
export const getNote = async (req, res) => {
  // Admin can view any note; a user can only view their own.
  // Either way the lookup is by _id -> default _id index.
  const filter =
    req.user.role === 'admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, user: req.user._id };

  const note = await Note.findOne(filter).populate('user', 'name email');
  if (!note) throw new AppError('Note not found', 404);

  res.json({ success: true, data: note });
};

// POST /api/notes  (logged in)
export const createNote = async (req, res) => {
  const { title, content } = req.body;
  const note = await Note.create({ title, content, user: req.user._id });
  res.status(201).json({ success: true, data: note });
};

// PATCH /api/notes/:id  (logged in) - only the owner
export const updateNote = async (req, res) => {
  const { title, content } = req.body;

  const updates = {};
  if (title !== undefined) updates.title = title;
  if (content !== undefined) updates.content = content;

  const note = await Note.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, updates, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!note) throw new AppError('Note not found', 404);

  res.json({ success: true, data: note });
};

// DELETE /api/notes/:id  (logged in) - only the owner
export const deleteNote = async (req, res) => {
  const { deletedCount } = await Note.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw new AppError('Note not found', 404);

  res.json({ success: true, message: 'Note deleted' });
};
