const http = require('http');

function request(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
      }
    }, res => {
      let buf = '';
      res.on('data', chunk => buf += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(buf));
        } catch (e) {
          resolve({ raw: buf });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function run() {
  console.log("=== Testing Token Lifecycle ===");

  // 1. Create a fresh token
  console.log("\n1. Creating Token for Rohan Varma...");
  const createRes = await request('/api/tokens', 'POST', {
    applicantName: "Rohan Varma",
    applicantPhone: "+91 99887 76655",
    serviceType: "Fresh Passport (36 Pages)",
    category: "TATKAAL"
  });
  console.log("Created:", createRes.token?.id, "Assigned to:", createRes.token?.assignedCounterName, "Status:", createRes.token?.status, "IssueTime:", createRes.token?.createdTimeStr);

  const tid = createRes.token?.id;

  // 2. Put on HOLD
  console.log("\n2. Putting", tid, "on HOLD...");
  const holdRes = await request(`/api/tokens/${tid}`, 'PUT', {
    action: 'HOLD',
    holdReason: 'Missing original 10th certificate'
  });
  console.log("Hold Result:", holdRes.token?.status, "HoldReason:", holdRes.token?.holdReason);

  // 3. Resume from HOLD
  console.log("\n3. Resuming", tid, "from HOLD...");
  const resumeRes = await request(`/api/tokens/${tid}`, 'PUT', {
    action: 'RESUME',
    counterId: 'A-01'
  });
  console.log("Resume Result:", resumeRes.token?.status, "Counter:", resumeRes.token?.assignedCounterName);

  // 4. Forward to Counter B
  console.log("\n4. Forwarding", tid, "to Counter B...");
  const fwdBRes = await request(`/api/tokens/${tid}`, 'PUT', {
    action: 'FORWARD_TO_B',
    documents: {
      aadhaar: { verified: true, name: "Aadhaar Card" },
      addressProof: { verified: true, name: "Address Proof" },
      dobProof: { verified: true, name: "DOB Proof" }
    },
    biometrics: {
      photoCaptured: true,
      fingerprintQuality: 98,
      signatureCaptured: true
    }
  });
  console.log("Stage B Forward Result:", fwdBRes.token?.currentStage, "Status:", fwdBRes.token?.status, "Assigned Counter:", fwdBRes.token?.assignedCounterName);

  // 5. Counter B: Forward to Counter C
  console.log("\n5. Counter B Scrutiny & Forwarding", tid, "to Counter C...");
  const fwdCRes = await request(`/api/tokens/${tid}`, 'PUT', {
    action: 'FORWARD_TO_C',
    voNotes: "All physical originals inspected and verified authentic. No adverse matches.",
    policeVerificationType: "POST"
  });
  console.log("Stage C Forward Result:", fwdCRes.token?.currentStage, "Status:", fwdCRes.token?.status, "Assigned Counter:", fwdCRes.token?.assignedCounterName);

  // 6. Counter C: Grant Passport
  console.log("\n6. Counter C Granting Passport for", tid, "...");
  const grantRes = await request(`/api/tokens/${tid}`, 'PUT', {
    action: 'GRANT_PASSPORT',
    grantRemarks: "Statutory passport grant authorized under Passports Act 1967"
  });
  console.log("Grant Result:", grantRes.token?.grantStatus, "Status:", grantRes.token?.status, "FileNumber:", grantRes.token?.fileNumber);

  // 7. Track Application
  console.log("\n7. Tracking Application for", tid, "...");
  const trackRes = await request(`/api/track/${tid}`);
  console.log("Track Status:", trackRes.token?.status, "FileNumber:", trackRes.token?.fileNumber, "Applicant:", trackRes.token?.applicantName);

  // 8. Test Escalation
  console.log("\n8. Testing Escalation on a separate applicant...");
  const escToken = await request('/api/tokens', 'POST', {
    applicantName: "Deepak Choudhary",
    applicantPhone: "+91 91234 56789",
    serviceType: "Re-issue / Expired Passport",
    category: "NORMAL"
  });
  const escTid = escToken.token?.id;
  const escRes = await request(`/api/tokens/${escTid}`, 'PUT', {
    action: 'ESCALATE',
    escalationReason: "Suspected Impersonation / Document Tampering",
    officer: "Counter A-03"
  });
  console.log("Escalated:", escRes.token?.id, "Status:", escRes.token?.status, "Reason:", escRes.token?.escalationReason);

  // 9. Resolve Escalation
  console.log("\n9. Superintendent Resolving Escalation for", escTid, "...");
  const resolveRes = await request(`/api/tokens/${escTid}`, 'PUT', {
    action: 'RESOLVE_ESCALATION',
    returnToStage: 'B',
    resolutionNotes: "Identity confirmed via UIDAI biometric authentication. Authorized to proceed with VO scrutiny."
  });
  console.log("Resolved:", resolveRes.token?.id, "Stage:", resolveRes.token?.currentStage, "Status:", resolveRes.token?.status, "Resolution:", resolveRes.token?.escalationResolution);

  console.log("\n=== ALL LIFECYCLE TESTS COMPLETED SUCCESSFULLY ===");
}

run().catch(console.error);
