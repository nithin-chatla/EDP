/* ==========================================================================
   Passport Seva Kendra (PSK) - Counter A (Biometrics & Docs) Module
   Official Government of India • Ministry of External Affairs
   Theme: White, Dark Blue (#002B49), and Yellow (#FFC72C)
   ========================================================================== */

const PSKCounterA = {
  currentCounterId: 'A-01',
  activeToken: null,
  capturedPhotoData: null,
  fingerprintQuality: 0,

  render(container) {
    const state = window.pskState.getState();
    const countersA = (state.counters || []).filter(c => c.stage === 'A');
    
    // Find active counter
    const currentCounter = (state.counters || []).find(c => c.id === this.currentCounterId) || countersA[0] || { id: 'A-01', counter_name: 'Counter A-01', name: 'Counter A-01' };
    this.currentCounterId = currentCounter.id;

    // Find current active token
    this.activeToken = (state.tokens || []).find(t => t.id === (currentCounter.current_token_id || currentCounter.currentTokenId) && (t.status === 'CALLED' || t.status === 'IN_SERVICE'));
    if (!this.activeToken) {
      this.activeToken = (state.tokens || []).find(t => 
        (t.counterId === currentCounter.id || t.counter_id === currentCounter.id) && 
        (t.currentStage === 'A' || t.current_stage === 'A') && 
        t.status === 'CALLED'
      );
    }

    // Waiting queue for Counter A and Held applications
    const queueA = window.pskState.getStageQueue('A');
    const heldA = window.pskState.getStageHeldTokens('A');

    container.innerHTML = `
      <div class="counter-layout">
        <!-- Left: Queue Sidebar -->
        <aside class="counter-sidebar">
          <div class="counter-selector-bar">
            <div>
              <span style="font-size:0.75rem; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Active Counter</span>
              <div style="font-weight:800; color:var(--psk-navy); font-family:var(--font-heading);">${currentCounter.counter_name || currentCounter.name}</div>
            </div>
            <select id="selectCounterA" class="counter-dropdown-select">
              ${countersA.map(c => `
                <option value="${c.id}" ${c.id === this.currentCounterId ? 'selected' : ''}>${c.counter_name || c.name} (${c.status})</option>
              `).join('')}
            </select>
          </div>

          <div class="queue-list-container">
            <!-- Active Waiting Queue -->
            <div class="queue-section-header">
              <span>Waiting Queue - Counter A</span>
              <span class="badge badge-normal">${queueA.length} Waiting</span>
            </div>

            <div class="queue-cards-wrapper" id="waitingQueueListA">
              ${this.renderQueueList(queueA)}
            </div>

            <!-- Held / Suspended Queue -->
            <div class="queue-section-header" style="margin-top:16px; border-top:1px solid var(--border-light); padding-top:12px;">
              <span style="color:#D97706;">⚠️ On Hold Applications</span>
              <span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A;">${heldA.length} Held</span>
            </div>

            <div class="held-cards-wrapper" id="heldQueueListA">
              ${this.renderHeldList(heldA)}
            </div>
          </div>
        </aside>

        <!-- Right: Counter Actions & Dossier -->
        <main class="counter-main-panel">
          <!-- Top Action Toolbar -->
          <div class="counter-toolbar">
            <div class="current-serving-box">
              <div class="serving-pulse-ring ${this.activeToken ? '' : 'empty'}">
                ${this.activeToken ? this.activeToken.id : '--'}
              </div>
              <div class="serving-meta">
                <span class="serving-meta-title">Currently Serving</span>
                <span class="serving-meta-name">${this.activeToken ? this.activeToken.applicantName : 'No Token In Service'}</span>
                ${this.activeToken ? `<span class="text-gold" style="font-size:0.8rem; font-weight:700;">${this.activeToken.arn} • ${this.activeToken.serviceType}</span>` : ''}
              </div>
            </div>

            <div class="counter-btn-cluster">
              <button class="btn btn-secondary" id="btnRecallA" ${this.activeToken ? '' : 'disabled'}>
                🔔 Recall Token
              </button>
              <button class="btn btn-primary" id="btnCallNextA">
                📢 Call Next Token
              </button>
            </div>
          </div>

          <!-- Active Applicant Dossier or Empty State -->
          ${this.activeToken ? this.renderActiveDossier(this.activeToken) : this.renderEmptyState(queueA.length)}
        </main>
      </div>
    `;

    this.bindEvents(container);
  },

  renderQueueList(queue) {
    if (!queue || queue.length === 0) {
      return `<p class="text-muted" style="text-align:center; padding: 20px 10px; font-size:0.82rem;">No applicants waiting in Lounge A.</p>`;
    }

    const now = Date.now();

    return queue.map(token => {
      const waitMins = Math.floor((now - (token.createdAt || token.created_at || now)) / 60000);
      const isBreach = waitMins >= 20;

      let badgeClass = 'badge-normal';
      if (token.category === 'TATKAAL') badgeClass = 'badge-tatkaal';
      else if (token.category === 'SENIOR_CITIZEN') badgeClass = 'badge-senior';

      const isForMe = token.counterId === this.currentCounterId;

      return `
        <div class="token-queue-card queue-clickable-card ${isBreach ? 'sla-breach' : ''}" data-token-id="${token.id}" title="Click to immediately call this applicant to Counter ${this.currentCounterId}">
          <div class="card-token-top">
            <span class="card-token-id">${token.id}</span>
            <div style="display:flex; align-items:center; gap:4px;">
              ${isForMe ? `<span class="badge" style="background:#EFF6FF; color:#1D4ED8; font-size:0.68rem; padding:2px 6px;">Direct Assigned</span>` : ''}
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
      return `<p class="text-muted" style="text-align:center; padding: 14px 10px; font-size:0.8rem;">No applications currently on hold.</p>`;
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
            Reason: <strong>${token.holdReason || 'Awaiting document'}</strong>
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:6px;">
            <button class="btn btn-warning btn-sm btn-resume-token" data-token-id="${token.id}" style="background:#D97706; color:#FFFFFF; border:none; padding:4px 10px; font-size:0.75rem;">
              ▶ Resume Process
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderEmptyState(queueCount) {
    return `
      <div class="psk-card" style="text-align:center; padding: 60px 20px;">
        <div style="font-size: 3rem; margin-bottom: 16px;">📷</div>
        <h3 style="font-family:var(--font-heading); font-size:1.4rem; color:var(--psk-navy); margin-bottom: 8px;">Counter A Ready for Biometrics</h3>
        <p class="text-secondary" style="max-width: 480px; margin: 0 auto 24px; font-size:0.9rem;">
          There are currently <strong>${queueCount} applicant(s)</strong> waiting for Stage A. Click the button below or select an applicant card from the queue to begin.
        </p>
        <button class="btn btn-primary" id="btnEmptyCallNext" style="padding: 12px 28px; font-size:1rem;">
          📢 Call Next Applicant
        </button>
      </div>
    `;
  },

  renderActiveDossier(token) {
    const bio = token.biometrics || {};
    const docs = token.documents || {};

    return `
      <div class="applicant-dossier">
        <div class="card-header" style="margin-bottom:0;">
          <div>
            <h3 class="card-title">
              <svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
              Biometric & Digitization Workspace: ${token.applicantName}
            </h3>
            <span class="text-secondary" style="font-size:0.82rem;">ARN: <strong style="color:var(--psk-navy); font-family:var(--font-mono);">${token.arn}</strong> • Phone: ${token.applicantPhone} • Email: ${token.applicantEmail}</span>
          </div>
          <div class="flex-gap-sm">
            <span class="badge badge-inservice">In Service</span>
            <span class="badge ${token.category === 'TATKAAL' ? 'badge-tatkaal' : 'badge-normal'}">${token.category}</span>
          </div>
        </div>

        <div class="dossier-grid">
          <!-- Left: Biometrics & Photo -->
          <div class="biometrics-box">
            <span style="font-size:0.8rem; font-weight:800; color:var(--psk-navy); text-transform:uppercase;">Live ICAO Photo Capture</span>
            
            <div class="webcam-preview-frame" id="webcamFrame">
              <div class="webcam-overlay-guidelines"></div>
              <img id="applicantPhotoPreview" src="${this.capturedPhotoData || (bio.photoCaptured ? 'data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"200\" height=\"240\" viewBox=\"0 0 200 240\"><rect width=\"200\" height=\"240\" fill=\"%23002B49\"/><circle cx=\"100\" cy=\"90\" r=\"45\" fill=\"%23FFC72C\"/><path d=\"M30 210c0-40 30-65 70-65s70 25 70 65\" fill=\"%23FFC72C\"/></svg>' : '')}" style="${this.capturedPhotoData || bio.photoCaptured ? 'display:block;' : 'display:none;'}">
              <div id="noPhotoPlaceholder" style="${this.capturedPhotoData || bio.photoCaptured ? 'display:none;' : 'display:block; text-align:center; padding:20px;'}">
                <div style="font-size:2rem; margin-bottom:8px;">📷</div>
                <div style="font-size:0.75rem; color:var(--text-muted);">Webcam Ready<br>Click 'Capture Live Photo'</div>
              </div>
            </div>

            <button class="btn btn-secondary btn-sm" id="btnSnapPhoto" style="width: 100%;">
              📸 Capture Live Photo
            </button>

            <!-- Fingerprint Scanner -->
            <div style="width: 100%; margin-top: 10px;">
              <span style="font-size:0.8rem; font-weight:800; color:var(--psk-navy); text-transform:uppercase; margin-bottom: 6px; display:block;">Biometric Fingerprint Scanner</span>
              
              <div class="fingerprint-scanner-box" id="fingerprintScanner">
                <div class="fingerprint-laser-line"></div>
                <svg class="fingerprint-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M12 2a10 10 0 0 0-10 10c0 3.3 1.6 6.3 4.1 8.2M12 6a6 6 0 0 0-6 6c0 2 .9 3.8 2.4 5M12 10a2 2 0 0 0-2 2c0 .7.3 1.3.8 1.7M12 14c0 3 1.5 5.5 3.5 7M16 10c1.5 1 2.5 2.8 2.5 5 0 2.5-1.5 4.5-3.5 6M20 12c0-2.2-.9-4.2-2.3-5.7M18 17c.6.9 1 2 1 3.2"></path>
                </svg>
                <span id="fingerprintStatus" style="font-size:0.78rem; font-weight:700; color:#15803D;">
                  ${bio.fingerprintQuality > 0 ? `Captured (${bio.fingerprintQuality}% Quality)` : 'Click to Scan 10 Fingers'}
                </span>
                <div class="fingerprint-quality-bar" style="width:100%; height:6px; background:#E2E8F0; border-radius:3px; overflow:hidden;">
                  <div class="fingerprint-quality-fill" id="fpQualityFill" style="width: ${bio.fingerprintQuality || 0}%; height:100%; background:#15803D; transition:width 0.4s;"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Document Digitization & Verification Checklist -->
          <div class="docs-checklist-box">
            <div class="flex-between" style="margin-bottom:12px;">
              <span style="font-size:0.85rem; font-weight:800; color:var(--psk-navy); text-transform:uppercase;">Document Digitization Checklist</span>
              <button class="btn btn-secondary btn-sm" id="btnVerifyAllDocs">✓ Check All Documents</button>
            </div>

            <table class="checklist-table">
              <thead>
                <tr>
                  <th style="width: 40px;">Status</th>
                  <th>Document Type</th>
                  <th>Original Inspected</th>
                  <th>Scanned File</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><input type="checkbox" class="doc-status-checkbox" id="chkAadhaar" ${docs.aadhaar?.verified !== false ? 'checked' : ''}></td>
                  <td><strong>Aadhaar Card</strong><br><span class="text-secondary" style="font-size:0.75rem;">Identity Proof (UIDAI verified)</span></td>
                  <td><span class="badge badge-normal">Yes</span></td>
                  <td><span style="font-size:0.75rem; color:var(--psk-navy); font-weight:700;">AADHAAR_SCAN.pdf</span></td>
                </tr>
                <tr>
                  <td><input type="checkbox" class="doc-status-checkbox" id="chkAddress" ${docs.addressProof?.verified !== false ? 'checked' : ''}></td>
                  <td><strong>Address Proof</strong><br><span class="text-secondary" style="font-size:0.75rem;">${docs.addressProof?.name || 'Electricity Bill / Voter ID'}</span></td>
                  <td><span class="badge badge-normal">Yes</span></td>
                  <td><span style="font-size:0.75rem; color:var(--psk-navy); font-weight:700;">ADDR_PROOF.pdf</span></td>
                </tr>
                <tr>
                  <td><input type="checkbox" class="doc-status-checkbox" id="chkDob" ${docs.dobProof?.verified !== false ? 'checked' : ''}></td>
                  <td><strong>Date of Birth Proof</strong><br><span class="text-secondary" style="font-size:0.75rem;">Birth Certificate / 10th Certificate</span></td>
                  <td><span class="badge badge-normal">Yes</span></td>
                  <td><span style="font-size:0.75rem; color:var(--psk-navy); font-weight:700;">DOB_CERT.pdf</span></td>
                </tr>
                ${token.category === 'TATKAAL' ? `
                <tr>
                  <td><input type="checkbox" class="doc-status-checkbox" id="chkAnnexureF" ${docs.annexureF?.verified !== false ? 'checked' : ''}></td>
                  <td><strong>Annexure F / Verification Certificate</strong><br><span style="color:#B45309; font-size:0.75rem;">Mandatory for Tatkaal Applications</span></td>
                  <td><span class="badge badge-tatkaal">Urgent</span></td>
                  <td><span style="font-size:0.75rem; color:var(--psk-navy); font-weight:700;">ANNEXURE_F.pdf</span></td>
                </tr>
                ` : ''}
              </tbody>
            </table>

            <!-- Forward & Action Bar -->
            <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border-color); display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
              <div class="flex-gap-sm">
                <button class="btn btn-secondary" id="btnHoldA">⚠️ Put on Hold</button>
                <button class="btn btn-danger btn-sm" id="btnEscalateA" style="background:#DC2626; color:#FFFFFF; border:none;">🚨 Escalate</button>
                <button class="btn btn-secondary btn-sm" id="btnNoShowA">Mark No-Show</button>
              </div>
              <button class="btn btn-success" id="btnForwardToB" style="padding: 12px 24px; font-size:0.95rem; font-weight:700;">
                Forward to Counter B (Verification Officer) ➔
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  bindEvents(container) {
    // Switch Counter
    const selectCounter = container.querySelector('#selectCounterA');
    if (selectCounter) {
      selectCounter.addEventListener('change', (e) => {
        this.currentCounterId = e.target.value;
        this.render(container);
      });
    }

    // Call Next buttons
    const btnCallNext = container.querySelector('#btnCallNextA');
    if (btnCallNext) {
      btnCallNext.addEventListener('click', () => this.handleCallNext(container));
    }

    const btnEmptyCall = container.querySelector('#btnEmptyCallNext');
    if (btnEmptyCall) {
      btnEmptyCall.addEventListener('click', () => this.handleCallNext(container));
    }

    // Direct click on queue cards to select applicant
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

    // Recall button
    const btnRecall = container.querySelector('#btnRecallA');
    if (btnRecall && this.activeToken) {
      btnRecall.addEventListener('click', async () => {
        btnRecall.disabled = true;
        await window.pskState.updateToken(this.activeToken.id, { action: "RECALL" });
        btnRecall.disabled = false;
      });
    }

    // Photo capture simulation
    const btnSnap = container.querySelector('#btnSnapPhoto');
    if (btnSnap) {
      btnSnap.addEventListener('click', () => {
        btnSnap.innerHTML = `📸 Capturing...`;
        setTimeout(() => {
          const canvas = document.createElement('canvas');
          canvas.width = 200;
          canvas.height = 240;
          const ctx = canvas.getContext('2d');
          
          ctx.fillStyle = "#E2E8F0";
          ctx.fillRect(0, 0, 200, 240);
          
          ctx.fillStyle = "#002B49";
          ctx.beginPath();
          ctx.arc(100, 90, 48, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(100, 220, 75, 55, 0, 0, Math.PI, true);
          ctx.fill();

          ctx.fillStyle = "#047857";
          ctx.fillRect(0, 215, 200, 25);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 9px monospace";
          ctx.fillText(`PSK LIVE PHOTO • ${new Date().toLocaleDateString()}`, 14, 231);

          this.capturedPhotoData = canvas.toDataURL('image/png');

          const img = container.querySelector('#applicantPhotoPreview');
          const placeholder = container.querySelector('#noPhotoPlaceholder');
          if (img) {
            img.src = this.capturedPhotoData;
            img.style.display = 'block';
          }
          if (placeholder) placeholder.style.display = 'none';

          btnSnap.innerHTML = `✓ Photo Captured (Retake)`;
          btnSnap.classList.add('btn-success');
        }, 500);
      });
    }

    // Fingerprint scanner animation
    const fpBox = container.querySelector('#fingerprintScanner');
    if (fpBox) {
      fpBox.addEventListener('click', () => {
        fpBox.classList.add('scanning');
        const status = container.querySelector('#fingerprintStatus');
        const fill = container.querySelector('#fpQualityFill');
        if (status) status.innerHTML = `Scanning 10 biometric prints...`;

        setTimeout(() => {
          fpBox.classList.remove('scanning');
          this.fingerprintQuality = 98;
          if (status) status.innerHTML = `✓ Biometrics Captured (98% Match)`;
          if (fill) fill.style.width = `98%`;
        }, 1200);
      });
    }

    // Check all documents
    const btnCheckAll = container.querySelector('#btnVerifyAllDocs');
    if (btnCheckAll) {
      btnCheckAll.addEventListener('click', () => {
        const checkboxes = container.querySelectorAll('.doc-status-checkbox');
        checkboxes.forEach(cb => cb.checked = true);
      });
    }

    // Forward to Counter B
    const btnForward = container.querySelector('#btnForwardToB');
    if (btnForward && this.activeToken) {
      btnForward.addEventListener('click', async () => {
        btnForward.disabled = true;
        btnForward.innerHTML = `<span class="pulse-dot"></span> Forwarding to Counter B...`;

        const docs = {
          aadhaar: { verified: container.querySelector('#chkAadhaar')?.checked || false, name: "Aadhaar Card" },
          addressProof: { verified: container.querySelector('#chkAddress')?.checked || false, name: "Address Proof" },
          dobProof: { verified: container.querySelector('#chkDob')?.checked || false, name: "Date of Birth Proof" }
        };
        const chkAnnex = container.querySelector('#chkAnnexureF');
        if (chkAnnex) {
          docs.annexureF = { verified: chkAnnex.checked, name: "Annexure F" };
        }

        try {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'FORWARD_TO_B',
            documents: docs,
            biometrics: {
              photoCaptured: true,
              fingerprintQuality: this.fingerprintQuality || 98,
              signatureCaptured: true
            },
            officer: `Counter ${this.currentCounterId}`
          });

          this.capturedPhotoData = null;
          this.fingerprintQuality = 0;
          this.activeToken = null;
          this.render(container);
        } catch (err) {
          alert("Error forwarding applicant: " + err.message);
          btnForward.disabled = false;
          btnForward.innerHTML = `Forward to Counter B (Verification Officer) ➔`;
        }
      });
    }

    // Put on Hold (Uses PSKModals)
    const btnHold = container.querySelector('#btnHoldA');
    if (btnHold && this.activeToken) {
      btnHold.addEventListener('click', () => {
        window.PSKModals.showHoldModal(this.activeToken, async (reason) => {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'HOLD',
            holdReason: reason,
            officer: `Counter ${this.currentCounterId}`
          });
          this.activeToken = null;
          this.render(container);
        });
      });
    }

    // Escalate to Superintendent (Uses PSKModals)
    const btnEscalate = container.querySelector('#btnEscalateA');
    if (btnEscalate && this.activeToken) {
      btnEscalate.addEventListener('click', () => {
        window.PSKModals.showEscalateModal(this.activeToken, async (reason) => {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'ESCALATE',
            escalationReason: reason,
            officer: `Counter ${this.currentCounterId}`
          });
          this.activeToken = null;
          this.render(container);
        });
      });
    }

    // Mark No-Show
    const btnNoShow = container.querySelector('#btnNoShowA');
    if (btnNoShow && this.activeToken) {
      btnNoShow.addEventListener('click', async () => {
        if (confirm(`Mark Token ${this.activeToken.id} (${this.activeToken.applicantName}) as No-Show?`)) {
          await window.pskState.updateToken(this.activeToken.id, {
            action: 'NO_SHOW',
            officer: `Counter ${this.currentCounterId}`
          });
          this.activeToken = null;
          this.render(container);
        }
      });
    }
  },

  async handleCallNext(container) {
    try {
      const res = await window.pskState.callNext(this.currentCounterId);
      this.activeToken = res.token;
      this.render(container);
    } catch (err) {
      alert(err.message || "No waiting tokens available for Counter A.");
    }
  }
};

window.PSKCounterA = PSKCounterA;
