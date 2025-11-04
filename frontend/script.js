(function () {
  const backendBaseUrl = (typeof window.__BACKEND_URL__ === 'string' && window.__BACKEND_URL__) || 'http://localhost:4000';
  const apiBase = backendBaseUrl.replace(/\/$/, '') + '/api';

  const form = document.getElementById('feedback-form');
  const feed = document.getElementById('feed');
  const statusEl = document.getElementById('status');
  const usernameInput = document.getElementById('username');
  const messageInput = document.getElementById('message');
  const usernameCount = document.getElementById('username-count');
  const messageCount = document.getElementById('message-count');
  const searchInput = document.getElementById('search');
  
  const toastEl = document.getElementById('toast');

  function formatTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString();
    } catch (e) {
      return '';
    }
  }

  function formatRelative(iso) {
    const d = new Date(iso);
    const diff = Date.now() - d.getTime();
    const s = Math.floor(diff / 1000);
    if (s < 10) return 'just now';
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const days = Math.floor(h / 24);
    return `${days}d ago`;
  }

  function createItem(feedback) {
    const div = document.createElement('div');
    div.className = 'item';
    if (feedback._id) {
      div.id = 'fb-' + feedback._id;
      div.dataset.id = feedback._id;
    }
    const header = document.createElement('div');
    header.className = 'header';
    const name = document.createElement('span');
    name.className = 'username';
    name.textContent = feedback.username;
    const time = document.createElement('span');
    time.className = 'time';
    time.dataset.createdAt = feedback.createdAt;
    time.textContent = '• ' + formatRelative(feedback.createdAt);
    header.appendChild(name);
    header.appendChild(time);
    const msg = document.createElement('div');
    msg.className = 'message';
    msg.textContent = feedback.message;
    // for client-side search
    div.dataset.username = feedback.username.toLowerCase();
    div.dataset.message = feedback.message.toLowerCase();
    div.appendChild(header);
    div.appendChild(msg);
    return div;
  }

  function prependOrAppend(item, toTop) {
    if (toTop) {
      feed.prepend(item);
    } else {
      feed.appendChild(item);
    }
  }

  function showStatus(message, isError = false) {
    statusEl.textContent = message;
    statusEl.hidden = !message;
    statusEl.classList.toggle('error', !!isError);
    if (message && !isError) {
      setTimeout(() => {
        statusEl.hidden = true;
      }, 1500);
    }
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toastEl.hidden = true;
    }, 1800);
  }

  let pagination = { page: 1, limit: 20, hasMore: true };

  async function loadInitial() {
    try {
      // show skeletons
      feed.innerHTML = '';
      for (let i = 0; i < 3; i++) {
        const s = document.createElement('div');
        s.className = 'skeleton';
        feed.appendChild(s);
      }
      pagination = { page: 1, limit: 20, hasMore: true };
      const res = await fetch(apiBase + `/feedbacks?page=${pagination.page}&limit=${pagination.limit}`);
      const data = await res.json();
      feed.innerHTML = '';
      (data.items || data || []).forEach((f) => prependOrAppend(createItem(f), false));
      if (data && typeof data.hasMore !== 'undefined') pagination.hasMore = !!data.hasMore;
      // set latestCreatedAt for polling
      const first = (data.items || data || [])[0];
      if (first && first.createdAt) latestCreatedAt = first.createdAt;
      if (feed.lastElementChild) {
        feed.lastElementChild.scrollIntoView({ behavior: 'smooth' });
      }
    } catch (e) {
      showStatus('Failed to load feedbacks', true);
    }
  }

  async function loadMore() {
    if (!pagination.hasMore) return;
    const nextPage = pagination.page + 1;
    try {
      const btn = document.getElementById('load-more');
      if (btn) { btn.disabled = true; btn.textContent = 'Loading…'; }
      const res = await fetch(apiBase + `/feedbacks?page=${nextPage}&limit=${pagination.limit}`);
      const data = await res.json();
      (data.items || []).forEach((f) => prependOrAppend(createItem(f), false));
      pagination.page = nextPage;
      pagination.hasMore = !!data.hasMore;
    } catch (e) {
      showStatus('Failed to load more', true);
    } finally {
      const btn = document.getElementById('load-more');
      if (btn) { btn.disabled = false; btn.textContent = 'Load more'; }
    }
  }

  // Fetch-based polling for new/deleted
  let latestCreatedAt = null;
  async function pollLatest() {
    try {
      if (!latestCreatedAt) return;
      const res = await fetch(apiBase + '/feedbacks/latest?since=' + encodeURIComponent(latestCreatedAt));
      if (!res.ok) return;
      const data = await res.json();
      const items = data.items || [];
      if (items.length) {
        items.forEach((f) => {
          const el = createItem(f);
          prependOrAppend(el, true);
        });
        // update latest timestamp to most recent
        latestCreatedAt = items[items.length - 1].createdAt;
        showToast('New feedback received');
      }
    } catch (e) { /* silent */ }
  }
  setInterval(pollLatest, 4000);

  // Persist username
  const savedName = localStorage.getItem('username');
  if (savedName) usernameInput.value = savedName;
  usernameInput.addEventListener('input', () => {
    localStorage.setItem('username', usernameInput.value.trim());
    updateCounts();
  });

  // Counters
  function updateCounts() {
    if (usernameCount) {
      const max = Number(usernameInput.getAttribute('maxlength')) || 50;
      usernameCount.textContent = `${usernameInput.value.length}/${max}`;
    }
    if (messageCount) {
      const max = Number(messageInput.getAttribute('maxlength')) || 500;
      messageCount.textContent = `${messageInput.value.length}/${max}`;
    }
  }
  messageInput.addEventListener('input', updateCounts);
  updateCounts();

  // Search filter
  function applyFilter() {
    const q = (searchInput.value || '').toLowerCase();
    const nodes = feed.querySelectorAll('.item');
    nodes.forEach((n) => {
      const hit = n.dataset.username?.includes(q) || n.dataset.message?.includes(q);
      n.style.display = q ? (hit ? '' : 'none') : '';
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', applyFilter);
  }
  document.getElementById('load-more')?.addEventListener('click', loadMore);

  // (Theme toggle and settings removed)

  // Relative time refresher
  setInterval(() => {
    document.querySelectorAll('.item .time').forEach((el) => {
      const iso = el.dataset.createdAt;
      if (iso) el.textContent = '• ' + formatRelative(iso);
    });
  }, 30000);

  // Tabs navigation
  const tabs = document.querySelectorAll('.tab');
  const panels = document.querySelectorAll('.tab-panel');
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((b) => b.classList.remove('active'));
    t.classList.add('active');
    panels.forEach((p) => {
      const key = t.dataset.tab;
      const isActive = p.id === `tab-${key}`;
      p.hidden = !isActive;
      p.classList.toggle('active', isActive);
    });
    if (t.dataset.tab === 'stats') buildStats();
  }));

  async function buildStats() {
    const el = document.getElementById('stats-content');
    if (!el) return;
    el.textContent = 'Loading…';
    try {
      const limit = 100;
      const res = await fetch(apiBase + `/feedbacks?page=1&limit=${limit}`);
      const data = await res.json();
      const items = data.items || [];
      const total = data.total || items.length;
      const perUser = {};
      let words = 0;
      items.forEach((f) => {
        perUser[f.username] = (perUser[f.username] || 0) + 1;
        words += (f.message.match(/\S+/g) || []).length;
      });
      const topUsers = Object.entries(perUser).sort((a,b)=>b[1]-a[1]).slice(0,5);
      el.innerHTML = `
        <div><strong>Total feedbacks:</strong> ${total}</div>
        <div><strong>Unique users:</strong> ${Object.keys(perUser).length}</div>
        <div><strong>Words (first ${items.length} msgs):</strong> ${words}</div>
        <div style="margin-top:8px;"><strong>Top users:</strong></div>
        <ol>${topUsers.map(([u,c])=>`<li>${u} — ${c}</li>`).join('')}</ol>
      `;
    } catch (e) {
      el.textContent = 'Failed to load stats';
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = (usernameInput.value || '').trim();
    const message = (messageInput.value || '').trim();
    if (!username || !message) {
      showStatus('Please provide username and feedback', true);
      return;
    }
    // submit cooldown
    if (form._cooldown) return;
    form._cooldown = true;
    const submitBtn = form.querySelector('button[type="submit"]');
    const oldLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Posting...';
    try {
      const res = await fetch(apiBase + '/feedbacks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, message })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed' }));
        throw new Error(err.error || 'Failed to post');
      }
      // Clear message only; keep username for convenience
      messageInput.value = '';
      updateCounts();
      showStatus('Feedback posted ✅');
      showToast('Posted');
    } catch (err) {
      showStatus(err.message || 'Error posting feedback', true);
    }
    setTimeout(() => { form._cooldown = false; }, 1200);
    submitBtn.disabled = false;
    submitBtn.textContent = oldLabel;
  });

  loadInitial();
})();


