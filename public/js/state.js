/* ==========================================================================
   Passport Seva Kendra (PSK) - Central Reactive State & Multi-Tab Sync
   ========================================================================== */

class PSKStateManager {
  constructor() {
    this.state = {
      pskInfo: {
        name: "Passport Seva Kendra - Hyderabad",
        stationCode: "DEL-01",
        city: "Hyderabad"
      },
      tokens: [],
      counters: [],
      announcements: [],
      auditLogs: [],
      slaSettings: {
        maxWaitStageA_Mins: 20,
        maxWaitStageB_Mins: 15,
        maxWaitStageC_Mins: 15,
        tatkaalWeightMultiplier: 2.5
      },
      lastCalledToken: null
    };

    this.listeners = [];
    this.broadcastChannel = null;

    this.initBroadcastChannel();
    this.fetchInitialState();
  }

  // Cross-tab synchronization via HTML5 BroadcastChannel
  initBroadcastChannel() {
    try {
      if ('BroadcastChannel' in window) {
        this.broadcastChannel = new BroadcastChannel('psk_queue_sync_channel');
        this.broadcastChannel.onmessage = (event) => {
          if (event.data && event.data.type === 'STATE_UPDATE') {
            this.state = event.data.payload;
            if (event.data.lastCalled) {
              this.state.lastCalledToken = event.data.lastCalled;
            }
            this.notify();
          } else if (event.data && event.data.type === 'TOKEN_CALLED') {
            this.state.lastCalledToken = event.data.payload;
            if (window.pskAudio) {
              window.pskAudio.speakAnnouncement(event.data.payload.tokenId, event.data.payload.counterName);
            }
            this.fetchInitialState();
          }
        };
      }
    } catch (e) {
      console.warn("BroadcastChannel not supported in this browser environment", e);
    }
  }

