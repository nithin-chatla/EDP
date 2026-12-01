/* ==========================================================================
   Passport Seva Kendra (PSK) - Official Administrative Modals Module
   Government of India • Ministry of External Affairs
   Theme: White, Dark Blue (#002B49), and Yellow (#FFC72C)
   ========================================================================== */

const PSKModals = {
  // 1. Put on Administrative Hold Modal
  showHoldModal(token, onConfirm) {
    const existing = document.getElementById('pskHoldModal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'pskHoldModal';

    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 520px; padding: 24px;">
        <div class="flex-between" style="border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 16px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:1.4rem;">⚠️</span>
            <div>
              <h3 style="font-size:1.15rem; color:var(--psk-navy); font-family:var(--font-heading); margin:0;">Place Application on Administrative Hold</h3>
              <div style="font-size:0.75rem; color:var(--text-muted);">Application ID: <strong>${token.arn}</strong> • Token: <strong style="color:var(--psk-navy);">${token.id}</strong></div>
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" id="btnCancelHold">✕</button>
        </div>

        <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:var(--radius-sm); padding:10px 14px; margin-bottom:16px; font-size:0.82rem; color:#92400E;">
          <strong>Applicant:</strong> ${token.applicantName} (${token.serviceType || 'Passport'})<br>
          Putting this application on hold will suspend active processing and free this counter for the next applicant. The application can be resumed at any time from the "On Hold" queue.
        </div>

        <form id="holdForm" onsubmit="event.preventDefault();">
          <div class="form-group">
            <label class="form-label">Primary Administrative Hold Reason *</label>
            <select id="selHoldReason" class="form-select" required>
              <option value="Missing Original Address Proof / Utility Bill">Missing Original Address Proof / Utility Bill</option>
              <option value="Spelling Discrepancy between Aadhaar & Matriculation Certificate">Spelling Discrepancy between Aadhaar & Matriculation Certificate</option>
              <option value="Biometric Fingerprint Match below Quality Threshold">Biometric Fingerprint Match below Quality Threshold</option>
              <option value="Pending Parental Consent / Annexure D for Minor">Pending Parental Consent / Annexure D for Minor</option>
              <option value="Clarification Required on Prior Passport Number / Loss Report">Clarification Required on Prior Passport Number / Loss Report</option>
              <option value="Awaiting Police Station Jurisdiction Clarification">Awaiting Police Station Jurisdiction Clarification</option>
              <option value="CUSTOM">Other Specific Administrative Observation...</option>
            </select>
          </div>

          <div class="form-group" id="customHoldGroup" style="display:none;">
            <label class="form-label">Specify Observation Details *</label>
            <input type="text" id="txtCustomHold" class="form-input" placeholder="Enter specific query / clarification required...">
          </div>

          <div class="form-group">
            <label class="form-label">Officer Examination Notes (Permanent Audit Log)</label>
            <textarea id="txtHoldNotes" class="form-input" rows="2" placeholder="e.g. Applicant requested 15 minutes to retrieve original electricity bill from spouse..."></textarea>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px; border-top:1px solid var(--border-color); padding-top:14px;">
            <button type="button" class="btn btn-secondary" id="btnHoldDismiss">Cancel</button>
            <button type="submit" class="btn btn-warning" id="btnConfirmHold" style="background:#D97706; color:#FFFFFF; border:none; font-weight:700;">
              ⚠️ Confirm & Suspend Token
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);

    const sel = overlay.querySelector('#selHoldReason');
    const customGroup = overlay.querySelector('#customHoldGroup');
    sel.addEventListener('change', () => {
      customGroup.style.display = sel.value === 'CUSTOM' ? 'block' : 'none';
    });

    const close = () => overlay.remove();
    overlay.querySelector('#btnCancelHold').addEventListener('click', close);
    overlay.querySelector('#btnHoldDismiss').addEventListener('click', close);

    overlay.querySelector('#holdForm').addEventListener('submit', () => {
      let reason = sel.value;
      if (reason === 'CUSTOM') {
        reason = overlay.querySelector('#txtCustomHold').value.trim() || 'Other administrative clarification required';
      }
      const notes = overlay.querySelector('#txtHoldNotes').value.trim();
      const fullReason = notes ? `${reason} (Notes: ${notes})` : reason;
      close();
      if (typeof onConfirm === 'function') {
        onConfirm(fullReason);
      }
    });
  },

  // 2. Escalate to Station Superintendent Modal
  showEscalateModal(token, onConfirm) {
    const existing = document.getElementById('pskEscalateModal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'pskEscalateModal';

    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 520px; padding: 24px;">
        <div class="flex-between" style="border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 16px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:1.4rem;">🚨</span>
            <div>
              <h3 style="font-size:1.15rem; color:#B91C1C; font-family:var(--font-heading); margin:0;">Escalate Docket to Station Superintendent</h3>
              <div style="font-size:0.75rem; color:var(--text-muted);">Application: <strong>${token.arn}</strong> • Token: <strong style="color:var(--psk-navy);">${token.id}</strong></div>
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" id="btnCancelEscalate">✕</button>
        </div>

        <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:var(--radius-sm); padding:10px 14px; margin-bottom:16px; font-size:0.82rem; color:#991B1B;">
          <strong>Applicant:</strong> ${token.applicantName}<br>
          Escalation transfers this file directly to the Senior Superintendent's supervisory review bench for statutory discretion, watchlist adjudication, or security clearance.
        </div>

        <form id="escalateForm" onsubmit="event.preventDefault();">
          <div class="form-group">
            <label class="form-label">Escalation Reason / Flag Type *</label>
            <select id="selEscalateReason" class="form-select" required>
              <option value="Suspected Impersonation / Document Tampering">Suspected Impersonation / Document Tampering</option>
              <option value="Adverse Immigration / Blacklist Database Match">Adverse Immigration / Blacklist Database Match</option>
              <option value="Pending Court Order / Statutory Bar under Passports Act 1967">Pending Court Order / Statutory Bar under Passports Act 1967</option>
              <option value="Complex Disputed Indian Citizenship / Dual Passport Claim">Complex Disputed Indian Citizenship / Dual Passport Claim</option>
              <option value="Emergency Tatkaal Waiver / Discretionary Review Required">Emergency Tatkaal Waiver / Discretionary Review Required</option>
              <option value="CUSTOM">Other Critical Operational Discrepancy...</option>
            </select>
          </div>

          <div class="form-group" id="customEscalateGroup" style="display:none;">
            <label class="form-label">Specify Discrepancy *</label>
            <input type="text" id="txtCustomEscalate" class="form-input" placeholder="State specific reason for escalation...">
          </div>

          <div class="form-group">
            <label class="form-label">Officer Findings & Substantiation Remarks *</label>
            <textarea id="txtEscalateNotes" class="form-input" rows="3" placeholder="Detail specific discrepancies observed during physical document scrutiny or biometric verification..." required></textarea>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px; border-top:1px solid var(--border-color); padding-top:14px;">
            <button type="button" class="btn btn-secondary" id="btnEscalateDismiss">Cancel</button>
            <button type="submit" class="btn btn-danger" id="btnConfirmEscalate" style="background:#DC2626; color:#FFFFFF; border:none; font-weight:700;">
              🚨 Confirm Escalation to Superintendent
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);

    const sel = overlay.querySelector('#selEscalateReason');
    const customGroup = overlay.querySelector('#customEscalateGroup');
    sel.addEventListener('change', () => {
      customGroup.style.display = sel.value === 'CUSTOM' ? 'block' : 'none';
    });

    const close = () => overlay.remove();
    overlay.querySelector('#btnCancelEscalate').addEventListener('click', close);
    overlay.querySelector('#btnEscalateDismiss').addEventListener('click', close);

    overlay.querySelector('#escalateForm').addEventListener('submit', () => {
      let reason = sel.value;
      if (reason === 'CUSTOM') {
        reason = overlay.querySelector('#txtCustomEscalate').value.trim() || 'Critical operational discrepancy';
      }
      const notes = overlay.querySelector('#txtEscalateNotes').value.trim();
      const fullReason = notes ? `${reason} (Officer Notes: ${notes})` : reason;
      close();
      if (typeof onConfirm === 'function') {
        onConfirm(fullReason);
      }
    });
  },

  // 3. Superintendent Escalation Resolution Modal
  showResolveModal(token, onConfirm) {
    const existing = document.getElementById('pskResolveModal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'pskResolveModal';

    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 520px; padding: 24px;">
        <div class="flex-between" style="border-bottom: 1px solid var(--border-color); padding-bottom: 12px; margin-bottom: 16px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:1.4rem;">⚖️</span>
            <div>
              <h3 style="font-size:1.15rem; color:var(--psk-navy); font-family:var(--font-heading); margin:0;">Superintendent Escalation Adjudication</h3>
              <div style="font-size:0.75rem; color:var(--text-muted);">Docket: <strong>${token.arn}</strong> • Token: <strong style="color:var(--psk-navy);">${token.id}</strong></div>
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" id="btnCancelResolve">✕</button>
        </div>

        <div style="background:#F8FAFC; border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:12px; margin-bottom:16px;">
          <div style="font-size:0.75rem; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Officer Escalation Report</div>
          <div style="font-weight:700; color:#DC2626; margin-top:2px; font-size:0.85rem;">${token.escalationReason || 'Flagged for Senior Review'}</div>
          <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:4px;">Applicant: ${token.applicantName} • Service: ${token.serviceType}</div>
        </div>

        <form id="resolveForm" onsubmit="event.preventDefault();">
          <div class="form-group">
            <label class="form-label">Adjudication Decision *</label>
            <select id="selReturnStage" class="form-select" required>
              <option value="A">Clear & Reassign to Counter A (Biometrics & Docs)</option>
              <option value="B" selected>Clear & Reassign to Counter B (Verification Officer)</option>
              <option value="C">Clear & Fast-Track to Counter C (Granting Authority)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Superintendent Statutory Orders / Directives *</label>
            <textarea id="txtResolveNotes" class="form-input" rows="3" placeholder="e.g. Scrutinized secondary proofs and central biometric log. Discrepancy resolved. Officer directed to complete verification..." required>Documents verified under supervisory powers. Discrepancy explained and approved. Proceed with standard processing.</textarea>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px; border-top:1px solid var(--border-color); padding-top:14px;">
            <button type="button" class="btn btn-secondary" id="btnResolveDismiss">Cancel</button>
            <button type="submit" class="btn btn-success" id="btnConfirmResolve" style="font-weight:700;">
              ✓ Authorize & Return to Queue
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);

    const close = () => overlay.remove();
    overlay.querySelector('#btnCancelResolve').addEventListener('click', close);
    overlay.querySelector('#btnResolveDismiss').addEventListener('click', close);

    overlay.querySelector('#resolveForm').addEventListener('submit', () => {
      const returnStage = overlay.querySelector('#selReturnStage').value;
      const notes = overlay.querySelector('#txtResolveNotes').value.trim();
      close();
      if (typeof onConfirm === 'function') {
        onConfirm(returnStage, notes);
      }
    });
  }
};

window.PSKModals = PSKModals;
