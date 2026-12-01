const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// System info
const pskInfo = {
  name: "Passport Seva Kendra - New Delhi Central (PSK-01)",
  ministry: "Ministry of External Affairs, Government of India",
  organization: "Central Passport Organization",
  stationCode: "DEL-01",
  city: "New Delhi",
  operatingHours: "09:00 AM - 05:30 PM",
  date: new Date().toISOString().split('T')[0]
};

let announcements = [
  { id: "ANN-1", text: "Welcome to Passport Seva Kendra New Delhi Central. Please keep original documents ready with self-attested photocopies.", time: Date.now(), type: "INFO" }
];

// =============================================================================
// Authentication & Role Endpoints (Database-backed)
// =============================================================================

// Login endpoint checking MySQL / Relational Database
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password, roleCode } = req.body;
    const user = await db.authenticateUser(username, password, roleCode);
    res.json({
      success: true,
      user,
      message: `Authentication successful. Welcome, ${user.fullName} (${user.roleName})`
    });
  } catch (err) {
    res.status(401).json({
      success: false,
      message: err.message || "Authentication failed"
    });
  }
});

// List roles
app.get('/api/auth/roles', async (req, res) => {
  try {
    const roles = await db.getRoles();
    res.json({ success: true, roles, dbMode: db.mode });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// =============================================================================
// Track Application Endpoint (Citizen Self-Service Feature)
// =============================================================================

app.get('/api/track/:query', async (req, res) => {
  try {
    const query = req.params.query;
    const token = await db.findToken(query);

    if (!token) {
      return res.status(404).json({
        success: false,
        message: `No active passport application found matching "${query}". Please verify your Token ID or 12-digit ARN.`
      });
    }

    const counters = await db.getCounters();
    const assignedCounter = counters.find(c => c.id === token.counterId || c.current_token_id === token.id);

    // Calculate queue position if waiting
    const allTokens = await db.getTokens();
    const stageQueue = allTokens.filter(t => t.currentStage === token.currentStage && (t.status === "WAITING" || t.status === "HOLD"));
    const aheadIndex = stageQueue.findIndex(t => t.id === token.id);
    const applicantsAhead = aheadIndex >= 0 ? aheadIndex : (token.status === "CALLED" || token.status === "IN_SERVICE" ? 0 : 1);
    const estimatedMinutes = applicantsAhead * (token.category === "TATKAAL" ? 3 : 5);

    res.json({
      success: true,
      token,
      assignedCounter: assignedCounter || null,
      applicantsAhead,
      estimatedMinutes,
      isCurrentlyCalled: token.status === "CALLED" || token.status === "IN_SERVICE",
      callingNotice: (token.status === "CALLED" || token.status === "IN_SERVICE") 
        ? `Token ${token.id} is NOW BEING CALLED to ${assignedCounter ? assignedCounter.counter_name : 'Assigned Counter'}`
        : null
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// =============================================================================
// Operational State & Queue Endpoints
// =============================================================================

// Get full system state
app.get('/api/state', async (req, res) => {
  try {
    const tokens = await db.getTokens();
    const counters = await db.getCounters();
    const logs = await db.getAuditLogs();

    res.json({
      success: true,
      data: {
        pskInfo,
        dbMode: db.mode,
        tokens,
        counters,
        announcements,
        auditLogs: logs
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Issue new token from Reception / Kiosk
app.post('/api/tokens', async (req, res) => {
  try {
    const { arn, applicantName, applicantPhone, applicantEmail, serviceType, category, appointmentTime, createdBy } = req.body;

    if (!applicantName || !serviceType) {
      return res.status(400).json({ success: false, message: "Applicant Full Name and Service Type are required" });
    }

    const token = await db.createToken({
      arn,
      applicantName,
      applicantPhone,
      applicantEmail,
      serviceType,
      category,
      appointmentTime,
      createdBy
    });

    res.json({ success: true, token, message: `Token ${token.id} generated successfully` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Call Next Token
app.post('/api/counters/:id/call-next', async (req, res) => {
  try {
    const counterId = req.params.id;
    const result = await db.counterCallNext(counterId);
    res.json({ success: true, token: result.token, counter: result.counter });
  } catch (err) {
    res.status(404).json({ success: false, message: err.message });
  }
});

// Select Specific Token for Counter
app.post('/api/counters/:id/select-token', async (req, res) => {
  try {
    const counterId = req.params.id;
    const { tokenId } = req.body;
    if (!tokenId) return res.status(400).json({ success: false, message: "tokenId is required" });
    const result = await db.counterSelectToken(counterId, tokenId);
    res.json({ success: true, token: result.token, counter: result.counter });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Update Token (Hold, Forward, Grant, Reject, No-show)
app.put('/api/tokens/:id', async (req, res) => {
  try {
    const tokenId = req.params.id;
    const token = await db.updateToken(tokenId, req.body);
    res.json({ success: true, token, message: `Token ${token.id} updated` });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Update Counter (Stage allocation, status)
app.put('/api/counters/:id', async (req, res) => {
  try {
    const counterId = req.params.id;
    const counter = await db.updateCounter(counterId, req.body);
    res.json({ success: true, counter, message: `Counter ${counter.counter_name} updated` });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Broadcast Announcement
app.post('/api/announcements', (req, res) => {
  const { text, type } = req.body;
  if (!text) return res.status(400).json({ success: false, message: "Announcement text is required" });

  const ann = {
    id: `ANN-${Date.now()}`,
    text,
    type: type || "INFO",
    time: Date.now()
  };

  announcements.unshift(ann);
  if (announcements.length > 10) announcements.pop();

  db.addAuditLog("Superintendent", "BROADCAST_SENT", `Broadcast sent: "${text}"`);
  res.json({ success: true, announcement: ann });
});

// Clear Queue
app.post('/api/queue/clear', async (req, res) => {
  try {
    await db.clearAllTokens();
    res.json({ success: true, message: "Station queue cleared." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Catch-all route to serve index.html for SPA routes (Express 5 compatible)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`   Passport Seva Kendra - Smart Queue Management System`);
  console.log(`   Server running on http://localhost:${PORT}`);
  console.log(`   Database Mode: ${db.mode.toUpperCase()}`);
  console.log(`=======================================================`);
});
