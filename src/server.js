import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

// Fail fast if required configuration is missing.
for (const key of ['MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

// Last-resort handlers for errors that happen outside Express.
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION, shutting down:', err);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION, shutting down:', err);
  process.exit(1);
});

const PORT = process.env.PORT || 5000;

await connectDB();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API docs (Swagger): http://localhost:${PORT}/api-docs`);
});
