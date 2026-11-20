import User from '../models/User.js';
import Note from '../models/Note.js';
import Post from '../models/Post.js';
import AppError from '../utils/AppError.js';
import { getPagination, paginationMeta } from '../utils/pagination.js';
import { parseInterests } from '../utils/interests.js';

// GET /api/users?page=&limit=  (admin)
export const listUsers = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [users, total] = await Promise.all([
    // Sort by _id (newest first) -> served by the default _id index.
    User.find().sort({ _id: -1 }).skip(skip).limit(limit).select('-__v').lean(),
    // No filter, so the count comes from collection metadata (no scan).
    User.estimatedDocumentCount(),
  ]);

  res.json({ success: true, data: users, pagination: paginationMeta(page, limit, total) });
};

// GET /api/users/:id  (admin)
export const getUser = async (req, res) => {
  const user = await User.findById(req.params.id); // default _id index
  if (!user) throw new AppError('User not found', 404);
  res.json({ success: true, data: user });
};

// POST /api/users  (admin)
export const createUser = async (req, res) => {
  const { name, email, password, role, interests } = req.body;

  const user = await User.create({
    name,
    email,
    password,
    role,
    interests: parseInterests(interests),
  });

  res.status(201).json({ success: true, data: user });
};

// PATCH /api/users/:id  (admin)
export const updateUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);

  const { name, email, password, role, interests } = req.body;

  if (role !== undefined && user._id.equals(req.user._id) && role !== user.role) {
    throw new AppError('You cannot change your own role', 400);
  }

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (role !== undefined) user.role = role;
  if (interests !== undefined) user.interests = parseInterests(interests);
  if (password) user.password = password; // re-hashed by the pre('save') hook

  await user.save(); // runs schema validation
  res.json({ success: true, data: user });
};

// DELETE /api/users/:id  (admin)
export const deleteUser = async (req, res) => {
  if (req.params.id === req.user.id) {
    throw new AppError('You cannot delete your own account', 400);
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new AppError('User not found', 404);

  // Remove the user's data. Both use the prefix of an existing compound index:
  // { user: 1, _id: -1 } on notes and { author: 1, _id: -1 } on posts.
  await Promise.all([Note.deleteMany({ user: user._id }), Post.deleteMany({ author: user._id })]);

  res.json({ success: true, message: 'User and their data deleted' });
};

/* ---------------------------------------------------------------------------
 * AGGREGATION SCENARIO 1: users grouped by interest
 * GET /api/users/interests?page=&limit=  (logged in)
 *
 * Exactly ONE collection.aggregate() call, nothing else:
 *   - the groups AND the pagination total both come from the same pipeline
 *     (via $facet), so no separate count query is needed.
 *
 * Index used: { interests: 1 } (multikey) by the first $match stage.
 * ------------------------------------------------------------------------- */
export const groupUsersByInterests = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [result] = await User.aggregate([
    // 1. Only users that have at least one interest. Matching on `interests`
    //    lets MongoDB use the multikey index (IXSCAN) instead of a COLLSCAN,
    //    and users with an empty list are skipped by the index.
    { $match: { interests: { $type: 'string' } } },

    // 2. One document per (user, interest) pair.
    { $unwind: '$interests' },

    // 3. Group users under each interest.
    {
      $group: {
        _id: '$interests',
        users: { $addToSet: { _id: '$_id', name: '$name' } },
      },
    },

    // 4. Shape + count.
    { $project: { _id: 0, interest: '$_id', users: 1, count: { $size: '$users' } } },

    // 5. Most popular interest first (interest name as a tie-breaker so pages are stable).
    { $sort: { count: -1, interest: 1 } },

    // 6. Pagination: total number of groups + the requested page, in the same call.
    {
      $facet: {
        total: [{ $count: 'count' }],
        groups: [{ $skip: skip }, { $limit: limit }],
      },
    },
  ]);

  const total = result.total[0]?.count || 0;

  res.json({ success: true, data: result.groups, pagination: paginationMeta(page, limit, total) });
};
