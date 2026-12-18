export function notFound(req, res) {
  res.status(404).json({ message: 'That API route does not exist' });
}

// Four arguments: this is how Express recognises an error handler
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'The request body is not valid JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'The request is too large' });
  console.error(`${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ message: 'Server error' }); // details stay in the log, never go to the client
}