import express from 'express';
import { errorHandler } from './middleware/errorMiddleware.js';
import { loggingMiddleware } from './middleware/loggingMiddleware.js';
import urlRoutes from './routes/urlRoutes.js';

const app = express();

app.use(express.json());
app.use(loggingMiddleware);
app.use('/', urlRoutes);
app.use(errorHandler);

app.listen(3000, () => {
  console.log('URL Shortener microservice running on port 3000');
});
