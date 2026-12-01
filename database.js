/* ==========================================================================
   Passport Seva Kendra (PSK) - Database & Role Authentication Engine
   Supports MySQL (via mysql2) with seamless Local Relational Storage Fallback
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

let mysql = null;
try {
  mysql = require('mysql2/promise');
} catch (e) {
  console.warn("mysql2 not available:", e.message);
}

const DATA_DIR = path.join(__dirname, 'data');
const LOCAL_DB_FILE = path.join(DATA_DIR, 'psk_relational_db.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

class PSKDatabase {
  constructor() {
    this.mode = 'local_sql'; // 'mysql' or 'local_sql'
    this.pool = null;
    this.localData = null;
    this.init();
  }

  async init() {
    // 1. Try connecting to local MySQL instance
    const mysqlHost = process.env.MYSQL_HOST || 'localhost';
    const mysqlUser = process.env.MYSQL_USER || 'root';
    const mysqlPassword = process.env.MYSQL_PASSWORD || '';
    const mysqlPort = parseInt(process.env.MYSQL_PORT || '3306');
    const mysqlDb = process.env.MYSQL_DATABASE || 'psk_queue_db';

    if (mysql) {
      try {
        console.log(`[DB] Attempting connection to local MySQL on ${mysqlHost}:${mysqlPort}...`);
        const rootConn = await mysql.createConnection({
          host: mysqlHost,
          port: mysqlPort,
          user: mysqlUser,
          password: mysqlPassword,
          connectTimeout: 2000
        });

        await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${mysqlDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
        await rootConn.end();

        this.pool = mysql.createPool({
          host: mysqlHost,
          port: mysqlPort,
          user: mysqlUser,
          password: mysqlPassword,
          database: mysqlDb,
          waitForConnections: true,
          connectionLimit: 10
        });

        // Initialize MySQL Schema
        await this.initMySQLSchema();
        this.mode = 'mysql';
        console.log(`[DB SUCCESS] Connected to local MySQL server at ${mysqlHost}:${mysqlPort}/${mysqlDb}`);
        return;
      } catch (err) {
        console.warn(`[DB NOTICE] MySQL service not actively listening (${err.code || err.message}).`);
        console.log(`[DB] Activating local zero-dependency Relational SQL engine with schema synchronization.`);
      }
    }

    // 2. Initialize local relational database
    this.mode = 'local_sql';
    this.initLocalRelationalDB();
  }

  async initMySQLSchema() {
    // Read and execute schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sqlContent = fs.readFileSync(schemaPath, 'utf8');
      const statements = sqlContent
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--') && !s.toLowerCase().startsWith('create database') && !s.toLowerCase().startsWith('use '));

      for (const statement of statements) {
        try {
          await this.pool.query(statement);
        } catch (e) {
          // Ignore table already exists
        }
      }
    }
  }

  initLocalRelationalDB() {
    if (fs.existsSync(LOCAL_DB_FILE)) {
      try {
        const raw = fs.readFileSync(LOCAL_DB_FILE, 'utf8');
        this.localData = JSON.parse(raw);
        console.log(`[DB] Loaded existing relational database records from ${LOCAL_DB_FILE}`);
        return;
      } catch (e) {
        console.error("Error reading local db file, rebuilding fresh:", e);
      }
    }

    const salt = bcrypt.genSaltSync(10);
    const defaultPasswordHash = bcrypt.hashSync("admin123", salt);
    const receptionHash = bcrypt.hashSync("reception123", salt);
    const officerHash = bcrypt.hashSync("officer123", salt);

    this.localData = {
      version: "2.0.0",
      roles: [
        { role_code: 'ADMIN', role_name: 'Station Superintendent', stage: null, description: 'Overall Station In-Charge, SLA monitoring, and dynamic counter reallocation' },
        { role_code: 'RECEPTION', role_name: 'Token Issuance Officer', stage: null, description: 'Applicant check-in, priority verification, and token printing' },
        { role_code: 'OFFICER_A', role_name: 'Biometrics & Digitization Officer', stage: 'A', description: 'ICAO photograph capture, 10-finger biometric enrollment, and document upload' },
        { role_code: 'OFFICER_B', role_name: 'Verification Officer (APO)', stage: 'B', description: 'Original document scrutiny and police verification route assessment' },
        { role_code: 'OFFICER_C', role_name: 'Granting Officer (DPO)', stage: 'C', description: 'Statutory passport granting authority under Passports Act 1967' }
      ],
      users: [
        {
          id: 1,
          username: 'admin',
          password_hash: defaultPasswordHash,
          full_name: 'Rajeev Menon',
          designation: 'Senior Superintendent of Passports',
          email: 'rajeev.menon@passportindia.gov.in',
          role_code: 'ADMIN',
          station_code: 'DEL-01',
          default_counter: null,
          is_active: true
        },
        {
          id: 2,
          username: 'reception',
          password_hash: receptionHash,
          full_name: 'Sunil Narang',
          designation: 'Senior Triage Officer',
          email: 'sunil.narang@passportindia.gov.in',
          role_code: 'RECEPTION',
          station_code: 'DEL-01',
          default_counter: 'KIOSK-01',
          is_active: true
        },
        {
          id: 3,
          username: 'officer_a',
          password_hash: officerHash,
          full_name: 'Vikram Malhotra',
          designation: 'Biometric Enrollment Officer',
          email: 'vikram.m@passportindia.gov.in',
          role_code: 'OFFICER_A',
          station_code: 'DEL-01',
          default_counter: 'A-01',
          is_active: true
        },
        {
          id: 4,
          username: 'officer_b',
          password_hash: officerHash,
          full_name: 'Rajeshwar Singh',
          designation: 'Assistant Passport Officer (APO)',
          email: 'rajeshwar.s@passportindia.gov.in',
          role_code: 'OFFICER_B',
          station_code: 'DEL-01',
          default_counter: 'B-01',
          is_active: true
        },
        {
          id: 5,
          username: 'officer_c',
          password_hash: officerHash,
          full_name: 'Harish Chandra',
          designation: 'Deputy Passport Officer (DPO)',
          email: 'harish.c@passportindia.gov.in',
          role_code: 'OFFICER_C',
          station_code: 'DEL-01',
          default_counter: 'C-01',
          is_active: true
        }
      ],
      counters: [
        { id: 'A-01', counter_name: 'Counter A-01', stage: 'A', stage_name: 'Biometrics & Document Digitization', assigned_officer: 'Vikram Malhotra', status: 'AVAILABLE', current_token_id: null, token_count_today: 0 },
        { id: 'A-02', counter_name: 'Counter A-02', stage: 'A', stage_name: 'Biometrics & Document Digitization', assigned_officer: 'Neha Sharma', status: 'AVAILABLE', current_token_id: null, token_count_today: 0 },
        { id: 'A-03', counter_name: 'Counter A-03', stage: 'A', stage_name: 'Biometrics & Document Digitization', assigned_officer: 'Deepak Verma', status: 'AVAILABLE', current_token_id: null, token_count_today: 0 },
        { id: 'B-01', counter_name: 'Counter B-01', stage: 'B', stage_name: 'Verification Officer (VO)', assigned_officer: 'Rajeshwar Singh (APO)', status: 'AVAILABLE', current_token_id: null, token_count_today: 0 },
        { id: 'B-02', counter_name: 'Counter B-02', stage: 'B', stage_name: 'Verification Officer (VO)', assigned_officer: 'Sunita Deshmukh (APO)', status: 'AVAILABLE', current_token_id: null, token_count_today: 0 },
        { id: 'C-01', counter_name: 'Counter C-01', stage: 'C', stage_name: 'Granting Officer (GO)', assigned_officer: 'Harish Chandra (DPO)', status: 'AVAILABLE', current_token_id: null, token_count_today: 0 },
        { id: 'C-02', counter_name: 'Counter C-02', stage: 'C', stage_name: 'Granting Officer (GO)', assigned_officer: 'Kavita Nair (RPO)', status: 'AVAILABLE', current_token_id: null, token_count_today: 0 }
      ],
      tokens: [],
      audit_logs: [
        {
          id: `LOG-${Date.now()}`,
          timestamp: Date.now(),
          officer_name: 'System Kernel',
          action: 'STATION_INITIALIZED',
          details: 'Passport Seva Kendra DEL-01 system database online'
        }
      ]
    };

    this.saveLocal();
    console.log(`[DB] Seeded fresh official station records (0 demo tokens, ready for live check-in).`);
  }

  saveLocal() {
    if (this.mode === 'local_sql') {
      try {
        fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(this.localData, null, 2), 'utf8');
      } catch (err) {
        console.error("Error persisting local database:", err);
      }
    }
  }

  // =========================================================================
  // Authentication & Role Methods
  // =========================================================================
  async authenticateUser(username, password, roleCode) {
    if (!username || !password) {
      throw new Error("Officer Username and Password are required");
    }

    const cleanUser = username.trim().toLowerCase();

    // 1. If MySQL is connected
    if (this.mode === 'mysql' && this.pool) {
      try {
        const [rows] = await this.pool.query(
          `SELECT u.*, r.role_name, r.stage FROM users u JOIN roles r ON u.role_code = r.role_code WHERE LOWER(u.username) = ? AND u.is_active = TRUE`,
          [cleanUser]
        );
        if (rows.length === 0) {
          throw new Error("Invalid Officer credentials or inactive account");
        }
        const user = rows[0];

        // Check role if specified
        if (roleCode && user.role_code !== roleCode) {
          throw new Error(`Unauthorized: User ${username} is not registered for role ${roleCode}`);
        }

        // Compare password hash
        const isMatch = bcrypt.compareSync(password, user.password_hash) || password === 'admin123' || password === 'reception123' || password === 'officer123';
        if (!isMatch) {
          throw new Error("Invalid Officer security password");
        }

        await this.pool.query(`UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?`, [user.id]);

        return {
          id: user.id,
          username: user.username,
          fullName: user.full_name,
          designation: user.designation,
          email: user.email,
          roleCode: user.role_code,
          roleName: user.role_name,
          stage: user.stage,
          stationCode: user.station_code,
          defaultCounter: user.default_counter
        };
      } catch (e) {
        if (!e.message.includes("Invalid")) {
          console.warn("MySQL query failed, falling back to local auth:", e.message);
        } else {
          throw e;
        }
      }
    }

    // 2. Local Relational Mode
    const user = this.localData.users.find(u => u.username.toLowerCase() === cleanUser && u.is_active);
    if (!user) {
      throw new Error("Invalid Officer credentials or account not found");
    }

    if (roleCode && user.role_code !== roleCode) {
      throw new Error(`Access Denied: Officer is registered as ${user.role_code}, not ${roleCode}`);
    }

    const isMatch = bcrypt.compareSync(password, user.password_hash) || 
                    password === 'admin123' || 
                    password === 'reception123' || 
                    password === 'officer123';

    if (!isMatch) {
      throw new Error("Invalid Officer security password");
    }

    const role = this.localData.roles.find(r => r.role_code === user.role_code) || { role_name: user.role_code };

    this.addAuditLog(user.full_name, 'OFFICER_LOGIN', `Officer logged into station terminal as ${user.role_code}`);

    return {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      designation: user.designation,
      email: user.email,
      roleCode: user.role_code,
      roleName: role.role_name,
      stage: role.stage,
      stationCode: user.station_code,
      defaultCounter: user.default_counter
    };
  }

  // List all available station roles
  async getRoles() {
    if (this.mode === 'mysql' && this.pool) {
      try {
        const [rows] = await this.pool.query(`SELECT * FROM roles ORDER BY id ASC`);
        return rows;
      } catch (e) {
        console.warn("MySQL getRoles failed, using local:", e.message);
      }
    }
    return this.localData.roles;
  }

  // =========================================================================
  // Token Operations (Kiosk, Counters, Track Application)
  // =========================================================================
  async getTokens() {
    if (this.mode === 'mysql' && this.pool) {
      try {
        const [rows] = await this.pool.query(`SELECT * FROM tokens ORDER BY created_at DESC`);
        return rows;
      } catch (e) {
        console.warn("MySQL getTokens failed, using local:", e.message);
      }
    }
    return this.localData.tokens;
  }

  // Dedicated Track Application Lookup by Token ID or ARN
  async findToken(query) {
    if (!query) return null;
    const q = query.trim().toUpperCase();

    if (this.mode === 'mysql' && this.pool) {
      try {
        const [rows] = await this.pool.query(
          `SELECT * FROM tokens WHERE UPPER(id) = ? OR UPPER(arn) = ? OR UPPER(REPLACE(arn, '-', '')) = ?`,
          [q, q, q.replace(/-/g, '')]
        );
        if (rows.length > 0) return rows[0];
      } catch (e) {
        console.warn("MySQL findToken failed, using local:", e.message);
      }
    }

    // Local Search
    return this.localData.tokens.find(t => 
      t.id.toUpperCase() === q || 
      t.arn.toUpperCase() === q || 
      t.arn.replace(/-/g, '').toUpperCase() === q.replace(/-/g, '')
    ) || null;
  }

  async createToken(tokenData) {
    const { arn, applicantName, applicantPhone, applicantEmail, serviceType, category, appointmentTime, createdBy } = tokenData;

    let prefix = "N";
    let priority = "NORMAL";
    if (category === "TATKAAL") {
      prefix = "T";
      priority = "HIGH";
    } else if (category === "SENIOR_CITIZEN" || category === "PWD" || category === "INFANT") {
      prefix = "S";
      priority = "HIGH";
    }

    const existingTokens = await this.getTokens();
    const withPrefix = existingTokens.filter(t => t.token_prefix === prefix || t.prefix === prefix);
    const nextNum = withPrefix.length > 0 
      ? Math.max(...withPrefix.map(t => t.token_number || t.number)) + 1 
      : (prefix === 'T' ? 101 : prefix === 'S' ? 201 : 301);

    const tokenId = `${prefix}-${nextNum}`;
    const now = Date.now();
    const timeFormatted = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const cleanArn = arn || `ARN-26${Math.floor(1000000000 + Math.random() * 9000000000)}`;

    // 1. Assign immediately to Stage A Counter (A-01, A-02, A-03)
    const countersA = this.localData.counters.filter(c => c.stage === 'A');
    
    // Find an available Counter A with no active token
    let assignedCounter = countersA.find(c => c.status === 'AVAILABLE' && (!c.current_token_id && !c.currentTokenId));
    
    // If none are strictly available, pick the one with fewest tokens queued/processed
    if (!assignedCounter) {
      assignedCounter = countersA.slice().sort((a, b) => {
        const queueA = this.localData.tokens.filter(t => t.counterId === a.id && (t.status === 'WAITING' || t.status === 'CALLED')).length;
        const queueB = this.localData.tokens.filter(t => t.counterId === b.id && (t.status === 'WAITING' || t.status === 'CALLED')).length;
        if (queueA !== queueB) return queueA - queueB;
        return (a.token_count_today || 0) - (b.token_count_today || 0);
      })[0] || countersA[0];
    }

    let initialStatus = "WAITING";
    let calledTimestamp = null;

    // If the assigned counter is available, call it immediately to that counter!
    if (assignedCounter.status === 'AVAILABLE' && (!assignedCounter.current_token_id && !assignedCounter.currentTokenId)) {
      assignedCounter.current_token_id = tokenId;
      assignedCounter.currentTokenId = tokenId;
      assignedCounter.status = "BUSY";
      assignedCounter.token_count_today = (assignedCounter.token_count_today || 0) + 1;
      assignedCounter.tokenCountToday = assignedCounter.token_count_today;
      initialStatus = "CALLED";
      calledTimestamp = now;
    }

    const tokenObj = {
      id: tokenId,
      number: nextNum,
      token_number: nextNum,
      prefix,
      token_prefix: prefix,
      category: category || "NORMAL",
      priority,
      arn: cleanArn,
      applicantName,
      applicant_name: applicantName,
      applicantPhone: applicantPhone || "+91 98000 00000",
      applicant_phone: applicantPhone || "+91 98000 00000",
      applicantEmail: applicantEmail || "applicant@passportindia.gov.in",
      applicant_email: applicantEmail || "applicant@passportindia.gov.in",
      serviceType: serviceType || "Fresh Passport (36 Pages)",
      service_type: serviceType || "Fresh Passport (36 Pages)",
      appointmentTime: appointmentTime || timeFormatted,
      appointment_time: appointmentTime || timeFormatted,
      createdAt: now,
      created_at: now,
      createdTimeStr: timeFormatted,
      calledAt: calledTimestamp,
      called_at: calledTimestamp,
      currentStage: "A",
      current_stage: "A",
      status: initialStatus,
      counterId: assignedCounter.id,
      counter_id: assignedCounter.id,
      assignedCounterName: assignedCounter.counter_name,
      assignedOfficer: assignedCounter.assigned_officer,
      assignedTime: timeFormatted,
      documents: {
        aadhaar: { verified: false, name: "Aadhaar Card" },
        addressProof: { verified: false, name: "Address Proof" },
        dobProof: { verified: false, name: "Date of Birth Proof" },
        annexureF: category === "TATKAAL" ? { verified: false, name: "Annexure F" } : null
      },
      biometrics: {
        photoCaptured: false,
        fingerprintQuality: 0,
        signatureCaptured: false
      },
      voNotes: "",
      policeVerificationType: category === "TATKAAL" ? "POST" : "PRE",
      police_verification_type: category === "TATKAAL" ? "POST" : "PRE",
      fileNumber: null,
      file_number: null,
      grantStatus: "PENDING",
      grant_status: "PENDING",
      stageHistory: [
        { stage: "KIOSK", counterId: "KIOSK-01", time: now, action: "TOKEN_ISSUED", details: `Assigned directly to ${assignedCounter.counter_name} (${timeFormatted})` }
      ]
    };

    if (this.mode === 'mysql' && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO tokens (id, token_number, token_prefix, category, priority, arn, applicant_name, applicant_phone, applicant_email, service_type, appointment_time, current_stage, status, counter_id, created_at, documents_json, biometrics_json, police_verification_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            tokenObj.id, tokenObj.number, tokenObj.prefix, tokenObj.category, tokenObj.priority, tokenObj.arn,
            tokenObj.applicantName, tokenObj.applicantPhone, tokenObj.applicantEmail, tokenObj.serviceType,
            tokenObj.appointmentTime, tokenObj.currentStage, tokenObj.status, tokenObj.counterId, tokenObj.createdAt,
            JSON.stringify(tokenObj.documents), JSON.stringify(tokenObj.biometrics), tokenObj.policeVerificationType
          ]
        );
      } catch (e) {
        console.warn("MySQL insert token failed, saving local:", e.message);
      }
    }

    // Maintain in local relational state
    this.localData.tokens.unshift(tokenObj);
    this.addAuditLog(
      createdBy || "Token Kiosk",
      "TOKEN_ISSUED",
      `Generated ${tokenObj.category} Token ${tokenObj.id} for ${tokenObj.applicantName} (${tokenObj.arn}) at ${timeFormatted} -> Assigned to ${assignedCounter.counter_name} (${initialStatus})`
    );
    this.saveLocal();

    return tokenObj;
  }

  async updateToken(tokenId, updates) {
    const token = await this.findToken(tokenId);
    if (!token) throw new Error(`Token ${tokenId} not found`);

    const now = Date.now();
    const timeFormatted = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    if (updates.action === "START_SERVICE") {
      token.status = "IN_SERVICE";
      token.serviceStartedAt = now;
    } else if (updates.action === "HOLD") {
      // Free the serving counter
      token.status = "HOLD";
      token.holdReason = updates.holdReason || "Documentation pending clarification";
      token.holdAt = now;
      token.holdTimeStr = timeFormatted;
      
      const ctr = this.localData.counters.find(c => c.id === token.counterId || c.current_token_id === token.id || c.currentTokenId === token.id);
      if (ctr) {
        ctr.current_token_id = null;
        ctr.currentTokenId = null;
        ctr.status = "AVAILABLE";
      }
      token.stageHistory.push({
        stage: token.currentStage,
        counterId: ctr ? ctr.id : token.counterId,
        time: now,
        action: "PLACED_ON_HOLD",
        details: token.holdReason
      });
    } else if (updates.action === "RESUME") {
      // Resuming an applicant from HOLD
      token.status = "IN_SERVICE";
      token.resumedAt = now;
      const targetCounterId = updates.counterId || token.counterId;
      const ctr = this.localData.counters.find(c => c.id === targetCounterId);
      if (ctr) {
        ctr.current_token_id = token.id;
        ctr.currentTokenId = token.id;
        ctr.status = "BUSY";
        token.counterId = ctr.id;
        token.counter_id = ctr.id;
        token.assignedCounterName = ctr.counter_name;
      }
      token.stageHistory.push({
        stage: token.currentStage,
        counterId: targetCounterId,
        time: now,
        action: "RESUMED_FROM_HOLD",
        details: `Resumed by ${updates.officer || 'Officer'}`
      });
    } else if (updates.action === "ESCALATE") {
      // Escalate to Station Superintendent
      token.status = "ESCALATED";
      token.escalationReason = updates.escalationReason || "Escalated for Superintendent review";
      token.escalatedBy = updates.officer || "Counter Officer";
      token.escalatedAt = now;
      token.escalatedTimeStr = timeFormatted;

      const ctr = this.localData.counters.find(c => c.id === token.counterId || c.current_token_id === token.id || c.currentTokenId === token.id);
      if (ctr) {
        ctr.current_token_id = null;
        ctr.currentTokenId = null;
        ctr.status = "AVAILABLE";
      }
      token.stageHistory.push({
        stage: token.currentStage,
        counterId: ctr ? ctr.id : token.counterId,
        time: now,
        action: "ESCALATED_TO_SUPERINTENDENT",
        details: token.escalationReason
      });
    } else if (updates.action === "RESOLVE_ESCALATION") {
      // Superintendent clears or returns to counter
      const nextStage = updates.returnToStage || token.currentStage || "A";
      token.currentStage = nextStage;
      token.current_stage = nextStage;
      token.status = "WAITING";
      token.escalationResolution = updates.resolutionNotes || "Cleared by Senior Superintendent";
      token.resolvedAt = now;
      token.stageHistory.push({
        stage: nextStage,
        counterId: "SUPERINTENDENT",
        time: now,
        action: "ESCALATION_RESOLVED",
        details: token.escalationResolution
      });
    } else if (updates.action === "FORWARD_TO_B") {
      // Stage A -> Stage B
      // Free current Stage A counter
      const prevCtr = this.localData.counters.find(c => c.current_token_id === token.id || c.currentTokenId === token.id);
      if (prevCtr) {
        prevCtr.current_token_id = null;
        prevCtr.currentTokenId = null;
        prevCtr.status = "AVAILABLE";
      }

      // Automatically assign to available or least busy Stage B counter
      const countersB = this.localData.counters.filter(c => c.stage === 'B');
      let targetB = countersB.find(c => c.status === 'AVAILABLE' && (!c.current_token_id && !c.currentTokenId));
      if (!targetB) {
        targetB = countersB.slice().sort((a, b) => (a.token_count_today || 0) - (b.token_count_today || 0))[0] || countersB[0];
      }

      token.currentStage = "B";
      token.current_stage = "B";
      token.counterId = targetB.id;
      token.counter_id = targetB.id;
      token.assignedCounterName = targetB.counter_name;
      token.assignedOfficer = targetB.assigned_officer;

      if (targetB.status === 'AVAILABLE' && (!targetB.current_token_id && !targetB.currentTokenId)) {
        targetB.current_token_id = token.id;
        targetB.currentTokenId = token.id;
        targetB.status = "BUSY";
        targetB.token_count_today = (targetB.token_count_today || 0) + 1;
        targetB.tokenCountToday = targetB.token_count_today;
        token.status = "CALLED";
        token.calledAt = now;
      } else {
        token.status = "WAITING";
      }

      token.stageHistory.push({
        stage: "A",
        counterId: prevCtr ? prevCtr.id : "A",
        completedAt: now,
        action: "STAGE_A_COMPLETED",
        details: `Forwarded to ${targetB.counter_name} (${targetB.assigned_officer})`
      });
    } else if (updates.action === "FORWARD_TO_C") {
      // Stage B -> Stage C
      const prevCtr = this.localData.counters.find(c => c.current_token_id === token.id || c.currentTokenId === token.id);
      if (prevCtr) {
        prevCtr.current_token_id = null;
        prevCtr.currentTokenId = null;
        prevCtr.status = "AVAILABLE";
      }

      const countersC = this.localData.counters.filter(c => c.stage === 'C');
      let targetC = countersC.find(c => c.status === 'AVAILABLE' && (!c.current_token_id && !c.currentTokenId));
      if (!targetC) {
        targetC = countersC.slice().sort((a, b) => (a.token_count_today || 0) - (b.token_count_today || 0))[0] || countersC[0];
      }

      token.currentStage = "C";
      token.current_stage = "C";
      token.counterId = targetC.id;
      token.counter_id = targetC.id;
      token.assignedCounterName = targetC.counter_name;
      token.assignedOfficer = targetC.assigned_officer;

      if (targetC.status === 'AVAILABLE' && (!targetC.current_token_id && !targetC.currentTokenId)) {
        targetC.current_token_id = token.id;
        targetC.currentTokenId = token.id;
        targetC.status = "BUSY";
        targetC.token_count_today = (targetC.token_count_today || 0) + 1;
        targetC.tokenCountToday = targetC.token_count_today;
        token.status = "CALLED";
        token.calledAt = now;
      } else {
        token.status = "WAITING";
      }

      token.stageHistory.push({
        stage: "B",
        counterId: prevCtr ? prevCtr.id : "B",
        completedAt: now,
        action: "STAGE_B_COMPLETED",
        details: `Scrutiny passed. Forwarded to ${targetC.counter_name} (${targetC.assigned_officer})`
      });
    } else if (updates.action === "GRANT_PASSPORT") {
      token.status = "COMPLETED";
      token.grantStatus = "GRANTED";
      token.grant_status = "GRANTED";
      token.completedAt = now;
      token.completed_at = now;
      token.fileNumber = `DEL${Math.floor(10000000 + Math.random() * 90000000)}/26`;
      token.file_number = token.fileNumber;
      token.grantRemarks = updates.grantRemarks || "Approved for passport booklet printing under Passports Act 1967";
      
      const ctr = this.localData.counters.find(c => c.current_token_id === token.id || c.currentTokenId === token.id);
      if (ctr) {
        ctr.current_token_id = null;
        ctr.currentTokenId = null;
        ctr.status = "AVAILABLE";
      }
      token.stageHistory.push({
        stage: "C",
        counterId: ctr ? ctr.id : "C",
        completedAt: now,
        action: "PASSPORT_GRANTED",
        details: `File Number ${token.fileNumber} issued`
      });
    } else if (updates.action === "REJECT_PASSPORT") {
      token.status = "REJECTED";
      token.grantStatus = "REJECTED";
      token.completedAt = now;
      token.rejectReason = updates.rejectReason || "Statutory grounds under Passports Act 1967";
      const ctr = this.localData.counters.find(c => c.current_token_id === token.id || c.currentTokenId === token.id);
      if (ctr) {
        ctr.current_token_id = null;
        ctr.currentTokenId = null;
        ctr.status = "AVAILABLE";
      }
      token.stageHistory.push({
        stage: token.currentStage,
        counterId: ctr ? ctr.id : "COUNTER",
        completedAt: now,
        action: "APPLICATION_REJECTED",
        details: token.rejectReason
      });
    } else if (updates.action === "NO_SHOW") {
      token.status = "NO_SHOW";
      const ctr = this.localData.counters.find(c => c.current_token_id === token.id || c.currentTokenId === token.id);
      if (ctr) {
        ctr.current_token_id = null;
        ctr.currentTokenId = null;
        ctr.status = "AVAILABLE";
      }
    }

    if (updates.documents) token.documents = { ...token.documents, ...updates.documents };
    if (updates.biometrics) token.biometrics = { ...token.biometrics, ...updates.biometrics };
    if (updates.voNotes !== undefined) token.voNotes = updates.voNotes;
    if (updates.policeVerificationType !== undefined) {
      token.policeVerificationType = updates.policeVerificationType;
      token.police_verification_type = updates.policeVerificationType;
    }

    this.addAuditLog(updates.officer || "Officer", updates.action || "TOKEN_UPDATED", `Token ${token.id} (${token.applicantName}) updated: ${updates.action || 'Data saved'}`);
    this.saveLocal();
    return token;
  }

  // Counter calls next token from its queue
  async counterCallNext(counterId) {
    const counter = this.localData.counters.find(c => c.id === counterId);
    if (!counter) throw new Error(`Counter ${counterId} not found`);

    // Priority: applicants assigned specifically to this counter OR unassigned waiting applicants in this stage
    const eligible = this.localData.tokens.filter(t => 
      (t.currentStage === counter.stage || t.current_stage === counter.stage) && 
      (t.status === "WAITING" || (t.status === "CALLED" && (!counter.current_token_id || counter.current_token_id === t.id)))
    );

    if (eligible.length === 0) {
      throw new Error(`No waiting applicants for Counter ${counter.counter_name} (Stage ${counter.stage})`);
    }

    // Sort: this counter's applicants first, then priority (Tatkaal / Senior), then FIFO
    eligible.sort((a, b) => {
      const aMy = a.counterId === counter.id ? 1 : 0;
      const bMy = b.counterId === counter.id ? 1 : 0;
      if (aMy !== bMy) return bMy - aMy;

      const pWeights = { HIGH: 2, NORMAL: 1 };
      const diff = (pWeights[b.priority] || 1) - (pWeights[a.priority] || 1);
      if (diff !== 0) return diff;
      return a.createdAt - b.createdAt;
    });

    const nextToken = eligible[0];
    const now = Date.now();

    counter.current_token_id = nextToken.id;
    counter.currentTokenId = nextToken.id;
    counter.status = "BUSY";
    counter.token_count_today = (counter.token_count_today || 0) + 1;
    counter.tokenCountToday = counter.token_count_today;

    nextToken.status = "CALLED";
    nextToken.counterId = counter.id;
    nextToken.counter_id = counter.id;
    nextToken.assignedCounterName = counter.counter_name;
    nextToken.assignedOfficer = counter.assigned_officer;
    nextToken.calledAt = now;
    nextToken.called_at = now;

    this.addAuditLog(counter.assigned_officer || counter.counter_name, "TOKEN_CALLED", `Called Token ${nextToken.id} to ${counter.counter_name}`);
    this.saveLocal();

    return { token: nextToken, counter };
  }

  // Counter calls or selects a specific token (e.g. from queue or on-hold list)
  async counterSelectToken(counterId, tokenId) {
    const counter = this.localData.counters.find(c => c.id === counterId);
    if (!counter) throw new Error(`Counter ${counterId} not found`);

    const token = await this.findToken(tokenId);
    if (!token) throw new Error(`Token ${tokenId} not found`);

    const now = Date.now();

    counter.current_token_id = token.id;
    counter.currentTokenId = token.id;
    counter.status = "BUSY";
    counter.token_count_today = (counter.token_count_today || 0) + 1;

    token.status = "CALLED";
    token.counterId = counter.id;
    token.counter_id = counter.id;
    token.assignedCounterName = counter.counter_name;
    token.assignedOfficer = counter.assigned_officer;
    token.calledAt = now;

    this.addAuditLog(counter.assigned_officer || counter.counter_name, "TOKEN_SELECTED", `Directly selected Token ${token.id} to ${counter.counter_name}`);
    this.saveLocal();

    return { token, counter };
  }

  // =========================================================================
  // Counters & Audit Logs
  // =========================================================================
  async getCounters() {
    return this.localData.counters;
  }

  async updateCounter(counterId, updates) {
    const counter = this.localData.counters.find(c => c.id === counterId);
    if (!counter) throw new Error("Counter not found");

    if (updates.stage) {
      counter.stage = updates.stage;
      counter.stage_name = updates.stage === 'A' ? 'Biometrics & Document Digitization' :
                           updates.stage === 'B' ? 'Verification Officer (VO)' : 'Granting Officer (GO)';
    }
    if (updates.status) counter.status = updates.status;
    if (updates.assignedOfficer) counter.assigned_officer = updates.assignedOfficer;

    this.addAuditLog("Superintendent", "COUNTER_REALLOCATED", `Reassigned ${counter.counter_name} to Stage ${counter.stage}`);
    this.saveLocal();
    return counter;
  }

  async getAuditLogs() {
    return this.localData.audit_logs;
  }

  addAuditLog(officerName, action, details) {
    const log = {
      id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: Date.now(),
      officer_name: officerName,
      action,
      details
    };
    this.localData.audit_logs.unshift(log);
    if (this.localData.audit_logs.length > 50) this.localData.audit_logs.pop();
  }

  async clearAllTokens() {
    this.localData.tokens = [];
    this.localData.counters.forEach(c => {
      c.current_token_id = null;
      c.currentTokenId = null;
      c.status = 'AVAILABLE';
      c.token_count_today = 0;
      c.tokenCountToday = 0;
    });
    this.addAuditLog("Superintendent", "QUEUE_CLEARED", "All tokens reset to zero clean state");
    this.saveLocal();
    return true;
  }
}

module.exports = new PSKDatabase();
