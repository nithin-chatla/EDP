/* ==========================================================================
   Passport Seva Kendra (PSK) - Counter B (Verification Officer - VO) Module
   Official Government of India • Ministry of External Affairs
   Theme: White, Dark Blue (#002B49), and Yellow (#FFC72C)
   ========================================================================== */

const PSKCounterB = {
  currentCounterId: 'B-01',
  activeToken: null,
  pvType: 'PRE',

  render(container) {
    const state = window.pskState.getState();
    const countersB = (state.counters || []).filter(c => c.stage === 'B');
    
    const currentCounter = (state.counters || []).find(c => c.id === this.currentCounterId) || countersB[0] || { id: 'B-01', counter_name: 'Counter B-01', name: 'Counter B-01' };
    this.currentCounterId = currentCounter.id;

    // Find current active token
    this.activeToken = (state.tokens || []).find(t => t.id === (currentCounter.current_token_id || currentCounter.currentTokenId) && (t.status === 'CALLED' || t.status === 'IN_SERVICE'));
    if (!this.activeToken) {
      this.activeToken = (state.tokens || []).find(t => 
        (t.counterId === currentCounter.id || t.counter_id === currentCounter.id) && 
        (t.currentStage === 'B' || t.current_stage === 'B') && 
        t.status === 'CALLED'
      );
    }
    if (this.activeToken && (this.activeToken.policeVerificationType || this.activeToken.police_verification_type)) {
      this.pvType = this.activeToken.policeVerificationType || this.activeToken.police_verification_type;
    }

    // Waiting queue and held applications for Counter B
    const queueB = window.pskState.getStageQueue('B');
    const heldB = window.pskState.getStageHeldTokens('B');

    container.innerHTML = `
      <div class="counter-layout">
        <!-- Left: Queue Sidebar -->
        <aside class="counter-sidebar">
          <div class="counter-selector-bar">
            <div>
              <span style="font-size:0.75rem; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Verification Desk</span>
              <div style="font-weight:800; color:var(--psk-navy); font-family:var(--font-heading);">${currentCounter.counter_name || currentCounter.name}</div>
            </div>
            <select id="selectCounterB" class="counter-dropdown-select">
              ${countersB.map(c => `
                <option value="${c.id}" ${c.id === this.currentCounterId ? 'selected' : ''}>${c.counter_name || c.name} (${c.status})</option>
              `).join('')}
            </select>
          </div>

          <div class="queue-list-container">
            <!-- Active Waiting Queue -->
            <div class="queue-section-header">
              <span>Cleared from Counter A</span>
              <span class="badge badge-normal">${queueB.length} Waiting</span>
            </div>

            <div class="queue-cards-wrapper" id="waitingQueueListB">
              ${this.renderQueueList(queueB)}
            </div>

            <!-- Held / Suspended Queue -->
            <div class="queue-section-header" style="margin-top:16px; border-top:1px solid var(--border-light); padding-top:12px;">
              <span style="color:#D97706;">⚠️ On Hold Applications</span>
              <span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A;">${heldB.length} Held</span>
            </div>

            <div class="held-cards-wrapper" id="heldQueueListB">
              ${this.renderHeldList(heldB)}
            </div>
          </div>
        </aside>

        <!-- Right: Counter B Main Workspace -->
        <main class="counter-main-panel">
          <div class="counter-toolbar">
            <div class="current-serving-box">
              <div class="serving-pulse-ring ${this.activeToken ? '' : 'empty'}">
                ${this.activeToken ? this.activeToken.id : '--'}
              </div>
              <div class="serving-meta">
                <span class="serving-meta-title">Verification Docket</span>
                <span class="serving-meta-name">${this.activeToken ? this.activeToken.applicantName : 'No Applicant Docket Open'}</span>
                ${this.activeToken ? `<span class="text-gold" style="font-size:0.8rem; font-weight:700;">${this.activeToken.arn} • ${this.activeToken.serviceType}</span>` : ''}
              </div>
            </div>

            <div class="counter-btn-cluster">
              <button class="btn btn-secondary" id="btnRecallB" ${this.activeToken ? '' : 'disabled'}>
                🔔 Recall
              </button>
              <button class="btn btn-primary" id="btnCallNextB">
                📢 Call Next Docket
              </button>
            </div>
          </div>

          <!-- Active Verification Workspace or Empty State -->
          ${this.activeToken ? this.renderActiveScrutiny(this.activeToken) : this.renderEmptyState(queueB.length)}
        </main>
      </div>
    `;

    this.bindEvents(container);
  },

  renderQueueList(queue) {
    if (!queue || queue.length === 0) {
      return `<p class="text-muted" style="text-align:center; padding: 20px 10px; font-size:0.82rem;">No applicants waiting for Counter B.</p>`;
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
        <div class="token-queue-card queue-clickable-card ${isBreach ? 'sla-breach' : ''}" data-token-id="${token.id}" title="Click to immediately open docket at Counter ${this.currentCounterId}">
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
      return `<p class="text-muted" style="text-align:center; padding: 14px 10px; font-size:0.8rem;">No applications on hold at Counter B.</p>`;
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
              ▶ Resume Scrutiny
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderEmptyState(queueCount) {
    return `
      <div class="psk-card" style="text-align:center; padding: 60px 20px;">
        <div style="font-size: 3rem; margin-bottom: 16px;">⚖️</div>
        <h3 style="font-family:var(--font-heading); font-size:1.4rem; color:var(--psk-navy); margin-bottom: 8px;">Verification Officer Desk Ready</h3>
        <p class="text-secondary" style="max-width: 480px; margin: 0 auto 24px; font-size:0.9rem;">
          There are currently <strong>${queueCount} applicant(s)</strong> awaiting original document scrutiny and police verification determination.
        </p>
        <button class="btn btn-primary" id="btnEmptyCallNextB" style="padding: 12px 28px; font-size:1rem;">
          📢 Call Next for Scrutiny
        </button>
      </div>
    `;
  },

  renderActiveScrutiny(token) {
    const bio = token.biometrics || {};
    const docs = token.documents || {};

    return `
      <div class="applicant-dossier">
        <div class="card-header" style="margin-bottom:0;">
          <div>
            <h3 class="card-title">
              <svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
              Original Document Scrutiny: ${token.applicantName}
            </h3>
            <span class="text-secondary" style="font-size:0.82rem;">ARN: <strong style="color:var(--psk-navy); font-family:var(--font-mono);">${token.arn}</strong> • Service: ${token.serviceType}</span>
          </div>
          <div class="flex-gap-sm">
            <span class="badge badge-normal" style="background:#F0FDF4; color:#15803D; border:1px solid #BBF7D0;">✓ Biometrics: 98% Match</span>
            <span class="badge ${token.category === 'TATKAAL' ? 'badge-tatkaal' : 'badge-normal'}">${token.category}</span>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:20px;">
          <!-- Transferred Stage A Verification Summary -->
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; background:#F8FAFC; padding:16px; border-radius:var(--radius-sm); border:1px solid var(--border-color);">
            <div>
              <span class="text-secondary" style="font-size:0.72rem; text-transform:uppercase; font-weight:700;">Identity Document</span>
              <div style="font-weight:700; color:var(--psk-navy); font-size:0.9rem;">Aadhaar (UIDAI Verified)</div>
              <span class="badge badge-inservice" style="margin-top:4px;">✓ Digitized at Stage A</span>
            </div>
            <div>
              <span class="text-secondary" style="font-size:0.72rem; text-transform:uppercase; font-weight:700;">Proof of Address</span>
              <div style="font-weight:700; color:var(--psk-navy); font-size:0.9rem;">${docs.addressProof?.name || 'Verified Utility Bill'}</div>
              <span class="badge badge-inservice" style="margin-top:4px;">✓ Address Verified</span>
            </div>
            <div>
              <span class="text-secondary" style="font-size:0.72rem; text-transform:uppercase; font-weight:700;">Proof of Date of Birth</span>
              <div style="font-weight:700; color:var(--psk-navy); font-size:0.9rem;">${docs.dobProof?.name || 'Verified Birth Certificate'}</div>
              <span class="badge badge-inservice" style="margin-top:4px;">✓ DOB Eligible</span>
            </div>
          </div>

          <!-- Police Verification Mode Selector -->
          <div class="form-group">
            <label class="form-label">
              <span>Police Verification (PV) Recommendation *</span>
              <span class="text-gold" style="font-size:0.75rem; font-weight:700;">Select appropriate statutory pathway</span>
            </label>
            <div class="pv-radio-group">
              <div class="pv-radio-card ${this.pvType === 'PRE' ? 'active' : ''}" data-pv="PRE">
                <div class="pv-title">Pre-Police Verification</div>
                <div class="pv-desc">Standard route: Police inquiry completed prior to booklet dispatch</div>
              </div>

              <div class="pv-radio-card ${this.pvType === 'POST' ? 'active' : ''}" data-pv="POST">
                <div class="pv-title">Post-Police Verification</div>
                <div class="pv-desc">Tatkaal fast-track & Govt employees: Passport printed first, verification post-issue</div>
              </div>

              <div class="pv-radio-card ${this.pvType === 'EXEMPT' ? 'active' : ''}" data-pv="EXEMPT">
                <div class="pv-title">Exempt from PV</div>
                <div class="pv-desc">Minors with valid parent passports or diplomatic / official renewal</div>
              </div>
            </div>
          </div>

          <!-- Scrutiny Notes Field -->
          <div class="form-group">
            <label class="form-label">Verification Officer Assessment & Scrutiny Remarks</label>
            <textarea id="voRemarks" class="form-input" rows="3" placeholder="Enter scrutiny observations...">${token.voNotes || 'Original physical documents scrutinized and verified against central records. No adverse flags found in immigration database.'}</textarea>
          </div>

          <!-- Action Buttons -->
          <div style="padding-top: 14px; border-top: 1px solid var(--border-color); display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
            <div class="flex-gap-sm">
              <button class="btn btn-secondary" id="btnHoldB">⚠️ Put on Hold</button>
              <button class="btn btn-danger btn-sm" id="btnEscalateB" style="background:#DC2626; color:#FFFFFF; border:none;">🚨 Escalate</button>
            </div>
            <button class="btn btn-success" id="btnForwardToC" style="padding: 12px 28px; font-size:0.95rem; font-weight:700;">
              Approve Scrutiny & Forward to Counter C (Granting) ➔
            </button>
          </div>
        </div>
      </div>
    `;
  },

  bindEvents(container) {
    const selectCounter = container.querySelector('#selectCounterB');
    if (selectCounter) {
      selectCounter.addEventListener('change', (e) => {
        this.currentCounterId = e.target.value;
        this.render(container);
      });
    }

    const btnCallNext = container.querySelector('#btnCallNextB');
    if (btnCallNext) {
      btnCallNext.addEventListener('click', () => this.handleCallNext(container));
    }

    const btnEmptyCall = container.querySelector('#btnEmptyCallNextB');
    if (btnEmptyCall) {
      btnEmptyCall.addEventListener('click', () => this.handleCallNext(container));
    }

    // Direct click on queue cards to select applicant docket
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

    const btnRecall = container.querySelector('#btnRecallB');
    if (btnRecall && this.activeToken) {
      btnRecall.addEventListener('click', async () => {
        btnRecall.disabled = true;
        await window.pskState.updateToken(this.activeToken.id, { action: "RECALL" });
        btnRecall.disabled = false;
      });
    }

    // PV cards selection
    const pvCards = container.querySelectorAll('.pv-radio-card');
    pvCards.forEach(card => {
      card.addEventListener('click', () => {
        pvCards.forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.pvType = card.dataset.pv;
      });
    });

    // Forward to Counter C
    const btnForward = container.querySelector('#btnForwardToC');
    if (btnForward && this.activeToken) {
      btnForward.addEventListener('click', async () => {
        btnForward.disabled = true;
        btnForward.innerHTML = `<span class="pulse-dot"></span> Forwarding to Granting Officer...`;

        const remarks = container.querySelector('#voRemarks')?.value || "Originals scrutinized and found authentic.";

        try {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'FORWARD_TO_C',
            voNotes: remarks,
            policeVerificationType: this.pvType,
            officer: `Verification Officer (${this.currentCounterId})`
          });

          this.activeToken = null;
          this.render(container);
        } catch (err) {
          alert("Error forwarding applicant: " + err.message);
          btnForward.disabled = false;
          btnForward.innerHTML = `Approve Scrutiny & Forward to Counter C (Granting) ➔`;
        }
      });
    }

    // Put on Hold (Uses PSKModals)
    const btnHold = container.querySelector('#btnHoldB');
    if (btnHold && this.activeToken) {
      btnHold.addEventListener('click', () => {
        window.PSKModals.showHoldModal(this.activeToken, async (reason) => {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'HOLD',
            holdReason: reason,
            officer: `Verification Officer (${this.currentCounterId})`
          });
          this.activeToken = null;
          this.render(container);
        });
      });
    }

    // Escalate to Superintendent (Uses PSKModals)
    const btnEscalate = container.querySelector('#btnEscalateB');
    if (btnEscalate && this.activeToken) {
      btnEscalate.addEventListener('click', () => {
        window.PSKModals.showEscalateModal(this.activeToken, async (reason) => {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'ESCALATE',
            escalationReason: reason,
            officer: `Verification Officer (${this.currentCounterId})`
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
      alert(err.message || "No waiting tokens available for Counter B.");
    }
  }
};

window.PSKCounterB = PSKCounterB;
