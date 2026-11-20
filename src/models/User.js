import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name can be at most 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // never returned by queries unless explicitly asked for
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    interests: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
      default: [],
    },
  },
  { timestamps: true }
);

/* ---------------------------------------------------------------------------
 * INDEXES (only what the queries need)
 *
 * 1) { email: 1 } UNIQUE
 *    - Login: User.findOne({ email })
 *    - Guarantees no two accounts share an email.
 *
 * 2) { interests: 1 }  (multikey index, because `interests` is an array)
 *    - Aggregation Scenario 1 (group users by interest). The pipeline starts
 *      with $match on `interests`, which uses this index (IXSCAN).
 *
 * NOT created on purpose:
 *    - Get user by id (profile, auth middleware, admin get/update/delete)
 *      -> uses the default `_id` index.
 *    - Admin "list users" sorts by { _id: -1 } (newest first, since an ObjectId
 *      contains its creation time) -> also served by the default `_id` index,
 *      so no extra createdAt index is needed.
 * ------------------------------------------------------------------------- */
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ interests: 1 });

// Hash the password whenever it is created or changed.
userSchema.pre('save', async function () {
  if (this.isModified('interests')) {
    this.interests = [...new Set(this.interests)];
  }
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Never leak the password hash or __v in API responses.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
export default User;
