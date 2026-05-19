require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'db', 'goals.db');

// Initialize DB if not exists
if (!fs.existsSync(DB_PATH)) {
  console.log('Database not found. Run "npm run db:init" first.');
  process.exit(1);
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth')(db));
app.use('/api/goals', require('./routes/goals')(db));
app.use('/api/checkins', require('./routes/checkins')(db));
app.use('/api/admin', require('./routes/admin')(db));
app.use('/api/reports', require('./routes/reports')(db));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Goal Tracking Portal API running on http://localhost:${PORT}`);
});
