/* ==========================================================================
   Passport Seva Kendra (PSK) - Citizen Mobile Live Queue Tracker Module
   ========================================================================== */

const PSKCitizen = {
  currentTokenId: null,

  render(container, initialTokenId = null) {
    const state = window.pskState.getState();
    const tokens = state.tokens || [];

    if (initialTokenId) {
      this.currentTokenId = initialTokenId;
    } else if (!this.currentTokenId && tokens.length > 0) {
      this.currentTokenId = tokens[0].id;
    }

    const currentToken = state.tokens.find(t => t.id === this.currentTokenId) || tokens[0];

    container.innerHTML = `
      <div class="citizen-wrapper">
        <!-- Search / Lookup Bar -->
        <div class="psk-card" style="padding:16px;">
          <div class="flex-between" style="gap:12px;">
            <div style="flex:1;">
              <input type="text" id="citizenSearchInput" class="form-input text-mono" placeholder="Enter Token ID (e.g. T-101) or ARN" value="${currentToken ? currentToken.id : ''}">
            </div>
            <button class="btn btn-primary" id="btnTrackToken">Track Token</button>
          </div>
        </div>

        ${currentToken ? this.renderLivePass(currentToken, state) : this.renderNoTokenFound()}
      </div>
    `;

    this.bindEvents(container);
  },

  renderNoTokenFound() {
    return `
      <div class="psk-card" style="text-align:center; padding: 40px 20px;">
        <div style="font-size:2.5rem; margin-bottom:12px;">🔍</div>
        <h3 style="color:var(--text-white); font-family:var(--font-heading);">Token Not Found</h3>
        <p class="text-secondary" style="font-size:0.85rem; margin-top:6px;">Please enter a valid Token ID (e.g. T-101, S-201, N-301) or your 12-digit ARN number.</p>
      </div>
    `;
  },

  renderLivePass(token, state) {
    const isCalled = token.status === 'CALLED';
    const isInService = token.status === 'IN_SERVICE';
    const isCompleted = token.status === 'COMPLETED';

    // Find assigned counter
    const counter = state.counters.find(c => c.id === token.counterId || c.currentTokenId === token.id);
    const counterName = counter ? counter.name : (token.currentStage === 'A' ? 'Counter A Lounge' : token.currentStage === 'B' ? 'Counter B Lounge' : 'Counter C Lounge');

    // Calculate queue position (how many ahead of this token)
    const stageQueue = window.pskState.getStageQueue(token.currentStage);
    const position = stageQueue.findIndex(t => t.id === token.id);
    const aheadCount = position > 0 ? position : (isInService || isCalled ? 0 : 1);
    const estWait = aheadCount * (token.category === 'TATKAAL' ? 3 : 5);

    return `
      <!-- Digital Boarding Pass -->
      <div class="citizen-pass-card">
        <div class="pass-top-strip"></div>
        
        <div class="pass-header">
          <div class="pass-brand">
            <svg class="pass-emblem" viewBox="0 0 24 24" fill="#d4af37">
              <path d="M12 2L4 6v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V6l-8-4zm0 4a3 3 0 110 6 3 3 0 010-6zm4 11.2a7.97 7.97 0 01-8 0v-1.4c0-1.33 2.67-2 4-2s4 .67 4 2v1.4z"/>
            </svg>
            <div class="pass-title-group">
              <h3>Passport Seva Digital Pass</h3>
              <p>Government of India • Ministry of External Affairs</p>
            </div>
          </div>
          <span class="badge ${token.category === 'TATKAAL' ? 'badge-tatkaal' : token.category === 'SENIOR_CITIZEN' ? 'badge-senior' : 'badge-normal'}">
            ${token.category}
          </span>
        </div>

        <div class="pass-body">
          <!-- Token Callout -->
          <div class="pass-token-hero">
            <div class="pass-token-large">${token.id}</div>
            <div class="pass-arn-tag">${token.arn}</div>
            <div style="font-size:1rem; font-weight:700; color:var(--text-white); margin-top:4px;">${token.applicantName}</div>
            <div style="font-size:0.78rem; color:var(--text-secondary);">${token.serviceType}</div>
          </div>

          <!-- Active Calling Banner if Called -->
          ${(isCalled || isInService) ? `
            <div class="calling-banner-alert">
              <div class="calling-banner-icon">🔔</div>
              <div class="calling-banner-text">
                <h4>PROCEED TO ${counterName.toUpperCase()} NOW!</h4>
                <p>Your token is being called for ${token.currentStage === 'A' ? 'Biometrics & Photo' : token.currentStage === 'B' ? 'Original Document Scrutiny' : 'Final Granting Approval'}.</p>
              </div>
            </div>
          ` : ''}

          <!-- Wait & Position Metrics -->
          <div class="citizen-stats-row">
            <div class="citizen-stat-box">
              <span class="citizen-stat-val">${aheadCount}</span>
              <span class="citizen-stat-lbl">Applicants Ahead</span>
            </div>
            <div class="citizen-stat-box">
              <span class="citizen-stat-val">${isCalled || isInService ? '0 min' : `~${estWait} min`}</span>
              <span class="citizen-stat-lbl">Estimated Wait Time</span>
            </div>
          </div>

          <!-- 5-Step Journey Timeline -->
          <div class="psk-journey-timeline">
            <div style="font-size:0.8rem; font-weight:700; color:var(--gold-light); text-transform:uppercase; margin-bottom:6px;">
              Live Progress Tracker
            </div>

            <div class="timeline-step completed">
              <div class="step-node">✓</div>
              <div class="step-info">
                <span class="step-title">Kiosk / Reception Check-in</span>
                <span class="step-status text-green">Token Generated & Lounge Allocated</span>
              </div>
            </div>

            <div class="timeline-step ${token.currentStage === 'A' && (isCalled || isInService) ? 'active' : (token.currentStage === 'B' || token.currentStage === 'C' || isCompleted) ? 'completed' : ''}">
              <div class="step-node">${(token.currentStage === 'B' || token.currentStage === 'C' || isCompleted) ? '✓' : '2'}</div>
              <div class="step-info">
                <span class="step-title">Counter A (Biometrics & Docs)</span>
                <span class="step-status ${token.currentStage === 'A' ? 'text-gold' : 'text-secondary'}">
                  ${(token.currentStage === 'B' || token.currentStage === 'C' || isCompleted) ? 'Biometrics Enrolled (98%)' : (token.currentStage === 'A' ? 'In Progress / Calling' : 'Waiting in Queue')}
                </span>
              </div>
            </div>

            <div class="timeline-step ${token.currentStage === 'B' && (isCalled || isInService) ? 'active' : (token.currentStage === 'C' || isCompleted) ? 'completed' : ''}">
              <div class="step-node">${(token.currentStage === 'C' || isCompleted) ? '✓' : '3'}</div>
              <div class="step-info">
                <span class="step-title">Counter B (Verification Officer)</span>
                <span class="step-status ${token.currentStage === 'B' ? 'text-gold' : 'text-secondary'}">
                  ${(token.currentStage === 'C' || isCompleted) ? 'Originals Scrutinized & Cleared' : (token.currentStage === 'B' ? 'Under Scrutiny' : 'Pending Counter A')}
                </span>
              </div>
            </div>

            <div class="timeline-step ${token.currentStage === 'C' && (isCalled || isInService) ? 'active' : isCompleted ? 'completed' : ''}">
              <div class="step-node">${isCompleted ? '✓' : '4'}</div>
              <div class="step-info">
                <span class="step-title">Counter C (Granting Officer)</span>
                <span class="step-status ${token.currentStage === 'C' ? 'text-gold' : 'text-secondary'}">
                  ${isCompleted ? 'Approved & Granted' : (token.currentStage === 'C' ? 'Under Sovereign Review' : 'Pending Scrutiny')}
                </span>
              </div>
            </div>

            <div class="timeline-step ${isCompleted ? 'completed' : ''}">
              <div class="step-node">${isCompleted ? '✓' : '5'}</div>
              <div class="step-info">
                <span class="step-title">Passport Dispatch & Exit</span>
                <span class="step-status ${isCompleted ? 'text-green' : 'text-secondary'}">
                  ${isCompleted ? `File: ${token.fileNumber || 'DEL80194821/26'} Dispatched` : 'Final Step'}
                </span>
              </div>
            </div>
          </div>

          <!-- SMS Notification Simulation Card -->
          <div class="sms-simulation-box">
            <div class="sms-icon">💬</div>
            <div class="sms-text">
              <span class="sms-sender">SMS Alert • mPassport-Seva</span>
              <span class="sms-content">
                ${(isCalled || isInService) ? 
                  `"Dear ${token.applicantName}, Token ${token.id} has been CALLED to ${counterName}. Please proceed immediately."` :
                  `"Dear ${token.applicantName}, your Token ${token.id} is queued at Counter ${token.currentStage}. Approx wait: ${estWait} mins."`}
              </span>
            </div>
          </div>

          <!-- Feedback Section -->
          <div style="background:rgba(10,24,41,0.5); padding:16px; border-radius:var(--radius-md); border:1px solid var(--border-subtle); text-align:center;">
            <div style="font-size:0.85rem; font-weight:700; color:var(--text-white); margin-bottom:6px;">Rate Your Experience Today</div>
            <div style="font-size:1.4rem; cursor:pointer; margin-bottom:8px;" id="starRatings">
              ⭐⭐⭐⭐⭐
            </div>
            <button class="btn btn-secondary btn-sm" onclick="alert('Thank you for rating Passport Seva Kendra! Your feedback has been recorded.')">
              Submit Feedback
            </button>
          </div>
        </div>
      </div>
    `;
  },

  bindEvents(container) {
    const btnTrack = container.querySelector('#btnTrackToken');
    const input = container.querySelector('#citizenSearchInput');

    const handleSearch = () => {
      const q = input?.value.trim();
      if (q) {
        const found = window.pskState.findToken(q);
        if (found) {
          this.currentTokenId = found.id;
        } else {
          this.currentTokenId = q.toUpperCase();
        }
        this.render(container);
      }
    };

    if (btnTrack) btnTrack.addEventListener('click', handleSearch);
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleSearch();
      });
    }
  }
};

window.PSKCitizen = PSKCitizen;
