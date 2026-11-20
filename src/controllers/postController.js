import mongoose from 'mongoose';
import User from '../models/User.js';
import Post from '../models/Post.js';
import AppError from '../utils/AppError.js';
import { getPagination, paginationMeta } from '../utils/pagination.js';

// POST /api/posts  (logged in)
export const createPost = async (req, res) => {
  const { title, content } = req.body;
  const post = await Post.create({ title, content, author: req.user._id });
  res.status(201).json({ success: true, data: post });
};

/* ---------------------------------------------------------------------------
 * AGGREGATION SCENARIO 2: all posts of one user, using $lookup
 * GET /api/users/:id/posts?page=&limit=  (logged in - posts are public)
 *
 * One aggregation pipeline on the users collection:
 *   $match user  ->  $lookup posts  ->  shape the result
 *
 * Indexes used:
 *   - $match { _id }                  -> default _id index on users
 *   - $lookup author = user._id,
 *     sorted by { _id: -1 }           -> { author: 1, _id: -1 } on posts
 * ------------------------------------------------------------------------- */
export const getUserPosts = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const userId = new mongoose.Types.ObjectId(String(req.params.id));

  const [result] = await User.aggregate([
    // 1. The user whose posts we want.
    { $match: { _id: userId } },

    // 2. Join the posts where post.author === user._id.
    {
      $lookup: {
        from: Post.collection.name,
        localField: '_id',
        foreignField: 'author',
        pipeline: [
          { $sort: { _id: -1 } }, // newest first, read in index order
          {
            $facet: {
              total: [{ $count: 'count' }],
              items: [{ $skip: skip }, { $limit: limit }, { $project: { author: 0, __v: 0 } }],
            },
          },
        ],
        as: 'posts',
      },
    },

    // 3. $facet always returns exactly one document, so unwrap it.
    { $unwind: '$posts' },
    {
      $project: {
        _id: 0,
        author: { _id: '$_id', name: '$name' },
        posts: '$posts.items',
        total: { $ifNull: [{ $first: '$posts.total.count' }, 0] },
      },
    },
  ]);

  if (!result) throw new AppError('User not found', 404);

  res.json({
    success: true,
    data: { author: result.author, posts: result.posts },
    pagination: paginationMeta(page, limit, result.total),
  });
};
