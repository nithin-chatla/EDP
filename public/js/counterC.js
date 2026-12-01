/* ==========================================================================
   Passport Seva Kendra (PSK) - Counter C (Granting Officer - GO) Module
   Official Government of India • Ministry of External Affairs
   Theme: White, Dark Blue (#002B49), and Yellow (#FFC72C)
   ========================================================================== */

const PSKCounterC = {
  currentCounterId: 'C-01',
  activeToken: null,

  render(container) {
    const state = window.pskState.getState();
    const countersC = (state.counters || []).filter(c => c.stage === 'C');
    
    const currentCounter = (state.counters || []).find(c => c.id === this.currentCounterId) || countersC[0] || { id: 'C-01', counter_name: 'Counter C-01', name: 'Counter C-01' };
    this.currentCounterId = currentCounter.id;

    // Active token in service
    this.activeToken = (state.tokens || []).find(t => t.id === (currentCounter.current_token_id || currentCounter.currentTokenId) && (t.status === 'CALLED' || t.status === 'IN_SERVICE'));
    if (!this.activeToken) {
      this.activeToken = (state.tokens || []).find(t => 
        (t.counterId === currentCounter.id || t.counter_id === currentCounter.id) && 
        (t.currentStage === 'C' || t.current_stage === 'C') && 
        t.status === 'CALLED'
      );
    }

    // Waiting queue and held applications for Counter C
    const queueC = window.pskState.getStageQueue('C');
    const heldC = window.pskState.getStageHeldTokens('C');

    container.innerHTML = `
      <div class="counter-layout">
        <!-- Left: Queue Sidebar -->
        <aside class="counter-sidebar">
          <div class="counter-selector-bar">
            <div>
              <span style="font-size:0.75rem; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Granting Bench</span>
              <div style="font-weight:800; color:var(--psk-navy); font-family:var(--font-heading);">${currentCounter.counter_name || currentCounter.name}</div>
            </div>
            <select id="selectCounterC" class="counter-dropdown-select">
              ${countersC.map(c => `
                <option value="${c.id}" ${c.id === this.currentCounterId ? 'selected' : ''}>${c.counter_name || c.name} (${c.status})</option>
              `).join('')}
            </select>
          </div>

          <div class="queue-list-container">
            <!-- Active Waiting Queue -->
            <div class="queue-section-header">
              <span>Ready for Sovereign Grant</span>
              <span class="badge badge-normal">${queueC.length} Waiting</span>
            </div>

            <div class="queue-cards-wrapper" id="waitingQueueListC">
              ${this.renderQueueList(queueC)}
            </div>

            <!-- Held / Suspended Queue -->
            <div class="queue-section-header" style="margin-top:16px; border-top:1px solid var(--border-light); padding-top:12px;">
              <span style="color:#D97706;">⚠️ On Hold Files</span>
              <span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A;">${heldC.length} Held</span>
            </div>

            <div class="held-cards-wrapper" id="heldQueueListC">
              ${this.renderHeldList(heldC)}
            </div>
          </div>
        </aside>

        <!-- Right: Counter C Workspace -->
        <main class="counter-main-panel">
          <div class="counter-toolbar">
            <div class="current-serving-box">
              <div class="serving-pulse-ring ${this.activeToken ? '' : 'empty'}">
                ${this.activeToken ? this.activeToken.id : '--'}
              </div>
              <div class="serving-meta">
                <span class="serving-meta-title">Granting File</span>
                <span class="serving-meta-name">${this.activeToken ? this.activeToken.applicantName : 'No Granting File Open'}</span>
                ${this.activeToken ? `<span class="text-gold" style="font-size:0.8rem; font-weight:700;">${this.activeToken.arn} • ${this.activeToken.serviceType}</span>` : ''}
              </div>
            </div>

            <div class="counter-btn-cluster">
              <button class="btn btn-secondary" id="btnRecallC" ${this.activeToken ? '' : 'disabled'}>
                🔔 Recall
              </button>
              <button class="btn btn-primary" id="btnCallNextC">
                📢 Call Next File
              </button>
            </div>
          </div>

          <!-- Active Granting Dossier or Empty State -->
          ${this.activeToken ? this.renderActiveGrantDossier(this.activeToken) : this.renderEmptyState(queueC.length)}
        </main>
      </div>
    `;

    this.bindEvents(container);
  },

  renderQueueList(queue) {
    if (!queue || queue.length === 0) {
      return `<p class="text-muted" style="text-align:center; padding: 20px 10px; font-size:0.82rem;">No applicants waiting for Granting.</p>`;
    }

    const now = Date.now();

    return queue.map(token => {
      const waitMins = Math.floor((now - (token.createdAt || token.created_at || now)) / 60000);
      const isBreach = waitMins >= 15;

      let badgeClass = 'badge-normal';
      if (token.category === 'TATKAAL') badgeClass = 'badge-tatkaal';
      else if (token.category === 'SENIOR_CITIZEN') badgeClass = 'badge-senior';

      const isForMe = token.counterId === this.currentCounterId;

      return `
        <div class="token-queue-card queue-clickable-card ${isBreach ? 'sla-breach' : ''}" data-token-id="${token.id}" title="Click to immediately open file at Counter ${this.currentCounterId}">
          <div class="card-token-top">
            <span class="card-token-id">${token.id}</span>
            <div style="display:flex; align-items:center; gap:4px;">
              ${isForMe ? `<span class="badge" style="background:#EFF6FF; color:#1D4ED8; font-size:0.68rem; padding:2px 6px;">Transferred Here</span>` : ''}
              <span class="badge ${badgeClass}">${token.category}</span>
            </div>
          </div>
          <div class="card-token-bottom">
            <span style="font-weight:700; color:var(--psk-navy);">${token.applicantName}</span>
            <span class="card-token-wait ${isBreach ? 'text-urgent' : ''}">⏱️ ${waitMins}m wait</span>
          </div>
        </div>
      `;
    }).join('');
  },

  renderHeldList(held) {
    if (!held || held.length === 0) {
      return `<p class="text-muted" style="text-align:center; padding: 14px 10px; font-size:0.8rem;">No applications on hold at Counter C.</p>`;
    }

    return held.map(token => {
      return `
        <div class="token-queue-card hold" style="border-left-color:#D97706; background:#FFFBEB;">
          <div class="card-token-top">
            <span class="card-token-id" style="color:#92400E;">${token.id}</span>
            <span class="badge" style="background:#FEF3C7; color:#92400E; font-size:0.7rem;">ON HOLD</span>
          </div>
          <div style="font-size:0.8rem; font-weight:700; color:#1E293B; margin-top:2px;">
            ${token.applicantName}
          </div>
          <div style="font-size:0.72rem; color:#B45309; line-height:1.3; margin:4px 0;">
            Reason: <strong>${token.holdReason || 'Query Pending'}</strong>
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:6px;">
            <button class="btn btn-warning btn-sm btn-resume-token" data-token-id="${token.id}" style="background:#D97706; color:#FFFFFF; border:none; padding:4px 10px; font-size:0.75rem;">
              ▶ Resume File
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderEmptyState(queueCount) {
    return `
      <div class="psk-card" style="text-align:center; padding: 60px 20px;">
        <div style="font-size: 3rem; margin-bottom: 16px;">🎖️</div>
        <h3 style="font-family:var(--font-heading); font-size:1.4rem; color:var(--psk-navy); margin-bottom: 8px;">Granting Officer Bench Ready</h3>
        <p class="text-secondary" style="max-width: 480px; margin: 0 auto 24px; font-size:0.9rem;">
          There are currently <strong>${queueCount} file(s)</strong> scrutinized and ready for final statutory approval under the Passports Act, 1967.
        </p>
        <button class="btn btn-primary" id="btnEmptyCallNextC" style="padding: 12px 28px; font-size:1rem;">
          📢 Call Next for Final Decision
        </button>
      </div>
    `;
  },

  renderActiveGrantDossier(token) {
    const voNotes = token.voNotes || "Scrutinized. All originals found genuine.";
    const pv = token.policeVerificationType || token.police_verification_type || "PRE";

    return `
      <div class="applicant-dossier">
        <div class="card-header" style="margin-bottom:0;">
          <div>
            <h3 class="card-title">
              <svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
              Final Granting Authority: ${token.applicantName}
            </h3>
            <span class="text-secondary" style="font-size:0.82rem;">Application ARN: <strong style="color:var(--psk-navy); font-family:var(--font-mono);">${token.arn}</strong> • ${token.serviceType}</span>
          </div>
          <div class="flex-gap-sm">
            <span class="badge badge-normal" style="background:#F0FDF4; color:#15803D; border:1px solid #BBF7D0;">PV Route: ${pv}</span>
            <span class="badge ${token.category === 'TATKAAL' ? 'badge-tatkaal' : 'badge-normal'}">${token.category}</span>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:20px;">
          <!-- Audit Clearance Checklist from Stages A and B -->
          <div style="background:#F8FAFC; padding:18px; border-radius:var(--radius-sm); border:1px solid var(--border-color); display:grid; grid-template-columns:1fr 1fr; gap:16px;">
            <div>
              <div style="font-size:0.75rem; text-transform:uppercase; color:var(--text-muted); font-weight:700; margin-bottom:4px;">Counter A (Biometrics & Docs)</div>
              <div style="font-weight:700; color:#15803D;">✓ Live Photo & 10-Finger Biometrics Enrolled (98%)</div>
              <div class="text-secondary" style="font-size:0.75rem; margin-top:2px;">Digital fee receipt and KYC proofs validated</div>
            </div>
            <div>
              <div style="font-size:0.75rem; text-transform:uppercase; color:var(--text-muted); font-weight:700; margin-bottom:4px;">Counter B (Verification Officer)</div>
              <div style="font-weight:700; color:#15803D;">✓ Physical Originals Scrutinized & Authenticated</div>
              <div style="font-size:0.78rem; color:#92400E; margin-top:2px; font-style:italic;">"${voNotes}"</div>
            </div>
          </div>

          <!-- Police Verification Mode Summary -->
          <div class="form-group">
            <label class="form-label">Police Verification (PV) Clearance Determination</label>
            <div style="padding:12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:var(--radius-sm); font-size:0.85rem;">
              ${pv === 'PRE' ? '🔍 <strong>Pre-Police Verification:</strong> System will initiate electronic police inquiry to SP / Police Commissioner office before booklet printing.' :
                pv === 'POST' ? '⚡ <strong>Post-Police Verification (Tatkaal / Govt):</strong> Passport will be printed & dispatched immediately. Police inquiry runs concurrently.' :
                '🛡️ <strong>Exempt from Police Verification:</strong> Granted under Passports Act statutory exemption clause.'}
            </div>
          </div>

          <!-- Granting Remarks -->
          <div class="form-group">
            <label class="form-label">Granting Officer Sovereign Statutory Sign-Off Remarks</label>
            <textarea id="goRemarks" class="form-input" rows="2" placeholder="e.g. Approved for issuance of 36-page Ordinary Passport. File dispatched to Security Printing Press.">Approved for issuance of 36-page Ordinary Passport booklet under Passports Act, 1967.</textarea>
          </div>

          <!-- Action Buttons -->
          <div style="padding-top: 16px; border-top: 1px solid var(--border-color); display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
            <div class="flex-gap-sm">
              <button class="btn btn-secondary" id="btnHoldC">⚠️ Put on Hold</button>
              <button class="btn btn-danger btn-sm" id="btnEscalateC" style="background:#DC2626; color:#FFFFFF; border:none;">🚨 Escalate</button>
            </div>
            <button class="btn btn-primary" id="btnGrantPassport" style="padding: 12px 30px; font-size:1rem; font-weight:800; background:linear-gradient(135deg, #002B49 0%, #001A2C 100%); border-color:#FFC72C;">
              🏆 Approve & Grant Passport ➔
            </button>
          </div>
        </div>
      </div>
    `;
  },

  bindEvents(container) {
    const selectCounter = container.querySelector('#selectCounterC');
    if (selectCounter) {
      selectCounter.addEventListener('change', (e) => {
        this.currentCounterId = e.target.value;
        this.render(container);
      });
    }

    const btnCallNext = container.querySelector('#btnCallNextC');
    if (btnCallNext) {
      btnCallNext.addEventListener('click', () => this.handleCallNext(container));
    }

    const btnEmptyCall = container.querySelector('#btnEmptyCallNextC');
    if (btnEmptyCall) {
      btnEmptyCall.addEventListener('click', () => this.handleCallNext(container));
    }

    // Direct click on queue cards to select applicant file
    const queueCards = container.querySelectorAll('.queue-clickable-card');
    queueCards.forEach(card => {
      card.addEventListener('click', async () => {
        const tokenId = card.dataset.tokenId;
        if (!tokenId) return;
        try {
          await window.pskState.selectToken(this.currentCounterId, tokenId);
          this.render(container);
        } catch (err) {
          alert("Error selecting token: " + err.message);
        }
      });
    });

    // Resume tokens from hold
    const resumeButtons = container.querySelectorAll('.btn-resume-token');
    resumeButtons.forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const tokenId = btn.dataset.tokenId;
        if (!tokenId) return;
        try {
          await window.pskState.updateToken(tokenId, {
            action: 'RESUME',
            counterId: this.currentCounterId,
            officer: `Counter ${this.currentCounterId}`
          });
          this.render(container);
        } catch (err) {
          alert("Error resuming application: " + err.message);
        }
      });
    });

    const btnRecall = container.querySelector('#btnRecallC');
    if (btnRecall && this.activeToken) {
      btnRecall.addEventListener('click', async () => {
        btnRecall.disabled = true;
        await window.pskState.updateToken(this.activeToken.id, { action: "RECALL" });
        btnRecall.disabled = false;
      });
    }

    // Grant Passport Button
    const btnGrant = container.querySelector('#btnGrantPassport');
    if (btnGrant && this.activeToken) {
      btnGrant.addEventListener('click', async () => {
        btnGrant.disabled = true;
        btnGrant.innerHTML = `<span class="pulse-dot"></span> Generating Sovereign Grant Slip...`;

        const remarks = container.querySelector('#goRemarks')?.value || "Granted under Passports Act 1967";

        try {
          const updated = await window.pskState.updateToken(this.activeToken.id, {
            action: 'GRANT_PASSPORT',
            grantRemarks: remarks,
            officer: `Granting Officer (${this.currentCounterId})`
          });

          // Show Official Passport Acknowledgement & Exit Slip
          this.showGrantSlipModal(updated);

          this.activeToken = null;
          this.render(container);
        } catch (err) {
          alert("Error granting passport: " + err.message);
          btnGrant.disabled = false;
          btnGrant.innerHTML = `🏆 Approve & Grant Passport ➔`;
        }
      });
    }

    // Put on Hold (Uses PSKModals)
    const btnHold = container.querySelector('#btnHoldC');
    if (btnHold && this.activeToken) {
      btnHold.addEventListener('click', () => {
        window.PSKModals.showHoldModal(this.activeToken, async (reason) => {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'HOLD',
            holdReason: reason,
            officer: `Granting Officer (${this.currentCounterId})`
          });
          this.activeToken = null;
          this.render(container);
        });
      });
    }

    // Escalate to Superintendent (Uses PSKModals)
    const btnEscalate = container.querySelector('#btnEscalateC');
    if (btnEscalate && this.activeToken) {
      btnEscalate.addEventListener('click', () => {
        window.PSKModals.showEscalateModal(this.activeToken, async (reason) => {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'ESCALATE',
            escalationReason: reason,
            officer: `Granting Officer (${this.currentCounterId})`
          });
          this.activeToken = null;
          this.render(container);
        });
      });
    }
  },

  async handleCallNext(container) {
    try {
      const res = await window.pskState.callNext(this.currentCounterId);
      this.activeToken = res.token;
      this.render(container);
    } catch (err) {
      alert(err.message || "No waiting tokens available for Counter C.");
    }
  },

  showGrantSlipModal(token) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 520px; padding: 24px;">
        <div class="flex-between" style="margin-bottom: 16px;">
          <span style="font-size:0.85rem; font-weight:700; color:#15803D;">✓ PASSPORT ISSUANCE GRANTED & COMPLETED</span>
          <button class="btn btn-secondary btn-sm" id="btnCloseGrantModal">✕ Close</button>
        </div>

        <div class="receipt-paper" style="border: 2px solid #002B49;">
          <div class="receipt-header">
            <svg class="receipt-emblem" viewBox="0 0 24 24" fill="#002B49">
              <path d="M12 2L4 6v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V6l-8-4zm0 4a3 3 0 110 6 3 3 0 010-6zm4 11.2a7.97 7.97 0 01-8 0v-1.4c0-1.33 2.67-2 4-2s4 .67 4 2v1.4z"/>
            </svg>
            <div class="receipt-title">Passport Seva Kendra • MEA</div>
            <div class="receipt-subtitle">Official Grant Acknowledgement & Exit Pass</div>
          </div>

          <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:12px; text-align:center; margin-bottom:14px;">
            <div style="font-size:0.75rem; color:#166534; font-weight:700; text-transform:uppercase;">Central Passport File Number</div>
            <div style="font-family:var(--font-heading); font-size:1.6rem; font-weight:900; color:#15803D; letter-spacing:1px;">
              ${token.fileNumber || 'DEL80192841/26'}
            </div>
          </div>

          <table class="receipt-table">
            <tr>
              <td>Token ID</td>
              <td><strong>${token.id}</strong></td>
            </tr>
            <tr>
              <td>Applicant Name</td>
              <td><strong>${token.applicantName}</strong></td>
            </tr>
            <tr>
              <td>ARN Number</td>
              <td><span style="font-family:var(--font-mono); font-weight:700;">${token.arn}</span></td>
            </tr>
            <tr>
              <td>Service Granted</td>
              <td>${token.serviceType}</td>
            </tr>
            <tr>
              <td>PV Pathway</td>
              <td><strong>${token.policeVerificationType || 'PRE'}</strong></td>
            </tr>
            <tr>
              <td>Grant Decision</td>
              <td><span style="color:#15803D; font-weight:800;">APPROVED & DISPATCHED TO PRINTING PRESS</span></td>
            </tr>
            <tr>
              <td>Completion Time</td>
              <td><strong>${new Date().toLocaleTimeString()}</strong></td>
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
            <div style="font-family:var(--font-mono); font-size:0.75rem; letter-spacing:1px; margin-top:4px;">* ${token.fileNumber} *</div>
          </div>

          <div class="receipt-footer-notes">
            Passport booklet will be dispatched via India Post Speed Post.<br>
            Track dispatch status using Central File Number on the passportindia.gov.in portal.
          </div>
        </div>

        <div class="flex-between" style="margin-top: 20px;">
          <button class="btn btn-secondary" id="btnTrackGranted">🔍 Track Live Docket</button>
          <button class="btn btn-primary" onclick="window.print()">🖨️ Print Final Exit Pass</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('#btnCloseGrantModal').addEventListener('click', () => overlay.remove());
    overlay.querySelector('#btnTrackGranted').addEventListener('click', () => {
      overlay.remove();
      if (window.pskApp) {
        window.pskApp.switchView('TRACK', token.id);
      }
    });
  }
};

window.PSKCounterC = PSKCounterC;
