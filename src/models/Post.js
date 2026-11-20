import mongoose from 'mongoose';

// Posts are public: any logged-in user can read anyone's posts.
const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title can be at most 120 characters'],
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
      trim: true,
      maxlength: [5000, 'Content can be at most 5000 characters'],
    },
  },
  { timestamps: true }
);

/* ---------------------------------------------------------------------------
 * INDEXES
 *
 * 1) { author: 1, _id: -1 }
 *    - Aggregation Scenario 2: users -> $lookup posts on
 *      localField "_id" = foreignField "author", sorted { _id: -1 }.
 *      Every lookup is an index seek on `author`, already sorted newest first.
 *    - Post.deleteMany({ author }) when an admin deletes a user (index prefix).
 * ------------------------------------------------------------------------- */
postSchema.index({ author: 1, _id: -1 });

postSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Post = mongoose.model('Post', postSchema);
export default Post;
