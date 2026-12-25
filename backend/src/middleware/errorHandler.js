export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (error, req, res, _next) => {
  let status = error.status || 500;
  let message = status === 500 ? 'Internal server error' : error.message;

  if (error.name === 'MulterError') {
    status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : 'File upload failed';
  }

  if (status >= 500) console.error(error);
  res.status(status).json({ message, ...(process.env.NODE_ENV !== 'production' && status >= 500 ? { stack: error.stack } : {}) });
};

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
