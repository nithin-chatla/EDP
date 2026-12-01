/* ==========================================================================
   Passport Seva Kendra (PSK) - Main Application Controller & Router
   Government of India • Ministry of External Affairs
   Theme: White, Dark Blue (#002B49), and Yellow (#FFC72C)
   ========================================================================== */

class PSKApplication {
  constructor() {
    this.currentView = 'AUTH';
    this.init();
  }

  init() {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    const queryParam = params.get('q') || params.get('token');

    // Subscribe to state updates for all dynamic views (including DISPLAY, RECEPTION, COUNTERS, ADMIN)
    window.pskState.subscribe(() => {
      if (this.currentView !== 'AUTH' && this.currentView !== 'TRACK') {
        this.renderCurrentView();
      }
    });

    if (viewParam) {
      const v = viewParam.toUpperCase();
      if (v === 'TRACK') {
        this.currentView = 'TRACK';
        this.renderHeader();
        this.renderCurrentView(queryParam);
        this.startHeaderClock();
        return;
      } else if (v === 'DISPLAY') {
        this.currentView = 'DISPLAY';
        this.renderHeader();
        this.renderCurrentView();
        return;
      } else if (v === 'AUTH' || v === 'LOGIN') {
        this.currentView = 'AUTH';
        this.renderHeader();
        this.renderCurrentView();
        this.startHeaderClock();
        return;
      } else if (v === 'KIOSK' || v === 'RECEPTION') {
        this.currentView = 'KIOSK';
        this.renderHeader();
        this.renderCurrentView();
        this.startHeaderClock();
        return;
      }
    }

    // Check logged in officer
    const user = window.pskAuth.getCurrentUser();
    if (user) {
      this.currentView = user.role;
    } else {
      // CITIZEN KIOSK DEVICE: No login required! Visiting users generate tokens directly.
      this.currentView = 'KIOSK';
    }

    this.renderHeader();
    this.renderCurrentView();
    this.startHeaderClock();
  }

