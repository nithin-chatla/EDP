/* ==========================================================================
   Passport Seva Kendra (PSK) - Reception & Token Generation Module
   Official Government of India • Ministry of External Affairs
   ========================================================================== */

const PSKKiosk = {
  selectedCategory: 'NORMAL',

  render(container) {
    const state = window.pskState.getState();
    const stageAQueue = window.pskState.getStageQueue('A');
    const stageBQueue = window.pskState.getStageQueue('B');
    const stageCQueue = window.pskState.getStageQueue('C');

    container.innerHTML = `
      <div class="kiosk-grid">
        <!-- Left: Official Intake & Token Generation Terminal -->
        <div class="psk-card kiosk-form-card">
          <div class="card-header" style="flex-direction:column; align-items:flex-start; gap:6px;">
            <div class="flex-between" style="width:100%;">
              <h2 class="card-title" style="font-size:1.2rem;">
                <svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"></path></svg>
                Citizen Self-Service Token Generation • नागरिक स्व-सेवा टोकन
              </h2>
              <span class="badge badge-normal" style="font-size:0.75rem; background:#002B49; color:#FFC72C; border:1px solid #FFC72C;">Public Touch Terminal</span>
            </div>
            <div style="font-size:0.82rem; color:var(--text-secondary); line-height:1.4;">
              Touch screen terminal • <strong>No login required</strong>. Enter your application details below to generate your token slip. Your details will be instantly routed to the assigned counter workstation.
            </div>
          </div>

          <form id="kioskTokenForm" class="kiosk-form-grid" onsubmit="event.preventDefault();">
            <!-- Priority Category Selection -->
            <div class="category-selector-group">
              <label class="form-label">
                <span>Application Priority Category *</span>
                <span class="text-gold" style="font-size:0.75rem;">Tatkaal and Senior citizens route to priority queue</span>
              </label>
              <div class="category-options">
                <div class="category-radio-card active" data-cat="NORMAL">
                  <span class="category-badge-pill badge-normal">Standard</span>
                  <div class="category-radio-title">Normal Citizen</div>
                  <div class="category-radio-desc">General appointments, fresh & re-issue applications</div>
                </div>

                <div class="category-radio-card tatkaal" data-cat="TATKAAL">
                  <span class="category-badge-pill badge-tatkaal">High Priority</span>
                  <div class="category-radio-title">Tatkaal Fast-Track</div>
                  <div class="category-radio-desc">Expedited 1-3 business day urgent processing</div>
                </div>

                <div class="category-radio-card" data-cat="SENIOR_CITIZEN">
                  <span class="category-badge-pill badge-senior">Special Category</span>
                  <div class="category-radio-title">Senior / PwD / Infant</div>
                  <div class="category-radio-desc">Age 60+, differently abled, or infants under 4 years</div>
                </div>
              </div>
            </div>

            <!-- Form Fields -->
            <div class="form-group">
              <label class="form-label">Application Reference Number (ARN) *</label>
              <input type="text" id="kioskArn" class="form-input text-mono" placeholder="ARN-26XXXXXXXXXX" value="ARN-26${Math.floor(1000000000 + Math.random() * 9000000000)}" required>
            </div>

            <div class="form-group">
              <label class="form-label">Applicant Full Name (As per Aadhaar/Records) *</label>
              <input type="text" id="kioskName" class="form-input" placeholder="Enter applicant full name" required>
            </div>

            <div class="form-group">
              <label class="form-label">Contact Mobile Number (For Official SMS Updates) *</label>
              <input type="tel" id="kioskPhone" class="form-input" placeholder="+91 98XXXXXXXX" value="+91 98" required>
            </div>

            <div class="form-group">
              <label class="form-label">Passport Service Category *</label>
              <select id="kioskService" class="form-select">
                <option value="Fresh Passport (36 Pages Ordinary)">Fresh Passport (36 Pages Ordinary)</option>
                <option value="Fresh Passport (60 Pages Jumbo Booklet)">Fresh Passport (60 Pages Jumbo Booklet)</option>
                <option value="Re-issue / Expired Passport">Re-issue / Expired Passport</option>
                <option value="Re-issue / Exhaustion of Pages">Re-issue / Exhaustion of Pages</option>
                <option value="Police Clearance Certificate (PCC)">Police Clearance Certificate (PCC)</option>
                <option value="Minor Passport (Under 18 Years)">Minor Passport (Under 18 Years)</option>
              </select>
            </div>

            <div class="form-group" style="grid-column: span 2; margin-top: 6px;">
              <button type="button" id="btnIssueToken" class="btn btn-primary" style="width: 100%; padding: 14px; font-size: 1rem;">
                <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4"></path></svg>
                🖨️ Generate Official Token Slip & Send Details to Counter
              </button>
            </div>
          </form>
        </div>

        <!-- Right: Live Waiting Room Status -->
        <div class="psk-card kiosk-status-card">
          <div class="card-header">
            <h2 class="card-title">
              <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
              Station Queue Tally
            </h2>
            <span class="badge badge-normal">Live Sync</span>
          </div>

          <div class="kiosk-metrics-grid">
            <div class="kiosk-metric-box">
              <span class="metric-num text-gold">${state.tokens.length}</span>
              <span class="metric-lbl">Total Tokens Today</span>
            </div>
            <div class="kiosk-metric-box">
              <span class="metric-num text-saffron">${stageAQueue.length}</span>
              <span class="metric-lbl">Waiting Counter A</span>
            </div>
            <div class="kiosk-metric-box">
              <span class="metric-num">${stageBQueue.length}</span>
              <span class="metric-lbl">Waiting Counter B</span>
            </div>
            <div class="kiosk-metric-box">
              <span class="metric-num text-green">${stageCQueue.length}</span>
              <span class="metric-lbl">Waiting Counter C</span>
            </div>
          </div>

          <!-- Recently Generated Tokens -->
          <div style="margin-top: 10px;">
            <div class="queue-section-header" style="margin-bottom: 12px;">
              <span>Recently Checked-In Applicants</span>
              <span class="text-gold">${state.tokens.length} total</span>
            </div>
            <div class="recent-tokens-list">
              ${this.renderRecentTokens(state.tokens)}
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(container);
  },

  renderRecentTokens(tokens) {
    if (!tokens || tokens.length === 0) {
      return `
        <div style="text-align:center; padding:32px 16px; color:var(--text-secondary);">
          <div style="font-size:1.8rem; margin-bottom:8px;">🎫</div>
          <p style="font-size:0.85rem;">No active tokens in queue.</p>
          <p style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">Complete applicant check-in above to issue the first token.</p>
        </div>
      `;
    }

    const sorted = [...tokens].sort((a, b) => (b.createdAt || b.created_at) - (a.createdAt || a.created_at)).slice(0, 8);

    return sorted.map(t => {
      let badgeClass = 'badge-normal';
      let circleClass = '';
      if (t.category === 'TATKAAL') { badgeClass = 'badge-tatkaal'; circleClass = 'tatkaal'; }
      else if (t.category === 'SENIOR_CITIZEN') { badgeClass = 'badge-senior'; circleClass = 'senior'; }

      const timeStr = t.createdTimeStr || new Date(t.createdAt || t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const counterName = t.assignedCounterName || (t.counterId ? `Counter ${t.counterId}` : 'Counter A-01');

      return `
        <div class="recent-token-row">
          <div class="token-row-left">
            <div class="token-circle-badge ${circleClass}">${t.id}</div>
            <div class="token-row-info">
              <span class="token-row-name">${t.applicantName || t.applicant_name}</span>
              <span class="token-row-arn">${t.arn} • <strong class="text-gold">${counterName}</strong> • ${timeStr}</span>
            </div>
          </div>
          <div style="text-align:right;">
            <span class="badge ${badgeClass}">${t.category}</span>
            <div style="font-size:0.7rem; color:var(--text-muted); margin-top:3px;">${t.status}</div>
          </div>
        </div>
      `;
    }).join('');
  },

  bindEvents(container) {
    const cards = container.querySelectorAll('.category-radio-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        cards.forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.selectedCategory = card.dataset.cat;
      });
    });

    // Issue Token Button
    const btnIssue = container.querySelector('#btnIssueToken');
    if (btnIssue) {
      btnIssue.addEventListener('click', async () => {
        const name = container.querySelector('#kioskName').value.trim();
        const arn = container.querySelector('#kioskArn').value.trim();
        const phone = container.querySelector('#kioskPhone').value.trim();
        const service = container.querySelector('#kioskService').value;

        if (!name) {
          alert("Please enter the applicant's full name as per identity documents.");
          return;
        }

        btnIssue.disabled = true;
        btnIssue.innerHTML = `<span class="pulse-dot"></span> Generating Official Token...`;

        try {
          const token = await window.pskState.issueToken({
            arn,
            applicantName: name,
            applicantPhone: phone,
            serviceType: service,
            category: this.selectedCategory,
            createdBy: "Citizen Self-Service Kiosk (Office Device)"
          });

          // Play procedural chime
          if (window.pskAudio) {
            window.pskAudio.playChime();
          }

          // Show printable slip modal
          this.showReceiptModal(token);

          // Reset name and generate new ARN
          container.querySelector('#kioskName').value = '';
          container.querySelector('#kioskArn').value = `ARN-26${Math.floor(1000000000 + Math.random() * 9000000000)}`;
        } catch (err) {
          alert("Failed to issue token: " + err.message);
        } finally {
          btnIssue.disabled = false;
          btnIssue.innerHTML = `
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4"></path></svg>
            🖨️ Generate Official Token Slip & Send Details to Counter
          `;
        }
      });
    }
  },

  showReceiptModal(token) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'receiptModal';

    const estWait = token.category === 'TATKAAL' ? '0 - 5 Minutes' : token.category === 'SENIOR_CITIZEN' ? '3 - 8 Minutes' : '5 - 12 Minutes';
    const lounge = "Waiting Lounge A (Zone 1 - Ground Floor)";
    const assignedCounter = token.assignedCounterName || (token.counterId ? `Counter ${token.counterId}` : 'Counter A-01');
    const assignedOfficer = token.assignedOfficer || 'Vikram Malhotra';
    const timeFormatted = token.createdTimeStr || new Date(token.createdAt || token.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const isCalledNow = token.status === 'CALLED';

    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 480px; padding: 24px;">
        <div class="flex-between" style="margin-bottom: 16px;">
          <span style="font-size:0.85rem; font-weight:700; color:var(--gold-light);">OFFICIAL PASSPORT SEVA TOKEN SLIP</span>
          <button class="btn btn-secondary btn-sm" id="btnCloseModal">✕ Close</button>
        </div>

        <div class="receipt-paper">
          <div class="receipt-header">
            <svg class="receipt-emblem" viewBox="0 0 24 24" fill="#002244">
              <path d="M12 2L4 6v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V6l-8-4zm0 4a3 3 0 110 6 3 3 0 010-6zm4 11.2a7.97 7.97 0 01-8 0v-1.4c0-1.33 2.67-2 4-2s4 .67 4 2v1.4z"/>
            </svg>
            <div class="receipt-title">Queue MAnagement System for Passport Seva Kendra</div>
            <div class="receipt-subtitle">Ministry of External Affairs • Govt of India</div>
            <div style="font-size: 0.7rem; color: #475569; margin-top:2px;">Station DEL-01 (New Delhi Central)</div>
          </div>

          <!-- Highlighted Token & Category Callout -->
          <div class="receipt-token-callout">
            <div class="receipt-token-id">${token.id}</div>
            <div class="receipt-category-tag">${token.category} PRIORITY</div>
          </div>

          <!-- Prominent Assigned Counter & Time Callout Box -->
          <div style="background:#FFFBEB; border:2px solid var(--psk-yellow-dark, #D97706); border-radius:6px; padding:12px; margin:14px 0; text-align:center;">
            <div style="font-size:0.75rem; text-transform:uppercase; font-weight:800; color:#92400E; letter-spacing:1px;">
              ASSIGNED COUNTER & TIME
            </div>
            <div style="font-size:1.6rem; font-weight:900; color:#002B49; font-family:var(--font-heading); margin:4px 0;">
              ${assignedCounter}
            </div>
            <div style="font-size:0.85rem; font-weight:700; color:#1E293B;">
              Officer: ${assignedOfficer} • Issue Time: <span style="color:#002B49;">${timeFormatted}</span>
            </div>
            <div style="margin-top:6px; font-size:0.78rem; font-weight:700; padding:4px 8px; border-radius:4px; display:inline-block; background:${isCalledNow ? '#DC2626; color:#FFFFFF;' : '#047857; color:#FFFFFF;'}">
              ${isCalledNow ? '📢 NOW CALLING - PROCEED DIRECTLY TO COUNTER' : '⏳ QUEUED - PLEASE WAIT IN LOUNGE A'}
            </div>
          </div>

          <table class="receipt-table">
            <tr>
              <td>Applicant Name</td>
              <td><strong>${token.applicantName || token.applicant_name}</strong></td>
            </tr>
            <tr>
              <td>ARN Number</td>
              <td><span style="font-family:var(--font-mono); font-weight:700;">${token.arn}</span></td>
            </tr>
            <tr>
              <td>Service Applied</td>
              <td>${token.serviceType || token.service_type}</td>
            </tr>
            <tr>
              <td>Assigned Counter</td>
              <td><strong>${assignedCounter} (Stage A - Biometrics & Docs)</strong></td>
            </tr>
            <tr>
              <td>Issue Timestamp</td>
              <td><strong>${timeFormatted}</strong></td>
            </tr>
            <tr>
              <td>Waiting Lounge</td>
              <td>${lounge}</td>
            </tr>
            <tr>
              <td>Est. Wait Time</td>
              <td>${estWait}</td>
            </tr>
          </table>

          <div class="receipt-barcode">
            <svg viewBox="0 0 280 36" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="3" height="36" fill="#000"/>
              <rect x="6" y="0" width="2" height="36" fill="#000"/>
              <rect x="12" y="0" width="5" height="36" fill="#000"/>
              <rect x="20" y="0" width="3" height="36" fill="#000"/>
              <rect x="26" y="0" width="7" height="36" fill="#000"/>
              <rect x="36" y="0" width="2" height="36" fill="#000"/>
              <rect x="42" y="0" width="5" height="36" fill="#000"/>
              <rect x="50" y="0" width="3" height="36" fill="#000"/>
              <rect x="56" y="0" width="6" height="36" fill="#000"/>
              <rect x="66" y="0" width="2" height="36" fill="#000"/>
              <rect x="72" y="0" width="6" height="36" fill="#000"/>
              <rect x="82" y="0" width="3" height="36" fill="#000"/>
              <rect x="88" y="0" width="5" height="36" fill="#000"/>
              <rect x="96" y="0" width="2" height="36" fill="#000"/>
              <rect x="102" y="0" width="7" height="36" fill="#000"/>
              <rect x="112" y="0" width="3" height="36" fill="#000"/>
              <rect x="118" y="0" width="6" height="36" fill="#000"/>
              <rect x="128" y="0" width="2" height="36" fill="#000"/>
              <rect x="134" y="0" width="5" height="36" fill="#000"/>
              <rect x="142" y="0" width="3" height="36" fill="#000"/>
              <rect x="148" y="0" width="7" height="36" fill="#000"/>
              <rect x="158" y="0" width="2" height="36" fill="#000"/>
              <rect x="164" y="0" width="5" height="36" fill="#000"/>
              <rect x="172" y="0" width="3" height="36" fill="#000"/>
              <rect x="178" y="0" width="6" height="36" fill="#000"/>
              <rect x="188" y="0" width="2" height="36" fill="#000"/>
              <rect x="194" y="0" width="7" height="36" fill="#000"/>
              <rect x="204" y="0" width="3" height="36" fill="#000"/>
              <rect x="210" y="0" width="5" height="36" fill="#000"/>
              <rect x="218" y="0" width="2" height="36" fill="#000"/>
              <rect x="224" y="0" width="6" height="36" fill="#000"/>
              <rect x="234" y="0" width="3" height="36" fill="#000"/>
              <rect x="240" y="0" width="7" height="36" fill="#000"/>
              <rect x="250" y="0" width="2" height="36" fill="#000"/>
              <rect x="256" y="0" width="5" height="36" fill="#000"/>
              <rect x="264" y="0" width="3" height="36" fill="#000"/>
              <rect x="270" y="0" width="6" height="36" fill="#000"/>
            </svg>
            <div style="font-family:var(--font-mono); font-size:0.75rem; letter-spacing:1px; margin-top:4px;">* ${token.arn} *</div>
          </div>

          <div class="receipt-footer-notes">
            Please watch the Digital Display Board in Waiting Lounge A.<br>
            Track your live queue position at <strong>Track Application Status</strong>
          </div>
        </div>

        <div class="flex-between" style="margin-top: 20px;">
          <button class="btn btn-secondary" id="btnTrackLiveApplication">🔍 Track Live Application</button>
          <button class="btn btn-primary" onclick="window.print()">🖨️ Print Slip</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('#btnCloseModal').addEventListener('click', () => overlay.remove());

    overlay.querySelector('#btnTrackLiveApplication').addEventListener('click', () => {
      overlay.remove();
      if (window.pskApp) {
        window.pskApp.switchView('TRACK', token.id);
      }
    });
  }
};

window.PSKKiosk = PSKKiosk;
