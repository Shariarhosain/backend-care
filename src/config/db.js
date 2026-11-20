import mongoose from 'mongoose';

// Security: wraps any object with `$` keys inside a query filter in `$eq`,
// so a body like { "email": { "$ne": null } } can't be used for NoSQL injection.
mongoose.set('sanitizeFilter', true);

const connectDB = async () => {
  const conn = await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.DB_NAME || 'secure_notes',
  });
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
};

export default connectDB;