  // Broadcast to other tabs
  broadcast(type, payload, lastCalled = null) {
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ type, payload, lastCalled });
      } catch (err) {
        console.warn("BroadcastChannel error:", err);
      }
    }
  }

  // Initial fetch from backend
  async fetchInitialState() {
    try {
      const res = await fetch('/api/state');
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          this.state = { ...this.state, ...json.data };
          // Find most recent called token if any
          const called = this.state.tokens.filter(t => t.status === "CALLED" || t.status === "IN_SERVICE");
          if (called.length > 0) {
            called.sort((a, b) => (b.calledAt || b.createdAt) - (a.calledAt || a.createdAt));
            this.state.lastCalledToken = called[0];
          }
          this.notify();
        }
      }
    } catch (err) {
      console.error("Failed to fetch initial state:", err);
    }
  }

  // Subscribe to changes
  subscribe(fn) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter(l => l !== fn);
    };
  }

  notify() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch (e) {
        console.error("Error in state subscriber:", e);
      }
    }
  }

  getState() {
    return this.state;
  }

  // Issue new token via API
  async issueToken(tokenData) {
    try {
      const res = await fetch('/api/tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tokenData)
      });
      const data = await res.json();
      if (data.success) {
        const token = data.token;
        await this.fetchInitialState();

        if (token.status === 'CALLED') {
          this.state.lastCalledToken = token;
          if (window.pskAudio) {
            window.pskAudio.speakAnnouncement(token.id, token.assignedCounterName || "Counter A");
          }
          this.broadcast('TOKEN_CALLED', { tokenId: token.id, counterName: token.assignedCounterName || "Counter A" });
        }

        this.broadcast('STATE_UPDATE', this.state, token);
        return token;
      } else {
        throw new Error(data.message || "Failed to issue token");
      }
    } catch (err) {
      console.error("issueToken error:", err);
      throw err;
    }
  }

  // Counter calls next token
  async callNext(counterId) {
    try {
      const res = await fetch(`/api/counters/${counterId}/call-next`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        const counter = data.counter;
        const token = data.token;
        this.state.lastCalledToken = token;

        // Trigger local and broadcast audio announcement
        if (window.pskAudio) {
          window.pskAudio.speakAnnouncement(token.id, counter.counter_name || counter.name);
        }

        await this.fetchInitialState();
        this.broadcast('TOKEN_CALLED', { tokenId: token.id, counterName: counter.counter_name || counter.name });
        this.broadcast('STATE_UPDATE', this.state, token);
        return { token, counter };
      } else {
        throw new Error(data.message || "No waiting tokens");
      }
    } catch (err) {
      console.error("callNext error:", err);
      throw err;
    }
  }

  // Select a specific token from queue or hold list
  async selectToken(counterId, tokenId) {
    try {
      const res = await fetch(`/api/counters/${counterId}/select-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenId })
      });
      const data = await res.json();
      if (data.success) {
        const counter = data.counter;
        const token = data.token;
        this.state.lastCalledToken = token;

        if (window.pskAudio) {
          window.pskAudio.speakAnnouncement(token.id, counter.counter_name || counter.name);
        }

        await this.fetchInitialState();
        this.broadcast('TOKEN_CALLED', { tokenId: token.id, counterName: counter.counter_name || counter.name });
        this.broadcast('STATE_UPDATE', this.state, token);
        return { token, counter };
      } else {
        throw new Error(data.message || "Failed to select token");
      }
    } catch (err) {
      console.error("selectToken error:", err);
      throw err;
    }
  }

  // Update token progress (start service, forward, hold, grant, etc.)
  async updateToken(tokenId, updates) {
    try {
      const res = await fetch(`/api/tokens/${tokenId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success) {
        if (updates.action === "RECALL") {
          const ctr = this.state.counters.find(c => (c.currentTokenId === tokenId || c.current_token_id === tokenId));
          const cName = ctr ? (ctr.counter_name || ctr.name) : "Counter";
          if (window.pskAudio) {
            window.pskAudio.speakAnnouncement(tokenId, cName);
          }
          this.broadcast('TOKEN_CALLED', { tokenId, counterName: cName });
        }
        await this.fetchInitialState();
        this.broadcast('STATE_UPDATE', this.state);
        return data.token;
      } else {
        throw new Error(data.message || "Failed to update token");
      }
    } catch (err) {
      console.error("updateToken error:", err);
      throw err;
    }
  }

  // Update Counter settings (status, stage re-assignment, officer)
  async updateCounter(counterId, updates) {
    try {
      const res = await fetch(`/api/counters/${counterId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success) {
        await this.fetchInitialState();
        this.broadcast('STATE_UPDATE', this.state);
        return data.counter;
      } else {
        throw new Error(data.message || "Failed to update counter");
      }
    } catch (err) {
      console.error("updateCounter error:", err);
      throw err;
    }
  }

  // Broadcast announcement to display screens
  async broadcastAnnouncement(text, type = "INFO") {
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, type })
      });
      const data = await res.json();
      if (data.success) {
        await this.fetchInitialState();
        this.broadcast('STATE_UPDATE', this.state);
        return data.announcement;
      }
    } catch (err) {
      console.error("broadcastAnnouncement error:", err);
    }
  }

  // Reset entire system to fresh clean state
  async resetSystem() {
    try {
      const res = await fetch('/api/queue/clear', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        await this.fetchInitialState();
        this.broadcast('STATE_UPDATE', this.state);
        return true;
      }
    } catch (err) {
      console.error("resetSystem error:", err);
    }
  }

  // Find token by ARN or ID
  findToken(query) {
    if (!query) return null;
    const q = query.trim().toUpperCase();
    return this.state.tokens.find(t => 
      t.id.toUpperCase() === q || 
      t.arn.toUpperCase() === q || 
      t.arn.replace(/-/g, '').includes(q.replace(/-/g, ''))
    );
  }

  // Get waiting queue for a specific stage ('A', 'B', 'C')
  getStageQueue(stage) {
    const counters = this.state.counters || [];
    const queue = (this.state.tokens || []).filter(t => {
      const matchStage = (t.currentStage === stage || t.current_stage === stage);
      if (!matchStage) return false;
      if (t.status === "WAITING") return true;
      if (t.status === "CALLED") {
        // If it's called, check if any counter currently has it as active current_token_id
        const isCurrentlyOnCounter = counters.some(c => (c.current_token_id === t.id || c.currentTokenId === t.id));
        return !isCurrentlyOnCounter;
      }
      return false;
    });
    // Sort priority
    queue.sort((a, b) => {
      const priorityWeight = { HIGH: 2, NORMAL: 1 };
      const pDiff = (priorityWeight[b.priority] || 1) - (priorityWeight[a.priority] || 1);
      if (pDiff !== 0) return pDiff;
      return (a.createdAt || a.created_at || 0) - (b.createdAt || b.created_at || 0);
    });
    return queue;
  }

  // Get held tokens for a specific stage ('A', 'B', 'C')
  getStageHeldTokens(stage) {
    const held = (this.state.tokens || []).filter(t => 
      (t.currentStage === stage || t.current_stage === stage) && 
      (t.status === "HOLD")
    );
    held.sort((a, b) => (b.holdAt || 0) - (a.holdAt || 0));
    return held;
  }

  // Get all escalated tokens
  getEscalatedTokens() {
    return (this.state.tokens || []).filter(t => t.status === "ESCALATED");
  }
}

// Global state instance
window.pskState = new PSKStateManager();
