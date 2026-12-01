/* ==========================================================================
   Passport Seva Kendra (PSK) - Station Superintendent & Admin Module
   Official Government of India • Ministry of External Affairs
   ========================================================================== */

const PSKAdmin = {
  render(container) {
    const state = window.pskState.getState();
    const tokens = state.tokens || [];
    const counters = state.counters || [];
    const logs = state.auditLogs || [];

    const now = Date.now();
    const waitingTokens = tokens.filter(t => t.status === 'WAITING');
    const inServiceTokens = tokens.filter(t => t.status === 'IN_SERVICE' || t.status === 'CALLED');
    const completedTokens = tokens.filter(t => t.status === 'COMPLETED');
    const escalatedTokens = tokens.filter(t => t.status === 'ESCALATED');

    // Calculate Average Wait Time
    let totalWaitMins = 0;
    tokens.forEach(t => {
      const wait = Math.floor((now - (t.createdAt || t.created_at)) / 60000);
      totalWaitMins += wait;
    });
    const avgWait = tokens.length > 0 ? Math.round(totalWaitMins / tokens.length) : 0;

    // SLA Breaches (> 15 mins)
    const breaches = tokens.filter(t => (t.status === 'WAITING' || t.status === 'IN_SERVICE') && ((now - (t.createdAt || t.created_at)) / 60000 >= 15));

    container.innerHTML = `
      <div class="admin-grid">
        <!-- Station Operational KPIs -->
        <div class="kpi-row">
          <div class="kpi-card">
            <div class="kpi-icon-wrap" style="color:var(--gold-primary);">
              <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"></path></svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value">${tokens.length}</span>
              <span class="kpi-label">Tokens Issued Today</span>
            </div>
          </div>

          <div class="kpi-card blue">
            <div class="kpi-icon-wrap" style="color:var(--blue-bright);">
              <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value">${avgWait} min</span>
              <span class="kpi-label">Average Wait Time</span>
            </div>
          </div>

          <div class="kpi-card ${breaches.length > 0 ? 'urgent' : ''}">
            <div class="kpi-icon-wrap" style="color:${breaches.length > 0 ? '#ef4444' : 'var(--text-secondary)'};">
              <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value ${breaches.length > 0 ? 'text-urgent' : ''}">${breaches.length}</span>
              <span class="kpi-label">SLA Attention Required</span>
            </div>
          </div>

          <div class="kpi-card success">
            <div class="kpi-icon-wrap" style="color:var(--green-light);">
              <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value text-green">${completedTokens.length}</span>
              <span class="kpi-label">Passports Granted & Dispatched</span>
            </div>
          </div>
        </div>

        <!-- 2-Column Split: Dynamic Counter Allocation & SLA Monitor -->
        <div class="admin-split">
          <!-- Counter Allocation Matrix -->
          <div class="psk-card">
            <div class="card-header">
              <h2 class="card-title">
                <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>
                Dynamic Counter Allocation & Workload Balancing
              </h2>
              <span class="badge badge-normal" style="font-size:0.75rem;">Real-Time Reallocation</span>
            </div>

            <p class="text-secondary" style="font-size:0.85rem; margin-bottom:14px;">
              Reassign active counters to Stage A, Stage B, or Stage C dynamically to resolve congestion and eliminate applicant waiting bottlenecks.
            </p>

            <div class="counter-matrix-grid">
              ${this.renderCounterCards(counters)}
            </div>
          </div>

          <!-- Right Column: SLA Monitor & Broadcast -->
          <div style="display:flex; flex-direction:column; gap:20px;">
            <!-- SLA Monitor -->
            <div class="psk-card">
              <div class="card-header">
                <h2 class="card-title" style="color:${breaches.length > 0 ? '#f87171' : 'var(--text-white)'};">
                  <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                  SLA Wait Time Monitor (&gt; 15 Mins)
                </h2>
                <span class="badge ${breaches.length > 0 ? 'badge-tatkaal' : 'badge-normal'}">${breaches.length} Alert(s)</span>
              </div>

              <div class="sla-breach-list">
                ${this.renderSlaBreaches(breaches, now)}
              </div>
            </div>

            <!-- Station Broadcast Announcement -->
            <div class="psk-card">
              <div class="card-header">
                <h3 class="card-title">
                  <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"></path></svg>
                  Broadcast Station Notice
                </h3>
              </div>
              <div class="form-group">
                <input type="text" id="adminBroadcastText" class="form-input" placeholder="e.g. Counter B-02 now operational for original document scrutiny...">
                <button class="btn btn-saffron" id="btnAdminBroadcast" style="margin-top: 8px;">
                  Broadcast to All Display Boards
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Escalated Applications Docket -->
        <div class="psk-card" style="border: 2px solid ${escalatedTokens.length > 0 ? '#DC2626' : 'var(--border-color)'};">
          <div class="card-header">
            <h2 class="card-title" style="color:${escalatedTokens.length > 0 ? '#B91C1C' : 'var(--psk-navy)'};">
              <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              Escalated Applications Docket (Station Superintendent Review)
            </h2>
            <span class="badge" style="background:${escalatedTokens.length > 0 ? '#FEF2F2' : '#F1F5F9'}; color:${escalatedTokens.length > 0 ? '#DC2626' : 'var(--text-muted)'}; font-weight:700;">
              ${escalatedTokens.length} Escalated File(s)
            </span>
          </div>

          <p class="text-secondary" style="font-size:0.85rem; margin-bottom:14px;">
            Applications flagged by Counter Officers for supervisory adjudication, watchlist scrutiny, or statutory discretion under the Passports Act 1967.
          </p>

          <div class="escalated-list-wrapper">
            ${this.renderEscalatedList(escalatedTokens)}
          </div>
        </div>

        <!-- Audit Trail Table -->
        <div class="psk-card">
          <div class="card-header">
            <h2 class="card-title">
              <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
              Station Operations Audit Trail
            </h2>
            <div class="flex-gap-sm">
              <button class="btn btn-secondary btn-sm" id="btnRefreshLogs">↻ Refresh Log</button>
              <button class="btn btn-danger btn-sm" id="btnClearQueue">Clear Station Queue</button>
            </div>
          </div>

          <div class="audit-table-wrap">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Officer / Terminal</th>
                  <th>Action</th>
                  <th>Audit Observations</th>
                </tr>
              </thead>
              <tbody>
                ${this.renderAuditLogs(logs)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(container);
  },

  renderCounterCards(counters) {
    return counters.map(counter => {
      let statusClass = 'badge-inservice';
      if (counter.status === 'BUSY') statusClass = 'badge-tatkaal';
      else if (counter.status === 'BREAK') statusClass = 'badge-waiting';

      return `
        <div class="counter-manage-card" data-counter-id="${counter.id}">
          <div class="counter-manage-header">
            <span class="counter-manage-name">${counter.counter_name || counter.name}</span>
            <span class="badge ${statusClass}">${counter.status}</span>
          </div>

          <div class="counter-manage-officer">Officer: <strong>${counter.assigned_officer || counter.officer}</strong></div>
          <div style="font-size:0.75rem; color:var(--text-secondary);">Serving Token: <strong class="text-gold">${counter.current_token_id || counter.currentTokenId || 'Idle'}</strong></div>

          <div class="counter-manage-controls">
            <label style="font-size:0.72rem; color:var(--text-secondary); text-transform:uppercase;">Reassign Stage:</label>
            <select class="form-select select-counter-stage" data-counter-id="${counter.id}" style="padding:4px 8px; font-size:0.8rem;">
              <option value="A" ${counter.stage === 'A' ? 'selected' : ''}>Stage A (Biometrics)</option>
              <option value="B" ${counter.stage === 'B' ? 'selected' : ''}>Stage B (Verification)</option>
              <option value="C" ${counter.stage === 'C' ? 'selected' : ''}>Stage C (Granting)</option>
            </select>
          </div>
        </div>
      `;
    }).join('');
  },

  renderSlaBreaches(breaches, now) {
    if (!breaches || breaches.length === 0) {
      return `<p class="text-secondary" style="text-align:center; padding: 24px; font-size:0.85rem;">✓ All station queues operating within standard SLA limits (&lt;15 mins).</p>`;
    }

    return breaches.map(token => {
      const waitMins = Math.floor((now - (token.createdAt || token.created_at)) / 60000);
      return `
        <div class="sla-item">
          <div class="sla-item-left">
            <span style="font-weight:700; color:var(--text-white);">${token.id}</span>
            <span style="font-size:0.8rem; color:var(--text-secondary);">${token.applicantName || token.applicant_name} (${token.category})</span>
          </div>
          <div>
            <span class="sla-wait-time">⏱️ ${waitMins} mins wait</span>
          </div>
        </div>
      `;
    }).join('');
  },

  renderEscalatedList(escalated) {
    if (!escalated || escalated.length === 0) {
      return `<p class="text-secondary" style="text-align:center; padding: 20px; font-size:0.85rem;">✓ No applications currently flagged for escalation. All stations operating smoothly.</p>`;
    }

    return escalated.map(token => {
      return `
        <div class="escalated-item" style="background:#FEF2F2; border:1px solid #FECACA; border-radius:var(--radius-sm); padding:14px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; gap:14px; flex-wrap:wrap;">
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-family:var(--font-heading); font-size:1.1rem; font-weight:900; color:#B91C1C;">${token.id}</span>
              <span class="badge ${token.category === 'TATKAAL' ? 'badge-tatkaal' : 'badge-normal'}">${token.category}</span>
              <span style="font-size:0.75rem; color:var(--text-muted);">ARN: <strong style="color:var(--psk-navy); font-family:var(--font-mono);">${token.arn}</strong></span>
            </div>
            <div style="font-size:0.88rem; font-weight:700; color:#1E293B; margin-top:4px;">
              ${token.applicantName} (${token.serviceType})
            </div>
            <div style="font-size:0.78rem; color:#991B1B; margin-top:2px;">
              Flag: <strong>${token.escalationReason || 'Flagged for Senior Review'}</strong> • Escalated by: ${token.escalatedBy || 'Officer'}
            </div>
          </div>
          <button class="btn btn-warning btn-sm btn-adjudicate-escalation" data-token-id="${token.id}" style="background:#B91C1C; color:#FFFFFF; border:none; padding:8px 16px; font-weight:700;">
            ⚖️ Adjudicate & Reassign
          </button>
        </div>
      `;
    }).join('');
  },

  renderAuditLogs(logs) {
    if (!logs || logs.length === 0) {
      return `<tr><td colspan="4" style="text-align:center; padding:20px;">No operational audit entries recorded.</td></tr>`;
    }

    return logs.slice(0, 12).map(log => {
      return `
        <tr>
          <td class="text-mono" style="font-size:0.75rem; color:var(--text-gold);">${new Date(log.timestamp || log.time).toLocaleTimeString()}</td>
          <td><strong>${log.officer_name || log.user}</strong></td>
          <td><span class="badge badge-normal">${log.action}</span></td>
          <td class="text-secondary">${log.details}</td>
        </tr>
      `;
    }).join('');
  },

  bindEvents(container) {
    // Adjudicate Escalations
    const adjudicateButtons = container.querySelectorAll('.btn-adjudicate-escalation');
    adjudicateButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tokenId = btn.dataset.tokenId;
        const state = window.pskState.getState();
        const token = (state.tokens || []).find(t => t.id === tokenId);
        if (!token) return;

        window.PSKModals.showResolveModal(token, async (returnStage, notes) => {
          try {
            await window.pskState.updateToken(token.id, {
              action: 'RESOLVE_ESCALATION',
              returnToStage: returnStage,
              resolutionNotes: notes,
              officer: 'Station Superintendent (Senior Review)'
            });
            this.render(container);
          } catch (err) {
            alert("Error resolving escalation: " + err.message);
          }
        });
      });
    });

    const stageSelects = container.querySelectorAll('.select-counter-stage');
    stageSelects.forEach(sel => {
      sel.addEventListener('change', async (e) => {
        const counterId = sel.dataset.counterId;
        const newStage = e.target.value;
        try {
          await window.pskState.updateCounter(counterId, { stage: newStage });
          alert(`Counter ${counterId} reallocated to Stage ${newStage}. Public display board updated.`);
        } catch (err) {
          alert("Failed to update counter: " + err.message);
        }
      });
    });

    const btnBroadcast = container.querySelector('#btnAdminBroadcast');
    if (btnBroadcast) {
      btnBroadcast.addEventListener('click', async () => {
        const input = container.querySelector('#adminBroadcastText');
        const text = input?.value.trim();
        if (text) {
          await window.pskState.broadcastAnnouncement(text, "PRIORITY");
          input.value = '';
          alert("Station notice broadcasted to all digital display screens.");
        }
      });
    }

    const btnRefresh = container.querySelector('#btnRefreshLogs');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', () => {
        this.render(container);
      });
    }

    // Clear Station Queue
    const btnClear = container.querySelector('#btnClearQueue');
    if (btnClear) {
      btnClear.addEventListener('click', async () => {
        if (confirm("Are you sure you want to clear all active tokens from the station queue?")) {
          try {
            await fetch('/api/queue/clear', { method: 'POST' });
            await window.pskState.fetchInitialState();
            this.render(container);
            alert("Station queue cleared successfully.");
          } catch (e) {
            alert("Error clearing queue: " + e.message);
          }
        }
      });
    }
  }
};

window.PSKAdmin = PSKAdmin;
