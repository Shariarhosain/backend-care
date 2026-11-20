// Custom error with an HTTP status code. Thrown from controllers and
// handled in one place by the global error handler (middleware/error.js).
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export default AppError;
