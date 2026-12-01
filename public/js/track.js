/* ==========================================================================
   Passport Seva Kendra (PSK) - Track Application Live Feature
   Official Government of India • Ministry of External Affairs
   ========================================================================== */

const PSKTrack = {
  activeSearchQuery: '',
  trackInterval: null,
  cachedData: null,

  render(container, initialQuery = '') {
    if (initialQuery) {
      this.activeSearchQuery = initialQuery;
    }

    container.innerHTML = `
      <div class="track-container">
        <!-- Search Card -->
        <div class="track-search-card">
          <h2 class="track-search-title">Track Passport Application & Live Queue Progress</h2>
          <p class="track-search-subtitle">
            Enter your Official Token Number (e.g. <strong>T-101</strong>, <strong>N-301</strong>) or 12-digit Application Reference Number (ARN) to inspect real-time queue position and stage clearance.
          </p>
          
          <div class="track-input-group">
            <input 
              type="text" 
              id="trackQueryInput" 
              class="track-search-input" 
              placeholder="e.g. T-101 or ARN-2409823194" 
              value="${this.activeSearchQuery}"
              autocomplete="off"
            >
            <button class="btn btn-primary" id="btnExecuteTrack">
              <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              Track Status
            </button>
          </div>
        </div>

        <!-- Result Container -->
        <div id="trackResultContainer">
          ${this.activeSearchQuery ? `<div style="text-align:center; padding:30px;"><span class="pulse-dot"></span> Fetching live application docket...</div>` : this.renderInitialPrompt()}
        </div>
      </div>
    `;

    this.bindEvents(container);

    if (this.activeSearchQuery) {
      this.fetchAndRenderTrack(this.activeSearchQuery);
    }
  },

  renderInitialPrompt() {
    return `
      <div class="psk-card" style="text-align:center; padding: 48px 24px;">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#d4af37" stroke-width="1.5" style="margin:0 auto 14px;">
          <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>
        <h3 style="font-family:var(--font-heading); font-size:1.2rem; color:var(--text-white); margin-bottom:6px;">No Application Queried</h3>
        <p class="text-secondary" style="font-size:0.85rem; max-width:480px; margin:0 auto;">
          Enter your assigned token number from your printed check-in slip or appointment confirmation ARN above to view live counter progress.
        </p>
      </div>
    `;
  },

  async fetchAndRenderTrack(query) {
    const resultBox = document.getElementById('trackResultContainer');
    if (!resultBox) return;

    try {
      const res = await fetch(`/api/track/${encodeURIComponent(query.trim())}`);
      const json = await res.json();

      if (!json.success || !json.token) {
        resultBox.innerHTML = `
          <div class="psk-card" style="text-align:center; padding: 40px 20px; border-color: rgba(239, 68, 68, 0.4);">
            <div style="font-size:2.2rem; margin-bottom:10px;">⚠️</div>
            <h3 style="color:#f87171; font-family:var(--font-heading); font-size:1.2rem;">Application Record Not Found</h3>
            <p class="text-secondary" style="font-size:0.85rem; margin-top:6px; max-width:480px; margin:6px auto 0;">
              No passport application could be located for query "<strong>${query}</strong>". Please verify the token number printed on your slip or check with the Reception Kiosk.
            </p>
          </div>
        `;
        return;
      }

      const data = json;
      const token = data.token;
      this.cachedData = data;

      // Play chime if token is currently being called
      if (data.isCurrentlyCalled && window.pskAudio) {
        window.pskAudio.playChime();
      }

      resultBox.innerHTML = this.renderStatusCard(token, data);

      // Start automatic live polling every 4 seconds while on this screen
      if (this.trackInterval) clearInterval(this.trackInterval);
      this.trackInterval = setInterval(() => {
        this.silentPollTrack(query);
      }, 4000);

    } catch (err) {
      resultBox.innerHTML = `
        <div class="psk-card" style="text-align:center; padding:30px;">
          <p class="text-urgent">Connection error retrieving application status: ${err.message}</p>
        </div>
      `;
    }
  },

  async silentPollTrack(query) {
    try {
      const res = await fetch(`/api/track/${encodeURIComponent(query.trim())}`);
      const json = await res.json();
      if (json.success && json.token) {
        const resultBox = document.getElementById('trackResultContainer');
        if (resultBox) {
          // If state changed to called, ring chime
          if (json.isCurrentlyCalled && (!this.cachedData || !this.cachedData.isCurrentlyCalled)) {
            if (window.pskAudio) window.pskAudio.speakAnnouncement(json.token.id, json.assignedCounter ? json.assignedCounter.counter_name : "Assigned Counter");
          }
          this.cachedData = json;
          resultBox.innerHTML = this.renderStatusCard(json.token, json);
        }
      }
    } catch (e) {
      // silent background poll fail
    }
  },

  renderStatusCard(token, meta) {
    const isCompleted = token.status === 'COMPLETED';
    const isCalled = meta.isCurrentlyCalled;
    const stage = token.currentStage || token.current_stage || 'A';
    const counter = meta.assignedCounter;

    // Stepper state calculation
    const step1Done = true;
    const step2Done = (stage === 'B' || stage === 'C' || isCompleted);
    const step2Active = (stage === 'A' && !isCompleted);

    const step3Done = (stage === 'C' || isCompleted);
    const step3Active = (stage === 'B' && !isCompleted);

    const step4Done = isCompleted;
    const step4Active = (stage === 'C' && !isCompleted);

    const step5Done = isCompleted;

    const badgeClass = token.category === 'TATKAAL' ? 'badge-tatkaal' : token.category === 'SENIOR_CITIZEN' ? 'badge-senior' : 'badge-normal';

    return `
      <div class="track-status-card">
        <!-- Top Status Bar -->
        <div class="track-top-header">
          <div>
            <span style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary); font-weight:700; letter-spacing:0.5px;">Active Passport Token</span>
            <div class="track-token-badge-large">${token.id}</div>
            <div class="track-arn-label">${token.arn}</div>
          </div>
          <div style="text-align:right;">
            <span class="badge ${badgeClass}" style="font-size:0.85rem; padding:6px 14px;">${token.category} PRIORITY</span>
            <div style="font-size:0.85rem; font-weight:700; color:var(--text-white); margin-top:6px;">${token.applicantName || token.applicant_name}</div>
            <div style="font-size:0.75rem; color:var(--text-secondary);">${token.serviceType || token.service_type}</div>
          </div>
        </div>

        <!-- Calling Attention Banner (If Active) -->
        ${isCalled ? `
          <div class="track-calling-alert">
            <div class="calling-alert-icon">🔔</div>
            <div class="calling-alert-text">
              <h3>PLEASE PROCEED TO ${(counter ? counter.counter_name : 'ASSIGNED COUNTER').toUpperCase()} IMMEDIATELY</h3>
              <p>Your token is actively being served at ${counter ? counter.counter_name : 'Counter'} for ${stage === 'A' ? 'Biometrics & Live Photo' : stage === 'B' ? 'Original Document Scrutiny' : 'Granting Authority Decision'}.</p>
            </div>
          </div>
        ` : ''}

        <!-- Live Metrics Grid -->
        <div class="track-metrics-grid">
          <div class="track-metric-item">
            <span class="track-metric-label">Current Stage</span>
            <span class="track-metric-value text-gold">Stage ${stage}</span>
            <span style="font-size:0.7rem; color:var(--text-secondary);">${stage === 'A' ? 'Biometrics & Docs' : stage === 'B' ? 'Verification Officer' : 'Granting Officer'}</span>
          </div>

          <div class="track-metric-item">
            <span class="track-metric-label">Assigned Room / Station</span>
            <span class="track-metric-value">${counter ? counter.counter_name : `Lounge ${stage}`}</span>
            <span style="font-size:0.7rem; color:var(--text-secondary);">${counter ? counter.assigned_officer : 'Waiting Lounge'}</span>
          </div>

          <div class="track-metric-item">
            <span class="track-metric-label">Applicants Ahead</span>
            <span class="track-metric-value ${meta.applicantsAhead === 0 ? 'text-green' : ''}">${isCalled ? '0 (Now Calling)' : `${meta.applicantsAhead} in queue`}</span>
            <span style="font-size:0.7rem; color:var(--text-secondary);">${isCalled ? 'Your turn' : 'Next in line'}</span>
          </div>

          <div class="track-metric-item">
            <span class="track-metric-label">Estimated Wait Time</span>
            <span class="track-metric-value ${meta.estimatedMinutes === 0 ? 'text-green' : 'text-gold'}">${isCalled ? '0 min' : `~${meta.estimatedMinutes} mins`}</span>
            <span style="font-size:0.7rem; color:var(--text-secondary);">${isCalled ? 'Service in progress' : 'Real-time calculation'}</span>
          </div>
        </div>

        <!-- 5-Stage Live Progress Stepper -->
        <div class="track-timeline-wrap">
          <div class="timeline-header-title">
            <span>Official Passport Application Clearance Workflow</span>
            <span class="badge ${isCompleted ? 'badge-inservice' : 'badge-normal'}">${isCompleted ? 'Clearance Completed' : 'Under Active Processing'}</span>
          </div>

          <div class="horizontal-stepper">
            <!-- Step 1 -->
            <div class="stepper-node-wrap ${step1Done ? 'completed' : ''}">
              <div class="stepper-circle">✓</div>
              <div class="stepper-title">Stage 1: Check-in</div>
              <div class="stepper-desc">ARN Verified & Token Dispensed</div>
            </div>

            <!-- Step 2 -->
            <div class="stepper-node-wrap ${step2Done ? 'completed' : step2Active ? 'active' : ''}">
              <div class="stepper-circle">${step2Done ? '✓' : '2'}</div>
              <div class="stepper-title">Stage 2: Counter A</div>
              <div class="stepper-desc">Photo & Biometrics Digitization</div>
            </div>

            <!-- Step 3 -->
            <div class="stepper-node-wrap ${step3Done ? 'completed' : step3Active ? 'active' : ''}">
              <div class="stepper-circle">${step3Done ? '✓' : '3'}</div>
              <div class="stepper-title">Stage 3: Counter B</div>
              <div class="stepper-desc">Original Scrutiny & PV Assessment</div>
            </div>

            <!-- Step 4 -->
            <div class="stepper-node-wrap ${step4Done ? 'completed' : step4Active ? 'active' : ''}">
              <div class="stepper-circle">${step4Done ? '✓' : '4'}</div>
              <div class="stepper-title">Stage 4: Counter C</div>
              <div class="stepper-desc">Granting Authority Sovereign Approval</div>
            </div>

            <!-- Step 5 -->
            <div class="stepper-node-wrap ${step5Done ? 'completed' : ''}">
              <div class="stepper-circle">${step5Done ? '✓' : '5'}</div>
              <div class="stepper-title">Stage 5: Issuance</div>
              <div class="stepper-desc">${isCompleted ? 'File Dispatched' : 'Security Print'}</div>
            </div>
          </div>
        </div>

        <!-- Technical Dossier Summary Table -->
        <div class="track-dossier-details">
          <table class="track-details-table">
            <tbody>
              <tr>
                <td>Application Reference Number (ARN)</td>
                <td><strong class="text-mono text-gold">${token.arn}</strong></td>
              </tr>
              <tr>
                <td>Applicant Full Name</td>
                <td><strong>${token.applicantName || token.applicant_name}</strong></td>
              </tr>
              <tr>
                <td>Passport Service Category</td>
                <td>${token.serviceType || token.service_type} (${token.category})</td>
              </tr>
              <tr>
                <td>Police Verification (PV) Pathway</td>
                <td>
                  <strong>${token.policeVerificationType || token.police_verification_type || 'PRE'}</strong> 
                  <span class="text-secondary" style="font-size:0.75rem;">
                    (${token.policeVerificationType === 'POST' ? 'Post-Police Verification (Tatkaal Dispatch)' : token.policeVerificationType === 'EXEMPT' ? 'Exempt under Passports Act' : 'Pre-Police Verification Required'})
                  </span>
                </td>
              </tr>
              ${token.fileNumber || token.file_number ? `
              <tr style="background:rgba(16, 185, 129, 0.1);">
                <td>Central Passport File Number</td>
                <td><strong class="text-green text-mono" style="font-size:1.05rem;">${token.fileNumber || token.file_number}</strong></td>
              </tr>
              ` : ''}
              <tr>
                <td>Biometrics Enrollment Quality</td>
                <td>
                  ${token.biometrics?.fingerprintQuality > 0 ? 
                    `<span class="badge badge-inservice">✓ 10-Fingerprint Enrolled (${token.biometrics.fingerprintQuality}% Quality)</span>` : 
                    `<span class="text-secondary">Pending Counter A Enrollment</span>`}
                </td>
              </tr>
              <tr>
                <td>Check-In Timestamp</td>
                <td>${new Date(token.createdAt || token.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} • Station DEL-01</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  bindEvents(container) {
    const btn = container.querySelector('#btnExecuteTrack');
    const input = container.querySelector('#trackQueryInput');

    const doSearch = () => {
      const q = input?.value.trim();
      if (q) {
        this.activeSearchQuery = q;
        this.fetchAndRenderTrack(q);
      }
    };

    if (btn) btn.addEventListener('click', doSearch);
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') doSearch();
      });
    }
  }
};

window.PSKTrack = PSKTrack;
