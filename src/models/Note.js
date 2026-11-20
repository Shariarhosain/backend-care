import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    user: {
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
      trim: true,
      default: '',
      maxlength: [5000, 'Content can be at most 5000 characters'],
    },
  },
  { timestamps: true }
);

/* ---------------------------------------------------------------------------
 * INDEXES
 *
 * 1) { user: 1, _id: -1 }   (compound: equality field first, then sort field)
 *    - User lists their own notes:
 *        Note.find({ user }).sort({ _id: -1 }).skip().limit()
 *      The index matches `user` and returns the notes already sorted
 *      newest first, so there is no in-memory sort.
 *    - Note.countDocuments({ user }) for the pagination total (index-only count).
 *    - Note.deleteMany({ user }) when an admin deletes a user (index prefix).
 *
 * NOT created on purpose:
 *    - Get / update / delete one note: filter is { _id, user } -> default `_id` index.
 *    - Admin "all notes" list sorts by { _id: -1 } with no filter -> default `_id` index.
 * ------------------------------------------------------------------------- */
noteSchema.index({ user: 1, _id: -1 });

noteSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Note = mongoose.model('Note', noteSchema);
export default Note;
