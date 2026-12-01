/* ==========================================================================
   Passport Seva Kendra (PSK) - Official Database Authentication
   Government of India • Ministry of External Affairs
   ========================================================================== */

const PSK_ROLES = {
  ADMIN: {
    id: 'ADMIN',
    name: 'Station Superintendent',
    title: 'Senior Superintendent of Passports',
    station: 'DEL-01',
    stage: null,
    defaultCounter: null,
    description: 'Station Command Center, Real-Time SLA Monitor & Counter Stage Allocation'
  },
  RECEPTION: {
    id: 'RECEPTION',
    name: 'Reception & Token Kiosk',
    title: 'Senior Triage Officer',
    station: 'DEL-01',
    stage: null,
    defaultCounter: 'KIOSK-01',
    description: 'Applicant Verification, Priority Categorization & Token Generation'
  },
  OFFICER_A: {
    id: 'OFFICER_A',
    name: 'Counter A Officer',
    title: 'Biometric & Digitization Officer',
    station: 'DEL-01',
    stage: 'A',
    defaultCounter: 'A-01',
    description: 'ICAO Live Photo Capture, 10-Fingerprint Scan & Document Upload'
  },
  OFFICER_B: {
    id: 'OFFICER_B',
    name: 'Counter B Officer',
    title: 'Assistant Passport Officer (APO)',
    station: 'DEL-01',
    stage: 'B',
    defaultCounter: 'B-01',
    description: 'Original Document Scrutiny & Police Verification Assessment'
  },
  OFFICER_C: {
    id: 'OFFICER_C',
    name: 'Counter C Officer',
    title: 'Deputy Passport Officer (DPO)',
    station: 'DEL-01',
    stage: 'C',
    defaultCounter: 'C-01',
    description: 'Statutory Granting Authority under Passports Act 1967 & Exit Pass Issuance'
  }
};

class PSKAuthManager {
  constructor() {
    this.currentUser = null;
    this.captchaCode = this.generateCaptcha();
    this.restoreSession();
  }

  generateCaptcha() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    this.captchaCode = code;
    return code;
  }

  restoreSession() {
    try {
      const saved = sessionStorage.getItem('psk_session_user');
      if (saved) {
        this.currentUser = JSON.parse(saved);
      }
    } catch (e) {
      console.warn("Could not restore session:", e);
    }
  }

  // Real Database Login via API
  async login(username, password, roleCode) {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, roleCode })
      });

      const json = await res.json();
      if (!json.success || !json.user) {
        throw new Error(json.message || "Authentication failed");
      }

      const user = json.user;
      this.currentUser = {
        role: user.roleCode,
        name: user.fullName,
        username: user.username,
        title: user.designation,
        stage: user.stage,
        counterId: user.defaultCounter,
        stationCode: user.stationCode,
        loginTime: Date.now()
      };

      sessionStorage.setItem('psk_session_user', JSON.stringify(this.currentUser));
      return this.currentUser;
    } catch (err) {
      console.error("Login failed:", err);
      throw err;
    }
  }

  logout() {
    this.currentUser = null;
    sessionStorage.removeItem('psk_session_user');
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isLoggedIn() {
    return !!this.currentUser;
  }
}

// Global Auth instance
window.pskAuth = new PSKAuthManager();
