/* ==========================================================================
   Passport Seva Kendra (PSK) - Public TV Display Board (Digital Signage) Module
   Official Government of India • Ministry of External Affairs
   Theme: White, Dark Blue (#002B49), and Yellow (#FFC72C)
   ========================================================================== */

const PSKDisplay = {
  clockInterval: null,
  pollInterval: null,
  lastAnnouncedTokenId: null,

  render(container) {
    const state = window.pskState.getState();
    const calledToken = state.lastCalledToken || (state.tokens || []).find(t => t.status === 'CALLED' || t.status === 'IN_SERVICE');
    
    let targetCounter = null;
    if (calledToken) {
      targetCounter = (state.counters || []).find(c => 
        (c.current_token_id === calledToken.id || c.currentTokenId === calledToken.id || c.id === (calledToken.counterId || calledToken.counter_id))
      );
    }

    // Audio chime & speech announcement check
    if (calledToken && calledToken.id !== this.lastAnnouncedTokenId && calledToken.status === 'CALLED') {
      this.lastAnnouncedTokenId = calledToken.id;
      const cName = targetCounter ? (targetCounter.counter_name || targetCounter.name) : (calledToken.assignedCounterName || "Assigned Counter");
      if (window.pskAudio) {
        window.pskAudio.playChime();
        setTimeout(() => {
          window.pskAudio.speakAnnouncement(calledToken.id, cName);
        }, 500);
      }
    }

    const countersA = (state.counters || []).filter(c => c.stage === 'A');
    const countersB = (state.counters || []).filter(c => c.stage === 'B');
    const countersC = (state.counters || []).filter(c => c.stage === 'C');

    container.innerHTML = `
      <div class="display-board-container">
        <!-- TV Top Bar -->
        <header class="tv-top-bar">
          <div class="tv-brand">
            <svg class="tv-emblem" viewBox="0 0 24 24" fill="#FFC72C">
              <path d="M12 2L4 6v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V6l-8-4zm0 4a3 3 0 110 6 3 3 0 010-6zm4 11.2a7.97 7.97 0 01-8 0v-1.4c0-1.33 2.67-2 4-2s4 .67 4 2v1.4z"/>
            </svg>
            <div class="tv-title-box">
              <h1>Passport Seva Kendra • New Delhi Central</h1>
              <p>Ministry of External Affairs • Government of India | Station Code: DEL-01</p>
            </div>
          </div>

          <div class="tv-clock-box">
            <div class="tv-time" id="tvLiveTime">--:--:--</div>
            <div class="tv-date" id="tvLiveDate">--</div>
          </div>
        </header>

        <!-- TV Body Split Screen -->
        <div class="tv-body">
          <!-- Left: Big Spotlight Calling Panel -->
          <div class="now-serving-spotlight ${calledToken ? 'calling' : ''}" id="spotlightCard">
            <div class="spotlight-calling-flash"></div>
            
            <div class="spotlight-header">
              🔔 NOW SERVING • टोकन घोषणा
            </div>

            <div class="spotlight-token-wrap">
              <div class="spotlight-token-id" id="spotlightTokenId">
                ${calledToken ? calledToken.id : '--'}
              </div>
              <div>
                <span class="spotlight-category-badge ${calledToken?.category === 'TATKAAL' ? 'badge-tatkaal' : calledToken?.category === 'SENIOR_CITIZEN' ? 'badge-senior' : 'badge-normal'}" id="spotlightCategoryBadge">
                  ${calledToken ? `${calledToken.category} PRIORITY` : 'STATION OPERATIONAL'}
                </span>
              </div>
            </div>

            <div class="spotlight-counter-target">
              <div class="spotlight-arrow-icon">${calledToken ? '▼' : '⏱️'}</div>
              <div style="font-size:0.85rem; text-transform:uppercase; color:var(--text-secondary); letter-spacing:1px; font-weight:700;">
                ${calledToken ? 'PROCEED TO COUNTER' : 'WAITING FOR NEXT CALL'}
              </div>
              <div class="spotlight-counter-name" id="spotlightCounterName">
                ${calledToken && targetCounter ? (targetCounter.counter_name || targetCounter.name) : (calledToken?.assignedCounterName || 'All Counters Ready')}
              </div>
              <div class="spotlight-stage-name" id="spotlightStageName">
                ${calledToken && targetCounter ? (targetCounter.stage_name || targetCounter.stageName || 'Processing Counter') : 'Lounge Waiting Area'}
              </div>
            </div>

            <div style="font-size: 0.8rem; color: #FFC72C; letter-spacing: 0.5px; font-weight:700;">
              Please carry your original identity documents and token receipt slip
            </div>
          </div>

          <!-- Right: Matrix of Active Counters (A, B, C) -->
          <div class="tv-counters-matrix">
            <!-- Stage A Column -->
            <div class="tv-stage-column">
              <div class="tv-column-header stage-a">
                <div class="tv-column-title" style="color:#60a5fa;">Counter A</div>
                <div class="tv-column-subtitle">Biometrics & Document Digitization</div>
              </div>
              <div class="tv-tokens-feed">
                ${this.renderCounterRows(countersA, state.tokens || [])}
              </div>
            </div>

            <!-- Stage B Column -->
            <div class="tv-stage-column">
              <div class="tv-column-header stage-b">
                <div class="tv-column-title" style="color:#f5d77f;">Counter B</div>
                <div class="tv-column-subtitle">Verification Officer (Original Scrutiny)</div>
              </div>
              <div class="tv-tokens-feed">
                ${this.renderCounterRows(countersB, state.tokens || [])}
              </div>
            </div>

            <!-- Stage C Column -->
            <div class="tv-stage-column">
              <div class="tv-column-header stage-c">
                <div class="tv-column-title" style="color:#34d399;">Counter C</div>
                <div class="tv-column-subtitle">Granting Officer (Statutory Approval)</div>
              </div>
              <div class="tv-tokens-feed">
                ${this.renderCounterRows(countersC, state.tokens || [])}
              </div>
            </div>
          </div>
        </div>

        <!-- Audio Test & Volume Floating Pill -->
        <div class="audio-status-pill" id="btnAudioPill" title="Click to test Audio Synthesizer">
          <span>🔊 Sound Active</span>
          <span style="font-size: 0.72rem; color: var(--text-secondary);">(Chime Enabled)</span>
        </div>

        <!-- Bottom News Ticker -->
        <div class="news-ticker">
          <div class="ticker-label">
            <span class="pulse-dot"></span> Official Notice:
          </div>
          <div class="ticker-track">
            <span>• Welcome to Passport Seva Kendra (PSK) New Delhi Central (Station DEL-01).</span>
            <span>• Direct counter routing active: Tokens are assigned directly to biometrics counters upon check-in.</span>
            <span>• Tatkaal, Senior Citizens, and PwD applicants are automatically routed with fast-track priority.</span>
            <span>• Keep original Aadhaar Card, Address Proof, and Birth Certificate ready with self-attested copies.</span>
            <span>• Track your live progress from your phone anytime via the Track Application portal.</span>
          </div>
        </div>
      </div>
    `;

    this.startLiveClock(container);
    this.startActivePolling();
    this.bindEvents(container);
  },

  renderCounterRows(counters, tokens) {
    if (!counters || counters.length === 0) {
      return `<p class="text-muted" style="text-align:center; padding:20px;">No counters configured.</p>`;
    }

    return counters.map(counter => {
      const activeToken = tokens.find(t => t.id === (counter.current_token_id || counter.currentTokenId));
      const isCalling = activeToken && (activeToken.status === 'CALLED' || activeToken.status === 'IN_SERVICE');

      return `
        <div class="tv-token-entry ${isCalling ? 'calling-active' : ''}">
          <div>
            <div class="tv-token-badge ${activeToken?.category === 'TATKAAL' ? 'text-saffron' : activeToken?.category === 'SENIOR_CITIZEN' ? 'text-gold' : 'text-white'}">
              ${activeToken ? activeToken.id : '---'}
            </div>
            <div style="font-size:0.75rem; color:var(--text-secondary);">
              ${activeToken ? (activeToken.applicantName || activeToken.applicant_name || 'Applicant').split(' ')[0] : 'Ready for next'}
            </div>
          </div>
          <div>
            <span class="tv-counter-pill">${counter.counter_name || counter.name}</span>
          </div>
        </div>
      `;
    }).join('');
  },

  startLiveClock(container) {
    const updateTime = () => {
      const now = new Date();
      const timeEl = container.querySelector('#tvLiveTime');
      const dateEl = container.querySelector('#tvLiveDate');
      if (timeEl) {
        timeEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
      if (dateEl) {
        dateEl.textContent = now.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      }
    };

    updateTime();
    if (this.clockInterval) clearInterval(this.clockInterval);
    this.clockInterval = setInterval(updateTime, 1000);
  },

  startActivePolling() {
    if (this.pollInterval) return;
    this.pollInterval = setInterval(async () => {
      try {
        await window.pskState.fetchInitialState();
      } catch (e) {
        // silent background poll
      }
    }, 1500);
  },

  bindEvents(container) {
    const audioPill = container.querySelector('#btnAudioPill');
    if (audioPill) {
      audioPill.addEventListener('click', () => {
        if (window.pskAudio) {
          window.pskAudio.playChime();
        }
      });
    }
  }
};

window.PSKDisplay = PSKDisplay;
