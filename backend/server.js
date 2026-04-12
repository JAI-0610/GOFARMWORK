const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
let dbStatus = 'disconnected';
const publicDirCandidates = [
  path.resolve(__dirname, '..', 'frontend', 'public'),
  path.resolve(process.cwd(), 'frontend', 'public'),
  path.resolve(__dirname, '..', 'public'),
  path.resolve(process.cwd(), 'public')
];
const publicDir =
  publicDirCandidates.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) ||
  publicDirCandidates[0];

app.use(cors());
app.use(express.json());
app.use(express.static(publicDir));

app.get('/health', (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;

  res.status(isDbConnected ? 200 : 503).json({
    status: isDbConnected ? 'ok' : 'degraded',
    database: dbStatus
  });
});

mongoose.connection.on('connected', () => {
  dbStatus = 'connected';
  console.log('MongoDB connected');
});

mongoose.connection.on('disconnected', () => {
  dbStatus = 'disconnected';
  console.log('MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  dbStatus = 'error';
  console.error('MongoDB connection error:', err.message);
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/admin', require('./routes/admin'));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.MONGO_URI) {
      dbStatus = 'missing_config';
      console.warn('MONGO_URI is not set. API started without a database connection.');
    } else {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000
      });

      const User = require('./models/User');
      await User.updateMany(
        { approvalStatus: { $exists: false } },
        {
          $set: {
            approvalStatus: 'approved',
            approvalNotes: 'Approved during admin upgrade migration'
          }
        }
      );
    }
  } catch (err) {
    dbStatus = 'error';
    console.error('Failed to connect to MongoDB:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} (database: ${dbStatus})`);
  });
}

startServer();
