// WattWise chat widget: chat + electricity/CO2 calculator + CO2 tracker
// API contract (chatbot/README.md): POST /api/chat { messages:[{role,content}] } -> NDJSON (meta | text | done | error)
(() => {
  const API_URL = window.CHATBOT_API_URL || '/api/chat';
  const KEYS = { history: 'wattwise_popup_history', lang: 'wattwise_lang', tracker: 'wattwise_co2_tracker' };

  // Approximate defaults. Labelled as assumptions in the UI; edit here when official values are confirmed.
  const DEFAULTS = {
    rate: 4.0, // THB per kWh incl. Ft & VAT (approx.)
    ef: 0.5, // kgCO2e per kWh, Thai grid (approx.)
    treeKgPerYear: 9.5 // kgCO2 absorbed per tree per year (approx.)
  };

  const APPLIANCES = [
    { id: 'fridge', th: 'ตู้เย็น', en: 'Refrigerator', w: 120, h: 24 },
    { id: 'ac', th: 'แอร์ 12,000 BTU', en: 'Air conditioner 12,000 BTU', w: 1100, h: 8 },
    { id: 'heater', th: 'เครื่องทำน้ำอุ่น', en: 'Water heater', w: 3500, h: 0.5 },
    { id: 'fan', th: 'พัดลม', en: 'Fan', w: 60, h: 8 },
    { id: 'rice', th: 'หม้อหุงข้าว', en: 'Rice cooker', w: 800, h: 1 },
    { id: 'iron', th: 'เตารีด', en: 'Iron', w: 1200, h: 0.5 },
    { id: 'washer', th: 'เครื่องซักผ้า', en: 'Washing machine', w: 500, h: 1 },
    { id: 'tv', th: 'ทีวี LED', en: 'LED TV', w: 100, h: 4 },
    { id: 'pump', th: 'ปั๊มน้ำ', en: 'Water pump', w: 180, h: 2 },
    { id: 'led', th: 'หลอด LED', en: 'LED bulb', w: 16, h: 6 },
    { id: 'laptop', th: 'โน้ตบุ๊ก', en: 'Laptop', w: 50, h: 6 },
    { id: 'custom', th: 'กำหนดเอง', en: 'Custom', w: 100, h: 1 }
  ];

  const I18N = {
    th: {
      title: 'EGAT AI Assistant', status: 'ออนไลน์', tabChat: 'แชท', tabCalc: 'คำนวณ', tabTrack: 'CO₂ ของฉัน',
      welcome: 'สวัสดีครับ! ผมคือผู้ช่วยด้านพลังงาน ถามเรื่องค่าไฟ เครื่องใช้ไฟฟ้าเบอร์ 5 หรือการลด CO₂ ได้เลยครับ',
      placeholder: 'พิมพ์คำถาม...', send: 'ส่ง', stop: 'หยุด', sources: 'แหล่งอ้างอิง:', stopped: '(หยุดการตอบแล้ว)',
      chips: ['ตู้เย็นกินไฟเท่าไหร่', 'แอร์ประหยัดไฟยังไง', 'เครื่องทำน้ำอุ่นกินไฟเยอะไหม', 'ฉลากเบอร์ 5 ดูยังไง', 'โซลาร์รูฟท็อปคุ้มไหม'],
      calcTitle: 'คำนวณค่าไฟและ CO₂', appliance: 'เครื่องใช้ไฟฟ้า', watts: 'กำลังไฟ (วัตต์)', hours: 'ชั่วโมง/วัน', days: 'วัน/เดือน',
      qty: 'จำนวนเครื่อง', rate: 'ค่าไฟ (บาท/หน่วย)', ef: 'CO₂ (kg/หน่วย)',
      perMonth: 'ต่อเดือน', perYear: 'ต่อปี', units: 'หน่วย', baht: 'บาท', kgco2: 'kg CO₂',
      askAi: 'ถาม AI วิธีลดการใช้ไฟของเครื่องนี้',
      cmpTitle: 'เทียบเครื่องเก่า กับ เครื่องเบอร์ 5', oldKwh: 'เครื่องเก่า (หน่วย/ปี)', newKwh: 'เครื่องใหม่ (หน่วย/ปี)',
      saveYear: 'ประหยัดได้ต่อปี', trees: 'เทียบเท่าต้นไม้', treesUnit: 'ต้น', addTrack: 'บันทึกการลด CO₂ นี้',
      hint: 'ดูหน่วย/ปีได้จากฉลากเบอร์ 5 · ค่าไฟและค่า CO₂ เป็นค่าประมาณ แก้ได้',
      trackTitle: 'การลด CO₂ ที่บันทึกไว้', trackTotal: 'ลด CO₂ รวมต่อปี', trackEmpty: 'ยังไม่มีรายการ ลองใช้แท็บ "คำนวณ" แล้วกดบันทึก',
      trackSaving: 'ประหยัดค่าไฟรวมต่อปี', remove: 'ลบ', reset: 'ล้างทั้งหมด', saved: 'บันทึกแล้ว ✓',
      askPrompt: (n, w, h) => `${n} ${w} วัตต์ ใช้วันละ ${h} ชั่วโมง มีวิธีลดการใช้ไฟและลด CO₂ อย่างไรบ้าง`,
      demo: 'ตอนนี้เชื่อมต่อเซิร์ฟเวอร์ AI ไม่ได้ กรุณาเปิดหน้านี้ผ่าน http://127.0.0.1:5173/egat/index.html และตรวจสอบว่า backend ทำงานอยู่',
      fail: 'ไม่สามารถตอบได้: ', lang: 'EN',
      clearTitle: 'ลบประวัติแชททั้งหมด?', clearDesc: 'ข้อความสนทนาทั้งหมดในเครื่องนี้จะถูกลบและไม่สามารถกู้คืนได้',
      cancel: 'ยกเลิก', confirmClear: 'ยืนยันลบ', clearTooltip: 'ลบประวัติแชท'
    },
    en: {
      title: 'EGAT AI Assistant', status: 'Online', tabChat: 'Chat', tabCalc: 'Calculator', tabTrack: 'My CO₂',
      welcome: 'Hi! I am your energy assistant. Ask about electricity costs, Label No.5 appliances, or reducing CO₂.',
      placeholder: 'Type a question...', send: 'Send', stop: 'Stop', sources: 'Sources:', stopped: '(response stopped)',
      chips: ['How much power does a fridge use?', 'How to save energy with an AC?', 'Do water heaters use a lot?', 'How to read Label No.5?', 'Is rooftop solar worth it?'],
      calcTitle: 'Electricity cost & CO₂ calculator', appliance: 'Appliance', watts: 'Power (W)', hours: 'Hours/day', days: 'Days/month',
      qty: 'Quantity', rate: 'Rate (THB/kWh)', ef: 'CO₂ (kg/kWh)',
      perMonth: 'per month', perYear: 'per year', units: 'kWh', baht: 'THB', kgco2: 'kg CO₂',
      askAi: 'Ask AI how to cut this usage',
      cmpTitle: 'Old appliance vs Label No.5', oldKwh: 'Old (kWh/year)', newKwh: 'New (kWh/year)',
      saveYear: 'Savings per year', trees: 'Equivalent trees', treesUnit: 'trees', addTrack: 'Save this CO₂ reduction',
      hint: 'kWh/year is on the Label No.5 · rate and CO₂ factor are editable estimates',
      trackTitle: 'Saved CO₂ reductions', trackTotal: 'Total CO₂ reduced per year', trackEmpty: 'Nothing yet. Use the Calculator tab and press Save.',
      trackSaving: 'Total bill savings per year', remove: 'Remove', reset: 'Clear all', saved: 'Saved ✓',
      askPrompt: (n, w, h) => `${n} ${w} W used ${h} hours a day. How can I reduce its electricity use and CO₂?`,
      demo: 'Cannot reach the AI server. Open this page via http://127.0.0.1:5173/egat/index.html and make sure the backend is running.',
      fail: 'Cannot answer: ', lang: 'TH',
      clearTitle: 'Clear all chat history?', clearDesc: 'All saved messages on this device will be permanently removed.',
      cancel: 'Cancel', confirmClear: 'Clear', clearTooltip: 'Clear chat history'
    }
  };

  const $ = (id) => document.getElementById(id);
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
  const fmt = (n, d = 0) => (Number.isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d }) : '-');

  let lang = load(KEYS.lang, 'th') === 'en' ? 'en' : 'th';
  let history = load(KEYS.history, []);
  if (!Array.isArray(history)) history = [];
  history = history.slice(-24);
  let tracker = load(KEYS.tracker, []);
  if (!Array.isArray(tracker)) tracker = [];
  let controller = null;
  const t = (k) => I18N[lang][k];

  const els = {
    toggle: $('chatbotToggle'), popup: $('chatbotPopup'), close: $('chatbotClose'), langBtn: $('chatbotLang'),
    clearBtn: $('chatbotClear'), confirmOverlay: $('cbConfirmOverlay'), confirmCancel: $('cbConfirmCancel'), confirmOk: $('cbConfirmOk'),
    form: $('chatbotForm'), input: $('chatbotInput'), send: $('chatbotSend'), messages: $('chatbotMessages'), chips: $('chatbotChips')
  };

  // ---------- helpers ----------
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function renderMarkdown(md) {
    return escapeHtml(md).split('\n').map((line) => {
      const l = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      if (/^\s*#{1,6}\s+/.test(l)) return '<div class="md-h">' + l.replace(/^\s*#{1,6}\s+/, '') + '</div>';
      if (/^\s*[-*•]\s+/.test(l)) return '<div class="md-li">• ' + l.replace(/^\s*[-*•]\s+/, '') + '</div>';
      if (/^\s*---+\s*$/.test(l)) return '<hr class="md-hr">';
      return l ? '<div>' + l + '</div>' : '<div class="md-gap"></div>';
    }).join('');
  }
  const scrollDown = () => { els.messages.scrollTop = els.messages.scrollHeight; };

  function addBubble(text, who, md = false) {
    const b = document.createElement('div');
    b.className = 'chat-msg ' + who;
    if (md) b.innerHTML = renderMarkdown(text); else b.textContent = text;
    els.messages.appendChild(b);
    scrollDown();
    return b;
  }
  function typingBubble() {
    const b = document.createElement('div');
    b.className = 'chat-msg bot typing';
    b.innerHTML = '<span></span><span></span><span></span>';
    els.messages.appendChild(b);
    scrollDown();
    return b;
  }
  function addSources(container, sources) {
    if (!Array.isArray(sources) || !sources.length) return;
    const wrap = document.createElement('div');
    wrap.className = 'chat-sources';
    const label = document.createElement('div');
    label.className = 'chat-sources-label';
    label.textContent = t('sources');
    wrap.appendChild(label);
    const seen = new Set();
    sources.forEach((s) => {
      const title = s.title || s.source || s.url || 'Source';
      const key = title + '|' + (s.url || '');
      if (seen.has(key)) return;
      seen.add(key);
      let node;
      if (s.url && /^https?:\/\//i.test(s.url)) {
        node = document.createElement('a');
        node.href = s.url; node.target = '_blank'; node.rel = 'noopener noreferrer';
      } else node = document.createElement('span');
      node.textContent = title;
      wrap.appendChild(node);
    });
    container.appendChild(wrap);
    scrollDown();
  }

  function renderMessages() {
    els.messages.innerHTML = '';
    addBubble(t('welcome'), 'bot');
    history.forEach((m) => addBubble(m.content, m.role === 'user' ? 'user' : 'bot', m.role !== 'user'));
  }
  function renderChips() {
    els.chips.innerHTML = '';
    t('chips').forEach((q) => {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'chip'; c.textContent = q;
      c.addEventListener('click', () => ask(q));
      els.chips.appendChild(c);
    });
  }
  function setBusy(busy) {
    els.send.textContent = busy ? t('stop') : t('send');
    els.send.classList.toggle('stop', busy);
    els.input.disabled = busy;
    els.chips.querySelectorAll('button').forEach((b) => { b.disabled = busy; });
  }

  // ---------- chat ----------
  async function ask(text) {
    const message = text.trim();
    if (!message || controller) return;
    switchTab('chat');
    addBubble(message, 'user');
    history.push({ role: 'user', content: message });
    history = history.slice(-24);
    store(KEYS.history, history);
    els.input.value = '';

    let bubble = typingBubble();
    let reply = '';
    let sources = [];
    controller = new AbortController();
    setBusy(true);

    const startText = () => {
      if (bubble.classList.contains('typing')) { bubble.classList.remove('typing'); bubble.innerHTML = ''; }
    };

    try {
      const res = await fetch(API_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }), signal: controller.signal
      });
      if (!res.ok || !res.body) {
        let msg = '';
        try { msg = (await res.json()).error || ''; } catch { /* ignore */ }
        throw Object.assign(new Error(msg || 'HTTP ' + res.status), { server: !!msg, status: res.status });
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          let ev;
          try { ev = JSON.parse(line); } catch { continue; }
          if (ev.type === 'meta' && Array.isArray(ev.sources)) sources = ev.sources;
          else if (ev.type === 'text' && typeof ev.text === 'string') {
            startText();
            reply += ev.text;
            bubble.innerHTML = renderMarkdown(reply);
            scrollDown();
          } else if (ev.type === 'error') throw Object.assign(new Error(ev.error || 'API error'), { server: true });
        }
      }
      startText();
      if (!reply) bubble.textContent = t('fail') + 'no response';
    } catch (err) {
      startText();
      if (err.name === 'AbortError') {
        reply = reply ? reply + '\n\n' + t('stopped') : t('stopped');
        bubble.innerHTML = renderMarkdown(reply);
      } else if (err.server) {
        bubble.textContent = t('fail') + err.message;
        if (err.status === 403 && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) {
          const a = document.createElement('a');
          a.href = '/signin-with-chatgpt?return_to=' + encodeURIComponent(location.pathname + location.search);
          a.className = 'cb-btn-secondary';
          a.style.cssText = 'display:inline-block;margin-top:8px;text-decoration:none;';
          a.textContent = lang === 'en' ? 'Sign in (Local Dev)' : 'เข้าสู่ระบบ (Local Dev)';
          bubble.appendChild(document.createElement('br'));
          bubble.appendChild(a);
        }
        reply = '';
      } else {
        bubble.textContent = t('demo');
        reply = '';
      }
    } finally {
      if (reply) {
        history.push({ role: 'assistant', content: reply });
        history = history.slice(-24);
        store(KEYS.history, history);
        addSources(bubble, sources);
      } else {
        // keep the conversation valid: drop the unanswered user turn from context
        if (history.length && history[history.length - 1].role === 'user') { history.pop(); store(KEYS.history, history); }
      }
      controller = null;
      setBusy(false);
      els.input.focus();
    }
  }

  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (controller) { controller.abort(); return; }
    ask(els.input.value);
  });

  // ---------- tabs / open / lang ----------
  function switchTab(name) {
    document.querySelectorAll('.cb-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.cb-panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === name));
    if (name === 'track') renderTracker();
  }
  document.querySelectorAll('.cb-tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  function setOpen(open) {
    els.popup.classList.toggle('open', open);
    els.popup.setAttribute('aria-hidden', String(!open));
    els.toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('cb-mobile-lock', open && window.matchMedia('(max-width: 600px)').matches);
    if (open) els.input.focus();
  }
  els.toggle.addEventListener('click', () => setOpen(!els.popup.classList.contains('open')));
  els.close.addEventListener('click', () => setOpen(false));

  function applyLang() {
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    els.input.placeholder = t('placeholder');
    els.langBtn.textContent = t('lang');
    if (els.clearBtn) els.clearBtn.title = t('clearTooltip');
    fillAppliances();
    renderChips();
    renderMessages();
    setBusy(!!controller);
    calc();
    renderTracker();
  }
  els.langBtn.addEventListener('click', () => {
    if (controller) return;
    lang = lang === 'th' ? 'en' : 'th';
    store(KEYS.lang, lang);
    applyLang();
  });

  // ---------- calculator ----------
  const f = {
    app: $('calcAppliance'), w: $('calcWatts'), h: $('calcHours'), d: $('calcDays'), q: $('calcQty'),
    rate: $('calcRate'), ef: $('calcEf'), oldK: $('cmpOld'), newK: $('cmpNew')
  };
  f.rate.value = DEFAULTS.rate;
  f.ef.value = DEFAULTS.ef;

  function fillAppliances() {
    const cur = f.app.value || 'fridge';
    f.app.innerHTML = APPLIANCES.map((a) => `<option value="${a.id}">${escapeHtml(a[lang])}</option>`).join('');
    f.app.value = cur;
  }
  f.app.addEventListener('change', () => {
    const a = APPLIANCES.find((x) => x.id === f.app.value);
    if (a && a.id !== 'custom') { f.w.value = a.w; f.h.value = a.h; }
    calc();
  });
  const num = (el) => Math.max(0, parseFloat(el.value) || 0);

  function calc() {
    const kwhM = (num(f.w) * num(f.q) * num(f.h) * num(f.d)) / 1000;
    const rate = num(f.rate), ef = num(f.ef);
    $('outKwhM').textContent = fmt(kwhM, 1);
    $('outBahtM').textContent = fmt(kwhM * rate, 0);
    $('outCo2M').textContent = fmt(kwhM * ef, 1);
    $('outKwhY').textContent = fmt(kwhM * 12, 0);
    $('outBahtY').textContent = fmt(kwhM * 12 * rate, 0);
    $('outCo2Y').textContent = fmt(kwhM * 12 * ef, 0);

    const saved = Math.max(0, num(f.oldK) - num(f.newK));
    $('cmpKwh').textContent = fmt(saved, 0);
    $('cmpBaht').textContent = fmt(saved * rate, 0);
    $('cmpCo2').textContent = fmt(saved * ef, 0);
    $('cmpTrees').textContent = fmt((saved * ef) / DEFAULTS.treeKgPerYear, 1);
  }
  Object.values(f).forEach((el) => el.addEventListener('input', calc));

  $('calcAsk').addEventListener('click', () => {
    const a = APPLIANCES.find((x) => x.id === f.app.value);
    ask(t('askPrompt')(a ? a[lang] : '', num(f.w), num(f.h)));
  });

  $('cmpSave').addEventListener('click', () => {
    const saved = Math.max(0, num(f.oldK) - num(f.newK));
    if (!saved) return;
    const a = APPLIANCES.find((x) => x.id === f.app.value);
    tracker.push({
      id: Date.now(), name: a ? a[lang] : '-', kwh: saved,
      co2: saved * num(f.ef), baht: saved * num(f.rate), date: new Date().toISOString().slice(0, 10)
    });
    store(KEYS.tracker, tracker);
    const btn = $('cmpSave');
    btn.textContent = t('saved');
    setTimeout(() => { btn.textContent = t('addTrack'); }, 1500);
    updateBadge();
  });

  // ---------- tracker ----------
  function updateBadge() {
    const total = tracker.reduce((s, x) => s + x.co2, 0);
    const badge = $('trackBadge');
    badge.textContent = total ? fmt(total, 0) + ' kg' : '';
    badge.hidden = !total;
  }
  function renderTracker() {
    const list = $('trackList');
    const co2 = tracker.reduce((s, x) => s + x.co2, 0);
    const baht = tracker.reduce((s, x) => s + x.baht, 0);
    $('trackCo2').textContent = fmt(co2, 0);
    $('trackTrees').textContent = fmt(co2 / DEFAULTS.treeKgPerYear, 1);
    $('trackBaht').textContent = fmt(baht, 0);
    list.innerHTML = '';
    if (!tracker.length) {
      const p = document.createElement('p');
      p.className = 'track-empty'; p.textContent = t('trackEmpty');
      list.appendChild(p);
    }
    tracker.forEach((x) => {
      const row = document.createElement('div');
      row.className = 'track-row';
      const info = document.createElement('div');
      info.innerHTML = `<strong>${escapeHtml(x.name)}</strong><span>${escapeHtml(x.date)} · ${fmt(x.kwh, 0)} ${t('units')} · ${fmt(x.baht, 0)} ${t('baht')}</span>`;
      const val = document.createElement('div');
      val.className = 'track-val';
      val.textContent = '-' + fmt(x.co2, 0) + ' kg';
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'track-del'; del.title = t('remove'); del.textContent = '×';
      del.addEventListener('click', () => { tracker = tracker.filter((y) => y.id !== x.id); store(KEYS.tracker, tracker); renderTracker(); updateBadge(); });
      row.append(info, val, del);
      list.appendChild(row);
    });
    $('trackReset').hidden = !tracker.length;
    updateBadge();
  }
  $('trackReset').addEventListener('click', () => { tracker = []; store(KEYS.tracker, tracker); renderTracker(); });

  // ---------- clear chat with confirmation ----------
  function setConfirmOpen(open) {
    if (!els.confirmOverlay) return;
    els.confirmOverlay.classList.toggle('open', open);
    els.confirmOverlay.setAttribute('aria-hidden', String(!open));
  }
  if (els.clearBtn) {
    els.clearBtn.addEventListener('click', () => {
      if (controller) return;
      setConfirmOpen(true);
    });
  }
  if (els.confirmCancel) els.confirmCancel.addEventListener('click', () => setConfirmOpen(false));
  if (els.confirmOverlay) {
    els.confirmOverlay.addEventListener('click', (e) => {
      if (e.target === els.confirmOverlay) setConfirmOpen(false);
    });
  }
  if (els.confirmOk) {
    els.confirmOk.addEventListener('click', () => {
      history = [];
      try { localStorage.removeItem(KEYS.history); } catch { /* ignore */ }
      renderMessages();
      setConfirmOpen(false);
    });
  }

  // ---------- gentle mouse parallax for ENGY mascot background ----------
  const chatPanel = document.querySelector('.cb-panel[data-panel="chat"]');
  if (chatPanel) {
    els.popup.addEventListener('mousemove', (e) => {
      const r = els.popup.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      chatPanel.style.setProperty('--mx', (nx * 16).toFixed(1) + 'px');
      chatPanel.style.setProperty('--my', (ny * 12).toFixed(1) + 'px');
    });
    els.popup.addEventListener('mouseleave', () => {
      chatPanel.style.setProperty('--mx', '0px');
      chatPanel.style.setProperty('--my', '0px');
    });
  }

  // ---------- init ----------
  applyLang();
  f.app.dispatchEvent(new Event('change'));
})();
