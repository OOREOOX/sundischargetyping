const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth.cjs');
const dischargeRoutes = require('./routes/discharges.cjs');
const templateRoutes = require('./routes/templates.cjs');
const signatureRoutes = require('./routes/signatures.cjs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/discharges', dischargeRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/signatures', signatureRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Hospital Discharge API running on http://localhost:${PORT}`);
});