  startHeaderClock() {
    const clockEl = document.getElementById('headerClock');
    const dateEl = document.getElementById('headerDate');
    const update = () => {
      const now = new Date();
      if (clockEl) {
        clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
      if (dateEl) {
        dateEl.textContent = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      }
    };
    update();
    setInterval(update, 1000);
  }

  renderHeader() {
    const headerContainer = document.getElementById('appHeader');
    if (!headerContainer) return;

    const user = window.pskAuth.getCurrentUser();
    const isTvMode = this.currentView === 'DISPLAY';

    if (isTvMode) {
      headerContainer.style.display = 'none';
      return;
    } else {
      headerContainer.style.display = 'block';
    }

    headerContainer.innerHTML = `
      <!-- National Tricolor Accent Ribbon -->
      <div class="tricolor-stripe"></div>

      <header class="official-header">
        <!-- Top Official Banner (White) -->
        <div class="official-header-top">
          <div class="brand-section">
            <div class="emblem-wrapper" style="cursor:pointer;" id="navBrandLogo" title="Regional Passport Office">
              <svg class="emblem-svg" viewBox="0 0 24 24" fill="#002B49">
                <path d="M12 2L4 6v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V6l-8-4zm0 4a3 3 0 110 6 3 3 0 010-6zm4 11.2a7.97 7.97 0 01-8 0v-1.4c0-1.33 2.67-2 4-2s4 .67 4 2v1.4z"/>
              </svg>
            </div>
            <div class="brand-text" style="cursor:pointer;" id="navBrandText">
              <div class="hindi-sub">पासपोर्ट सेवा | Passport Seva</div>
              <h1>Queue Management System for Passport Seva Kendra</h1>
              <div class="dept-title">Ministry of External Affairs • Government of India</div>
            </div>
            <div class="station-pill">
              <span class="pulse-dot"></span>
              <span>Station DEL-01 (Office Kiosk Device)</span>
            </div>
          </div>

          <div class="header-actions">
            <!-- Audio Chime Status -->
            <button class="btn-icon" id="btnHeaderAudio" title="Toggle Procedural Chime & Voice Announcements">
              ${window.pskAudio.isMuted ? '🔇' : '🔔'}
            </button>

            <!-- Live Clock -->
            <div class="clock-widget">
              <span class="time" id="headerClock">--:--:--</span>
              <span class="date" id="headerDate">--</span>
            </div>

            <!-- Officer Profile or Sign-in button -->
            ${user ? `
              <div style="display:flex; align-items:center; gap:8px;">
                <div style="display:flex; flex-direction:column; text-align:right;">
                  <span style="font-size:0.85rem; font-weight:700; color:var(--psk-navy);">${user.name}</span>
                  <span style="font-size:0.7rem; color:var(--text-muted);">${user.title}</span>
                </div>
                <button class="btn btn-secondary btn-sm" id="btnHeaderLogout" title="Sign out of officer workstation">
                  Officer Logout
                </button>
              </div>
            ` : `
              <button class="btn btn-primary btn-sm" id="btnHeaderLogin" style="font-weight:700;">
                🔐 Counter Officer Login
              </button>
            `}
          </div>
        </div>

        <!-- Secondary Government Navy Navigation Bar -->
        <nav class="gov-nav-bar">
          <div class="gov-nav-inner">
            <ul class="gov-nav-links">
              <li>
                <a class="gov-nav-link ${this.currentView === 'KIOSK' || this.currentView === 'RECEPTION' ? 'active' : ''}" data-nav="KIOSK">
                  <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"></path></svg>
                  🎫 Citizen Token Kiosk (No Login Required)
                </a>
              </li>
              <li>
                <a class="gov-nav-link ${this.currentView === 'TRACK' ? 'active' : ''}" data-nav="TRACK">
                  <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                  Track Application Status
                </a>
              </li>

              ${user ? `
                ${(user.role === 'ADMIN' || user.role === 'OFFICER_A') ? `
                  <li><a class="gov-nav-link ${this.currentView === 'OFFICER_A' ? 'active' : ''}" data-nav="OFFICER_A">Counter A (Biometrics)</a></li>
                ` : ''}
                ${(user.role === 'ADMIN' || user.role === 'OFFICER_B') ? `
                  <li><a class="gov-nav-link ${this.currentView === 'OFFICER_B' ? 'active' : ''}" data-nav="OFFICER_B">Counter B (Verification)</a></li>
                ` : ''}
                ${(user.role === 'ADMIN' || user.role === 'OFFICER_C') ? `
                  <li><a class="gov-nav-link ${this.currentView === 'OFFICER_C' ? 'active' : ''}" data-nav="OFFICER_C">Counter C (Granting)</a></li>
                ` : ''}
                ${user.role === 'ADMIN' ? `
                  <li><a class="gov-nav-link ${this.currentView === 'ADMIN' ? 'active' : ''}" data-nav="ADMIN">Superintendent Dashboard</a></li>
                ` : ''}
              ` : `
                <li><a class="gov-nav-link ${this.currentView === 'AUTH' ? 'active' : ''}" data-nav="AUTH">🔐 Staff Workstations Login</a></li>
              `}

              <li>
                <a href="?view=DISPLAY" target="_blank" class="gov-nav-link" style="color:var(--psk-yellow);" title="Open Digital TV Signage in new window">
                  📺 Public Display (TV)
                </a>
              </li>
            </ul>

            ${user ? `
              <div class="nav-user-indicator">
                <span>Active Workstation:</span>
                <span class="officer-badge-nav">${user.role}</span>
              </div>
            ` : `
              <div class="nav-user-indicator" style="color:#FFC72C; font-weight:700; font-size:0.75rem;">
                ● Public Touch Device Online
              </div>
            `}
          </div>
        </nav>
      </header>
    `;

    this.bindHeaderEvents(headerContainer);
  }

  bindHeaderEvents(headerContainer) {
    const links = headerContainer.querySelectorAll('.gov-nav-link[data-nav]');
    links.forEach(link => {
      link.addEventListener('click', () => {
        const target = link.dataset.nav;
        if (target === 'KIOSK') {
          this.switchView('KIOSK');
        } else if (target === 'TRACK') {
          this.switchView('TRACK');
        } else if (target === 'AUTH') {
          this.switchView('AUTH');
        } else {
          const u = window.pskAuth.getCurrentUser();
          if (u && (u.role === target || u.role === 'ADMIN')) {
            this.switchView(target);
          } else {
            this.switchView('AUTH');
            setTimeout(() => {
              const sel = document.getElementById('loginRoleSelect');
              if (sel) {
                sel.value = target;
                sel.dispatchEvent(new Event('change'));
              }
            }, 50);
          }
        }
      });
    });

    const brandLogo = headerContainer.querySelector('#navBrandLogo');
    const brandText = headerContainer.querySelector('#navBrandText');
    const handleHomeClick = () => {
      // Home always goes to Citizen Token Kiosk
      this.switchView('KIOSK');
    };
    if (brandLogo) brandLogo.addEventListener('click', handleHomeClick);
    if (brandText) brandText.addEventListener('click', handleHomeClick);

    const btnAudio = headerContainer.querySelector('#btnHeaderAudio');
    if (btnAudio) {
      btnAudio.addEventListener('click', () => {
        const isMuted = window.pskAudio.toggleMute();
        btnAudio.textContent = isMuted ? '🔇' : '🔔';
      });
    }

    const btnLogout = headerContainer.querySelector('#btnHeaderLogout');
    if (btnLogout) {
      btnLogout.addEventListener('click', () => {
        window.pskAuth.logout();
        // Return to Public Citizen Kiosk on logout
        this.switchView('KIOSK');
      });
    }

    const btnLogin = headerContainer.querySelector('#btnHeaderLogin');
    if (btnLogin) {
      btnLogin.addEventListener('click', () => {
        this.switchView('AUTH');
      });
    }
  }

  switchView(viewName, param = null) {
    this.currentView = viewName;
    this.renderHeader();
    this.renderCurrentView(param);
  }

  renderCurrentView(param = null) {
    const mainContainer = document.getElementById('mainAppContainer');
    if (!mainContainer) return;

    mainContainer.innerHTML = '';

    switch (this.currentView) {
      case 'AUTH':
        this.renderAuthView(mainContainer);
        break;

      case 'TRACK':
        window.PSKTrack.render(mainContainer, param);
        break;

      case 'ADMIN':
        window.PSKAdmin.render(mainContainer);
        break;

      case 'RECEPTION':
      case 'KIOSK':
        window.PSKKiosk.render(mainContainer);
        break;

      case 'OFFICER_A':
        window.PSKCounterA.render(mainContainer);
        break;

      case 'OFFICER_B':
        window.PSKCounterB.render(mainContainer);
        break;

      case 'OFFICER_C':
        window.PSKCounterC.render(mainContainer);
        break;

      case 'DISPLAY':
        window.PSKDisplay.render(mainContainer);
        break;

      default:
        this.renderAuthView(mainContainer);
    }
  }

  renderAuthView(container) {
    const captcha = window.pskAuth.generateCaptcha();

    container.innerHTML = `
      <div class="auth-wrapper">
        <div class="auth-card">
          <!-- Card Header (Dark Blue & Gold) -->
          <div class="auth-card-header">
            <svg class="auth-emblem-seal" viewBox="0 0 24 24" fill="#FFC72C">
              <path d="M12 2L4 6v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V6l-8-4zm0 4a3 3 0 110 6 3 3 0 010-6zm4 11.2a7.97 7.97 0 01-8 0v-1.4c0-1.33 2.67-2 4-2s4 .67 4 2v1.4z"/>
            </svg>
            <h2 class="auth-card-title">Officer Authentication Portal</h2>
            <div class="auth-card-subtitle">Passport Seva Kendra • Regional Office DEL-01</div>
          </div>

          <!-- Card Form (Crisp White) -->
          <div class="auth-card-body">
            <form id="officerLoginForm" class="auth-form" onsubmit="event.preventDefault();">
              <div class="form-group">
                <label class="form-label">Operating Desk / Designation *</label>
                <select id="loginRoleSelect" class="form-select" required>
                  <option value="ADMIN">Station Superintendent (Station In-Charge)</option>
                  <option value="RECEPTION">Reception & Token Issuance Officer</option>
                  <option value="OFFICER_A">Counter A Officer (Biometrics & Docs)</option>
                  <option value="OFFICER_B">Counter B Officer (Verification - APO)</option>
                  <option value="OFFICER_C">Counter C Officer (Granting Authority - DPO)</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Officer Username *</label>
                <input type="text" id="loginUsername" class="form-input" placeholder="e.g. admin" value="admin" required autocomplete="username">
              </div>

              <div class="form-group">
                <label class="form-label">Security Password *</label>
                <input type="password" id="loginPassword" class="form-input" placeholder="Enter password" value="admin123" required autocomplete="current-password">
              </div>

              <!-- Security Captcha -->
              <div class="form-group">
                <label class="form-label">
                  <span>Security Verification Code (CAPTCHA) *</span>
                  <span class="text-gold" style="font-size:0.75rem;">Click code to reload</span>
                </label>
                <div class="captcha-container">
                  <div class="captcha-display" id="captchaBox" title="Click to reload CAPTCHA">${captcha}</div>
                  <input type="text" id="captchaInput" class="form-input text-mono" placeholder="Enter Code" value="${captcha}" required style="max-width:180px; letter-spacing:2px; text-transform:uppercase;">
                </div>
              </div>

              <div id="loginErrorMsg" style="display:none; color:#B91C1C; font-size:0.8rem; background:#FEE2E2; border:1px solid #FCA5A5; padding:8px 12px; border-radius:4px;"></div>

              <button type="submit" id="btnLoginSubmit" class="btn btn-primary" style="padding:12px; font-size:0.95rem; width:100%;">
                <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path></svg>
                Authenticate & Enter Station Desk
              </button>
            </form>

            <!-- Formal Station Credential Directory -->
            <div class="auth-ref-box">
              <div class="auth-ref-title">
                <span>Station Officer Account Directory</span>
                <span class="badge badge-normal" style="font-size:0.65rem;">Authorized</span>
              </div>
              <table class="auth-ref-table">
                <tbody>
                  <tr data-user="admin" data-pass="admin123" data-role="ADMIN">
                    <td>Superintendent</td>
                    <td>admin</td>
                    <td>admin123</td>
                  </tr>
                  <tr data-user="reception" data-pass="reception123" data-role="RECEPTION">
                    <td>Token Kiosk</td>
                    <td>reception</td>
                    <td>reception123</td>
                  </tr>
                  <tr data-user="officer_a" data-pass="officer123" data-role="OFFICER_A">
                    <td>Counter A (Biometrics)</td>
                    <td>officer_a</td>
                    <td>officer123</td>
                  </tr>
                  <tr data-user="officer_b" data-pass="officer123" data-role="OFFICER_B">
                    <td>Counter B (Verification)</td>
                    <td>officer_b</td>
                    <td>officer123</td>
                  </tr>
                  <tr data-user="officer_c" data-pass="officer123" data-role="OFFICER_C">
                    <td>Counter C (Granting)</td>
                    <td>officer_c</td>
                    <td>officer123</td>
                  </tr>
                </tbody>
              </table>
              <div style="margin-top:10px; text-align:center;">
                <a id="btnAuthTrackLink" style="font-size:0.8rem; font-weight:700; color:var(--psk-navy); cursor:pointer; text-decoration:underline;">
                  🔍 Citizen? Click here to Track Application Status
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Captcha reload
    const captchaBox = container.querySelector('#captchaBox');
    const captchaInput = container.querySelector('#captchaInput');
    if (captchaBox) {
      captchaBox.addEventListener('click', () => {
        const c = window.pskAuth.generateCaptcha();
        captchaBox.textContent = c;
        if (captchaInput) captchaInput.value = c;
      });
    }

    // Role select auto-sync username hint
    const roleSelect = container.querySelector('#loginRoleSelect');
    const userInput = container.querySelector('#loginUsername');
    const passInput = container.querySelector('#loginPassword');

    if (roleSelect) {
      roleSelect.addEventListener('change', () => {
        const val = roleSelect.value;
        if (val === 'ADMIN') { userInput.value = 'admin'; passInput.value = 'admin123'; }
        else if (val === 'RECEPTION') { userInput.value = 'reception'; passInput.value = 'reception123'; }
        else if (val === 'OFFICER_A') { userInput.value = 'officer_a'; passInput.value = 'officer123'; }
        else if (val === 'OFFICER_B') { userInput.value = 'officer_b'; passInput.value = 'officer123'; }
        else if (val === 'OFFICER_C') { userInput.value = 'officer_c'; passInput.value = 'officer123'; }
      });
    }

    // Quick Directory Click
    const refRows = container.querySelectorAll('.auth-ref-table tr[data-user]');
    refRows.forEach(row => {
      row.addEventListener('click', () => {
        if (userInput) userInput.value = row.dataset.user;
        if (passInput) passInput.value = row.dataset.pass;
        if (roleSelect) roleSelect.value = row.dataset.role;
      });
    });

    const trackLink = container.querySelector('#btnAuthTrackLink');
    if (trackLink) {
      trackLink.addEventListener('click', () => {
        this.switchView('TRACK');
      });
    }

    // Form submission with real database auth
    const form = container.querySelector('#officerLoginForm');
    const errorMsg = container.querySelector('#loginErrorMsg');
    const submitBtn = container.querySelector('#btnLoginSubmit');

    if (form) {
      form.addEventListener('submit', async () => {
        const username = userInput?.value.trim();
        const password = passInput?.value.trim();
        const role = roleSelect?.value;
        const enteredCaptcha = captchaInput?.value.trim().toUpperCase();

        if (enteredCaptcha !== window.pskAuth.captchaCode.toUpperCase()) {
          if (errorMsg) {
            errorMsg.textContent = "Security verification code (CAPTCHA) does not match. Please re-enter.";
            errorMsg.style.display = 'block';
          }
          return;
        }

        if (errorMsg) errorMsg.style.display = 'none';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = `Validating with database...`;
        }

        try {
          const user = await window.pskAuth.login(username, password, role);
          this.switchView(user.role);
        } catch (err) {
          if (errorMsg) {
            errorMsg.textContent = err.message || "Authentication error";
            errorMsg.style.display = 'block';
          }
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `
              <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path></svg>
              Authenticate & Enter Station Desk
            `;
          }
        }
      });
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.pskApp = new PSKApplication();
});
