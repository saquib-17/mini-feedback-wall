const path = require('path');
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const server = http.createServer(app);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || '*';

// Middleware
app.use(cors({ origin: FRONTEND_ORIGIN, methods: ['GET', 'POST', 'DELETE'] }));
app.use(express.json());

// MongoDB
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mini_feedback_wall';
mongoose
  .connect(mongoUri, { dbName: undefined })
  .then(() => console.log('MongoDB connected'))
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

// Models and Routes
const feedbackRoutes = require('./routes/feedbackRoutes');
app.use('/api/feedbacks', feedbackRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// (Socket.io removed; using Fetch polling on frontend)

const PORT = Number(process.env.PORT || 4000);
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});


