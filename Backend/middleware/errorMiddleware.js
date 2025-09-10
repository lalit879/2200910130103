import { loggingMiddleware } from './loggingMiddleware.js';

export function errorHandler(err, req, res, next) {
  Log('backend', 'error', 'handler', `Error: ${err.message}`);
  res.status(500).send('Internal Server Error');
}
