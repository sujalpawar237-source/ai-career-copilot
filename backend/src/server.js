import './config/env.js';
import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  app.listen(PORT, () => console.log(`API server running on port ${PORT}`));
};

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
