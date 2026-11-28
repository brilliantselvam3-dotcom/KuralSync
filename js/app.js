// KuralSync - Main Application Orchestrator
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Core Engines & Auth
  const auth = new KuralAuth();
  const store = new KuralStore(auth.getCurrentUser() ? auth.getCurrentUser().id : 'demo_user_1');
  const nlp = new KuralAIEngine();
  
  let currentLang = store.state.settings.language || 'ta';
  let t = TRANSLATIONS[currentLang] || TRANSLATIONS.ta;
  let activePendingVoiceTransaction = null;
  let activeSalesFilter = 'all';
  let activeReminderTone = 'polite';
  let activeScannedBillDraft = null;

  // 2. Initialize Speech Engine
  const speech = new KuralSpeechEngine({
    onStateChange: (state) => {
      updateVoiceModalState(state);
    },
    onTranscript: (text, isFinal) => {
      const box = document.getElementById('voiceTranscriptBox');
      if (box) {
        box.textContent = `"${text}"`;
      }
    },
    onFinalResult: (finalText) => {
      handleFinalVoiceResult(finalText);
    },
    onError: (err) => {
      handleSpeechError(err);
    }
  });

  const waveformCanvas = document.getElementById('voiceWaveformCanvas');
  if (waveformCanvas) {
    speech.setVisualizerCanvas(waveformCanvas);
  }

  // 3. Initialize Advanced Features Engine
  const advanced = new KuralAdvancedFeatures(store, speech);

  // 3. UI Language Translation Engine
  function applyLanguage(langCode) {
    if (!TRANSLATIONS[langCode]) langCode = 'ta';
    currentLang = langCode;
    t = TRANSLATIONS[langCode] || TRANSLATIONS.ta;

    document.documentElement.lang = langCode;
    store.updateSettings({ language: langCode });

    // Update Header Pill
    const langLabel = document.getElementById('activeLangLabel');
    const langBadge = document.getElementById('activeLangBadge');
    if (langLabel) langLabel.textContent = t.nativeName;
    if (langBadge) langBadge.textContent = langCode.toUpperCase();

    // Update Sidebar Brand Tagline & Logo
    const sidebarTagline = document.getElementById('sidebarTagline');
    const sidebarAppTitle = document.getElementById('sidebarAppTitle');
    if (sidebarTagline) sidebarTagline.textContent = t.tagline;
    if (sidebarAppTitle) {
      sidebarAppTitle.innerHTML = 'Kural<span class="sync-gradient">Sync</span>';
    }

    // Update Hero Voice Card Content
    const heroHeading = document.getElementById('heroVoiceHeading');
    const heroSubheading = document.getElementById('heroVoiceSubheading');
    if (heroHeading) {
      const headings = {
        ta: 'உங்கள் குரலில் வணிகத்தை நிர்வகியுங்கள்',
        hi: 'अपनी आवाज़ से व्यापार संभालें',
        te: 'మీ స్వరం ద్వారా వ్యాపారాన్ని నిర్వహించండి',
        ml: 'നിങ്ങളുടെ ശബ്ദത്തിലൂടെ ബിസിനസ്സ് നയിക്കൂ',
        kn: 'ನಿಮ್ಮ ಧ್ವನಿಯಲ್ಲೇ ವ್ಯಾಪಾರ ನಿರ್ವಹಿಸಿ',
        bn: 'আপনার কণ্ঠ দিয়েই ব্যবসা পরিচালনা করুন',
        mr: 'तुमच्या आवाजात व्यवसाय सांभाळा',
        gu: 'તમારા અવાજમાં વેપાર સંભાળો',
        pa: 'ਆਪਣੀ ਅਵਾਜ਼ ਵਿੱਚ ਕਾਰੋਬਾਰ ਸੰਭਾਲੋ',
        or: 'ଆପଣଙ୍କ ସ୍ୱରରେ ବ୍ୟବସାୟ ପରିଚାଳନା କରନ୍ତୁ',
        as: 'আপোনাৰ মাতেৰে ব্যৱসায় পৰিচালনা কৰক',
        ur: 'اپنی آواز میں کاروبار سنبھالیں',
        en: 'Manage Your Business With Your Natural Voice'
      };
      heroHeading.textContent = headings[langCode] || headings.en;
    }

    if (heroSubheading) {
      const subs = {
        ta: 'கடினமான படிவங்கள் தேவையில்லை. நீங்கள் பேசினாலே போதும், AI உடனடியாக விற்பனை, செலவு மற்றும் வாடிக்கையாளர் கடன்களைப் பதிவு செய்யும்.',
        hi: 'कठिन डिजिटल फॉर्म भरने की जरूरत नहीं। बस बोलिए, और AI बिक्री, खर्चे और उधारी तुरंत दर्ज करेगा।',
        te: 'కష్టమైన ఫారమ్‌లు నింపాల్సిన అవసరం లేదు. మీరు మాట్లాడితే చాలు, AI వెంటనే అమ్మకాలు, ఖర్చులు మరియు అప్పులను రికార్డ్ చేస్తుంది.',
        en: 'No complicated typing or digital forms. Simply speak in your regional language, and AI accurately records your sales, expenses, and customer credit.'
      };
      heroSubheading.textContent = subs[langCode] || subs.en;
    }

    // Populate Sample Voice Chips
    const chipsContainer = document.getElementById('heroVoiceSampleChips');
    if (chipsContainer && t.voice && t.voice.samples) {
      chipsContainer.innerHTML = '';
      t.voice.samples.forEach(sample => {
        const chip = document.createElement('button');
        chip.className = 'sample-chip';
        chip.innerHTML = `
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          <span>"${sample}"</span>
        `;
        chip.addEventListener('click', () => {
          openVoiceModalAndSimulate(sample);
        });
        chipsContainer.appendChild(chip);
      });
    }

    // Translate all elements with data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const val = getNestedTranslation(t, key) || getNestedTranslation(TRANSLATIONS.en, key);
      if (val && typeof val === 'string') {
        if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit')) {
          el.value = val;
        } else {
          el.textContent = val;
        }
      }
    });

    // Translate all placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      const val = getNestedTranslation(t, key) || getNestedTranslation(TRANSLATIONS.en, key);
      if (val && typeof val === 'string') {
        el.placeholder = val;
      }
    });

    // Translate all input values with data-i18n-val
    document.querySelectorAll('[data-i18n-val]').forEach(el => {
      const key = el.getAttribute('data-i18n-val');
      const val = getNestedTranslation(t, key) || getNestedTranslation(TRANSLATIONS.en, key);
      if (val && typeof val === 'string') {
        el.value = val;
      }
    });

    // Translate all elements with data-i18n-title
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      const val = getNestedTranslation(t, key) || getNestedTranslation(TRANSLATIONS.en, key);
      if (val && typeof val === 'string') {
        el.title = val;
        el.setAttribute('aria-label', val);
      }
    });

    // Re-render Views & Charts
    renderAll();
  }

  function getNestedTranslation(obj, path) {
    return path.split('.').reduce((prev, curr) => (prev ? prev[curr] : null), obj);
  }

  // 4. Navigation View Switching
  function switchView(viewName) {
    document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
    const targetSection = document.getElementById(`view-${viewName}`);
    if (targetSection) targetSection.classList.add('active');

    // Update desktop sidebar active class
    document.querySelectorAll('.app-sidebar .nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });

    // Update mobile bottom nav active class
    document.querySelectorAll('.mobile-bottom-nav .bottom-nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });

    // Update Page Header Title
    const pageTitle = document.getElementById('pageTitle');
    const t = TRANSLATIONS[currentLang];
    if (pageTitle && t.nav[viewName]) {
      pageTitle.textContent = t.nav[viewName];
    }

    // Re-render views when switching
    if (viewName === 'dashboard' || viewName === 'reports' || viewName === 'expenses') {
      setTimeout(() => renderCharts(), 100);
    }
    if (viewName === 'scanner') renderScannedBills();
    if (viewName === 'closing') renderDailyClosing();
    if (viewName === 'coach') renderCoach();
    if (viewName === 'alerts') renderAlerts();

    // Close mobile drawer if opened
    closeSidebarDrawer();
  }

  // Mobile drawer controls
  const appSidebar = document.getElementById('appSidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');

  function openSidebarDrawer() {
    appSidebar?.classList.add('open');
    sidebarBackdrop?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeSidebarDrawer() {
    appSidebar?.classList.remove('open');
    sidebarBackdrop?.classList.remove('active');
    document.body.style.overflow = '';
  }

  // Attach navigation listeners
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.getAttribute('data-view');
      if (view) switchView(view);
    });
  });

  // Mobile menu toggle button
  document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
    if (appSidebar?.classList.contains('open')) {
      closeSidebarDrawer();
    } else {
      openSidebarDrawer();
    }
  });

  document.getElementById('sidebarCloseBtn')?.addEventListener('click', closeSidebarDrawer);
  sidebarBackdrop?.addEventListener('click', closeSidebarDrawer);

  // 5. Render Core UI Elements
  function renderAll() {
    try { renderShopInfo(); } catch (e) { console.warn('renderShopInfo error:', e); }
    try { renderDashboardMetrics(); } catch (e) { console.warn('renderDashboardMetrics error:', e); }
    try { renderDashboardAlertsBanner(); } catch (e) { console.warn('renderDashboardAlertsBanner error:', e); }
    try { renderCharts(); } catch (e) { console.warn('renderCharts error:', e); }
    try { renderSalesTable(); } catch (e) { console.warn('renderSalesTable error:', e); }
    try { renderExpensesTable(); } catch (e) { console.warn('renderExpensesTable error:', e); }
    try { renderCustomersGrid(); } catch (e) { console.warn('renderCustomersGrid error:', e); }
    try { renderVoiceHistoryTable(); } catch (e) { console.warn('renderVoiceHistoryTable error:', e); }
    try { renderScannedBills(); } catch (e) { console.warn('renderScannedBills error:', e); }
    try { renderDailyClosing(); } catch (e) { console.warn('renderDailyClosing error:', e); }
    try { renderCoach(); } catch (e) { console.warn('renderCoach error:', e); }
    try { renderAlerts(); } catch (e) { console.warn('renderAlerts error:', e); }
  }

  function renderShopInfo() {
    const s = store.state.settings;
    const nameEl = document.getElementById('sidebarShopName');
    const ownerEl = document.getElementById('sidebarOwnerName');
    const avatarEl = document.getElementById('sidebarShopAvatar');

    if (nameEl) nameEl.textContent = s.shopName;
    if (ownerEl) ownerEl.textContent = s.ownerName;
    if (avatarEl) {
      avatarEl.textContent = s.shopName.substring(0, 2).toUpperCase();
    }

    // Sync settings form fields
    const setShop = document.getElementById('settingShopName');
    const setOwner = document.getElementById('settingOwnerName');
    const setPhone = document.getElementById('settingPhone');
    const setType = document.getElementById('settingBusinessType');
    const setSpeed = document.getElementById('settingVoiceSpeed');
    const setFeedback = document.getElementById('settingVoiceFeedback');

    if (setShop) setShop.value = s.shopName;
    if (setOwner) setOwner.value = s.ownerName;
    if (setPhone) setPhone.value = s.phone || '';
    if (setType) setType.value = s.businessType || 'kirana';
    if (setSpeed) setSpeed.value = s.voiceSpeed || 1.0;
    if (setFeedback) setFeedback.checked = s.voiceFeedback !== false;
  }

  function renderDashboardMetrics() {
    const m = store.getMetrics();
    const t = TRANSLATIONS[currentLang];

    const salesEl = document.getElementById('dashTodaySales');
    const expEl = document.getElementById('dashTodayExpenses');
    const profitEl = document.getElementById('dashEstimatedProfit');
    const udhaarEl = document.getElementById('dashPendingUdhaar');

    if (salesEl) salesEl.textContent = `₹${m.todaySales.toLocaleString('en-IN')}`;
    if (expEl) expEl.textContent = `₹${m.todayExpenses.toLocaleString('en-IN')}`;
    if (profitEl) {
      profitEl.textContent = `₹${m.estimatedProfit.toLocaleString('en-IN')}`;
      profitEl.style.color = m.estimatedProfit >= 0 ? 'var(--teal-600)' : 'var(--coral-500)';
    }
    if (udhaarEl) udhaarEl.textContent = `₹${m.pendingUdhaar.toLocaleString('en-IN')}`;

    const salesCountEl = document.getElementById('dashSalesCount');
    const expCountEl = document.getElementById('dashExpensesCount');
    const totalUdhaarHeader = document.getElementById('totalUdhaarHeaderSum');

    const custCountEl = document.getElementById('dashUdhaarCustomers');
    if (salesCountEl) {
      salesCountEl.textContent = (t.ui && t.ui.salesToday ? t.ui.salesToday.replace('{count}', m.todaySalesCount) : `${m.todaySalesCount} sales today`);
    }
    if (expCountEl) {
      expCountEl.textContent = (t.ui && t.ui.expensesToday ? t.ui.expensesToday.replace('{count}', m.todayExpensesCount) : `${m.todayExpensesCount} expenses today`);
    }
    if (custCountEl) {
      custCountEl.textContent = (t.ui && t.ui.customerCount ? t.ui.customerCount.replace('{count}', store.state.customers.length) : `${store.state.customers.length} customers`);
    }
    if (totalUdhaarHeader) totalUdhaarHeader.textContent = `₹${m.pendingUdhaar.toLocaleString('en-IN')}`;

    // Render Recent Table
    const recentBody = document.getElementById('dashRecentTableBody');
    if (recentBody) {
      recentBody.innerHTML = '';
      const recentSales = store.state.sales.slice(0, 5);
      if (recentSales.length === 0) {
        recentBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">${t.sales.noRecords}</td></tr>`;
      } else {
        recentSales.forEach(s => {
          const tr = document.createElement('tr');
          const d = new Date(s.timestamp);
          const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });

          tr.innerHTML = `
            <td><div style="font-weight:600;">${timeStr}</div><div style="font-size:0.75rem; color:var(--text-muted);">${dateStr}</div></td>
            <td><strong>${escapeHtml(s.item)}</strong>${s.customer ? `<div style="font-size:0.75rem; color:var(--text-secondary);">${escapeHtml(s.customer)}</div>` : ''}</td>
            <td><span class="badge ${s.paymentMode}">${s.paymentMode.toUpperCase()}</span></td>
            <td style="font-weight:800; color:var(--teal-600);">₹${s.amount.toLocaleString('en-IN')}</td>
            <td>
              <button class="action-btn secondary" style="padding:4px 8px; font-size:0.75rem;" onclick="window.kuralApp.deleteSale('${s.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </td>
          `;
          recentBody.appendChild(tr);
        });
      }
    }

    // Reports P&L summary sync
    const repSales = document.getElementById('repTotalSales');
    const repExp = document.getElementById('repTotalExpenses');
    const repProfit = document.getElementById('repNetProfit');
    const repUdhaar = document.getElementById('repPendingUdhaar');
    const allSalesSum = store.state.sales.reduce((a, b) => a + b.amount, 0);
    const allExpSum = store.state.expenses.reduce((a, b) => a + b.amount, 0);

    if (repSales) repSales.textContent = `₹${allSalesSum.toLocaleString('en-IN')}`;
    if (repExp) repExp.textContent = `- ₹${allExpSum.toLocaleString('en-IN')}`;
    if (repProfit) {
      const net = allSalesSum - allExpSum;
      repProfit.textContent = `₹${net.toLocaleString('en-IN')}`;
      repProfit.style.color = net >= 0 ? 'var(--teal-600)' : 'var(--coral-500)';
    }
    if (repUdhaar) repUdhaar.textContent = `₹${m.pendingUdhaar.toLocaleString('en-IN')}`;
  }

  function renderSalesTable() {
    const tbody = document.getElementById('salesTableBody');
    if (!tbody) return;
    const t = TRANSLATIONS[currentLang];
    const searchTerm = (document.getElementById('salesSearchInput')?.value || '').toLowerCase();

    let list = store.state.sales;
    if (activeSalesFilter !== 'all') {
      list = list.filter(s => s.paymentMode === activeSalesFilter);
    }
    if (searchTerm) {
      list = list.filter(s => s.item.toLowerCase().includes(searchTerm) || (s.customer && s.customer.toLowerCase().includes(searchTerm)) || s.amount.toString().includes(searchTerm));
    }

    tbody.innerHTML = '';
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--text-muted);">${t.sales.noRecords}</td></tr>`;
      return;
    }

    list.forEach(s => {
      const tr = document.createElement('tr');
      const d = new Date(s.timestamp);
      tr.innerHTML = `
        <td>
          <div style="font-weight:600;">${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</div>
        </td>
        <td><strong>${escapeHtml(s.item)}</strong></td>
        <td>${s.customer ? `<span style="font-weight:600; color:var(--navy-900);">${escapeHtml(s.customer)}</span>` : '<span style="color:var(--text-muted);">-</span>'}</td>
        <td><span class="badge ${s.paymentMode}">${s.paymentMode.toUpperCase()}</span></td>
        <td style="font-weight:800; font-size:1.05rem; color:var(--teal-600);">₹${s.amount.toLocaleString('en-IN')}</td>
        <td>
          <button class="action-btn secondary" style="padding:6px 10px; font-size:0.75rem;" onclick="window.kuralApp.deleteSale('${s.id}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }



  function renderExpensesTable() {
    const tbody = document.getElementById('expensesTableBody');
    if (!tbody) return;
    const t = TRANSLATIONS[currentLang];

    tbody.innerHTML = '';
    if (store.state.expenses.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:var(--text-muted);">${t.common.error}: No expenses</td></tr>`;
      return;
    }

    store.state.expenses.forEach(e => {
      const tr = document.createElement('tr');
      const d = new Date(e.timestamp);
      const catLabel = t.expenses.categories[e.category] || e.category;

      tr.innerHTML = `
        <td>
          <div style="font-weight:600;">${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}</div>
        </td>
        <td><span class="badge" style="background:var(--navy-100); color:var(--navy-800); font-weight:600;">${escapeHtml(catLabel)}</span></td>
        <td>${escapeHtml(e.notes || '-')}</td>
        <td style="font-weight:800; font-size:1.05rem; color:var(--coral-500);">₹${e.amount.toLocaleString('en-IN')}</td>
        <td>
          <button class="action-btn secondary" style="padding:6px 10px; font-size:0.75rem;" onclick="window.kuralApp.deleteExpense('${e.id}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }


  function renderCustomersGrid() {
    const grid = document.getElementById('customersGrid');
    if (!grid) return;
    const t = TRANSLATIONS[currentLang];
    const searchTerm = (document.getElementById('customerSearchInput')?.value || '').toLowerCase();

    let list = store.state.customers;
    if (searchTerm) {
      list = list.filter(c => c.name.toLowerCase().includes(searchTerm) || (c.phone && c.phone.includes(searchTerm)));
    }

    grid.innerHTML = '';
    list.forEach(c => {
      const card = document.createElement('div');
      card.className = 'customer-card';
      const hasDebt = (c.balance || 0) > 0;

      card.innerHTML = `
        <div>
          <div class="cust-header">
            <div>
              <div class="cust-name">${escapeHtml(c.name)}</div>
              <div class="cust-phone">${c.phone ? '📞 ' + escapeHtml(c.phone) : (t.ui && t.ui.noPhone ? t.ui.noPhone : 'No phone number')}</div>
            </div>
            <span class="badge ${hasDebt ? 'debt' : 'clear'}">
              ${hasDebt ? t.customers.hasDebt : t.customers.noDebt}
            </span>
          </div>

          <div class="cust-balance-wrap" style="margin-top:14px;">
            <span style="font-size:0.85rem; color:var(--text-secondary);">${t.customers.balance}:</span>
            <span style="font-size:1.3rem; font-weight:800; color:${hasDebt ? 'var(--coral-500)' : 'var(--teal-600)'};">
              ₹${(c.balance || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div>
          <div class="cust-actions" style="margin-bottom:8px;">
            <button class="action-btn secondary" style="color:var(--coral-500); font-weight:700;" onclick="window.kuralApp.openSettleModal('${c.id}', 'GIVE')">
              + ${t.customers.giveCredit}
            </button>
            <button class="action-btn teal" style="font-weight:700;" onclick="window.kuralApp.openSettleModal('${c.id}', 'RECEIVE')">
              ✓ ${t.customers.receivePayment}
            </button>
          </div>

          ${hasDebt && c.phone ? `
            <button class="action-btn secondary" style="width:100%; justify-content:center; color:#15803D; background:#DCFCE7; border-color:#86EFAC;" onclick="window.kuralApp.sendWhatsAppReminder('${c.id}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              <span>${t.customers.sendReminder}</span>
            </button>
          ` : ''}
        </div>
      `;
      grid.appendChild(card);
    });
  }


  function renderDashboardAlertsBanner() {
    const banner = document.getElementById('dashAlertsBanner');
    const badge = document.getElementById('sidebarAlertsBadge');
    if (!banner) return;

    const activeAlerts = (store.state.alerts || []).filter(a => a.status === 'ACTIVE');
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
    if (activeAlerts.length > 0) {
      banner.style.display = 'flex';
      const count = activeAlerts.length;
      const titleEl = document.getElementById('dashAlertTitle');
      const subEl = document.getElementById('dashAlertSubtitle');
      if (titleEl) {
        titleEl.textContent = (currentLang === 'ta')
          ? `கவனிக்கவும்: ${count} அசாதாரண பரிவர்த்தனைகள் கண்டறியப்பட்டுள்ளன`
          : (currentLang === 'hi')
          ? `ध्यान दें: ${count} असामान्य लेनदेन पाए गए हैं`
          : `Attention: ${count} unusual transactions detected`;
      }
      if (subEl) {
        const alt = activeAlerts[0];
        let desc = alt.description;
        if (currentLang === 'ta') {
          if (alt.type === 'UNUSUAL_EXPENSE') desc = `கடை வாடகை ₹${alt.amount.toLocaleString('en-IN')} வழக்கமான தினசரி செலவை விட பல மடங்கு அதிகம்.`;
          else if (alt.type === 'HIGH_CREDIT_BALANCE') desc = `வாடிக்கையாளர் கடன் பாக்கி ₹${alt.amount.toLocaleString('en-IN')} வரம்பை தாண்டியுள்ளது.`;
        } else if (currentLang === 'hi') {
          if (alt.type === 'UNUSUAL_EXPENSE') desc = `दुकान का किराया ₹${alt.amount.toLocaleString('en-IN')} औसत खर्च से अधिक है।`;
          else if (alt.type === 'HIGH_CREDIT_BALANCE') desc = `उधारी राशि ₹${alt.amount.toLocaleString('en-IN')} सीमा पार कर चुकी है।`;
        }
        subEl.textContent = desc;
      }
      if (badge) {
        badge.style.display = 'inline-block';
        badge.textContent = count;
      }
    } else {
      banner.style.display = 'none';
      if (badge) badge.style.display = 'none';
    }

    document.getElementById('dashViewAlertsBtn')?.addEventListener('click', () => {
      switchView('alerts');
    });
  }


  // 1. SMART BILL SCANNER CONTROLLER
  function renderScannedBills() {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ta;
    const listEl = document.getElementById('sampleReceiptsList');
    const tbody = document.getElementById('scannedBillsTableBody');
    if (!listEl) return;

    // Populate Sample Receipt Chips
    listEl.innerHTML = '';
    advanced.sampleReceipts.forEach((sample, idx) => {
      const card = document.createElement('div');
      card.className = 'sample-receipt-card';
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <strong style="font-size:0.88rem; color:var(--navy-900);">${sample.title}</strong>
          <span class="badge ${sample.billType === 'purchase' ? 'cash' : 'upi'}">${sample.tag}</span>
        </div>
        <div style="font-size:0.8rem; color:var(--text-secondary);">${sample.items.length} ${t.ui && t.ui.itemsCount ? t.ui.itemsCount.replace('{count}', sample.items.length) : 'items'} • ₹${sample.totalAmount.toLocaleString('en-IN')}</div>
      `;
      card.addEventListener('click', () => {
        simulateScanReceipt(sample, idx);
      });
      listEl.appendChild(card);
    });

    // Populate Scanned Bills Table
    if (tbody) {
      tbody.innerHTML = '';
      const bills = store.state.scannedBills || [];
      if (bills.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">${t.ui && t.ui.noScannedBills ? t.ui.noScannedBills : 'No scanned bills yet'}</td></tr>`;
      } else {
        bills.forEach(b => {
          const tr = document.createElement('tr');
          const d = new Date(b.billDate || b.timestamp);
          tr.innerHTML = `
            <td>${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}</td>
            <td><strong>${escapeHtml(b.merchantName)}</strong></td>
            <td><span class="badge ${b.billType === 'purchase' ? 'cash' : 'upi'}">${b.billType === 'purchase' ? 'Stock' : 'Expense'}</span></td>
            <td>${escapeHtml(b.notes || (b.items[0]?.name || 'Invoice items'))}</td>
            <td style="font-weight:800; color:var(--coral-500);">₹${b.totalAmount.toLocaleString('en-IN')}</td>
            <td><span class="badge clear">SAVED</span></td>
          `;
          tbody.appendChild(tr);
        });
      }
    }

    // Dropzone File Input
    const dropzone = document.getElementById('billDropzone');
    const fileInput = document.getElementById('billFileInput');
    if (dropzone && fileInput && !dropzone.dataset.bound) {
      dropzone.dataset.bound = 'true';
      dropzone.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (evt) => {
            simulateScanCustomImage(evt.target.result, file.name);
          };
          reader.readAsDataURL(file);
        }
      });
    }

    // Form Save Scanned Bill
    const saveForm = document.getElementById('saveScannedBillForm');
    if (saveForm && !saveForm.dataset.bound) {
      saveForm.dataset.bound = 'true';
      saveForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const merchant = document.getElementById('scanMerchantName').value.trim();
        const total = parseFloat(document.getElementById('scanTotalAmount').value);
        const billType = document.getElementById('scanBillType').value;
        const category = document.getElementById('scanCategory').value;

        if (!total || isNaN(total)) return;

        store.addScannedBill({
          merchantName: merchant,
          totalAmount: total,
          billType,
          category,
          items: activeScannedBillDraft?.items || [{ name: merchant + ' Supplies', qty: 1, price: total, total }],
          notes: activeScannedBillDraft?.notes || ''
        });

        showToast(`பில் வெற்றிகரமாக செலவாகப் பதிவு செய்யப்பட்டது (₹${total})!`);
        renderAll();
      });
    }
  }

  function simulateScanReceipt(sample, idx) {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ta;
    drawReceiptOnCanvas(sample.merchantName, sample.items, sample.totalAmount);
    showToast(t.toasts && t.toasts.aiScanning ? t.toasts.aiScanning : 'AI is scanning receipt...');

    setTimeout(() => {
      document.getElementById('scanMerchantName').value = sample.merchantName;
      document.getElementById('scanTotalAmount').value = sample.totalAmount;
      document.getElementById('scanBillType').value = sample.billType;
      document.getElementById('scanCategory').value = sample.category;
      document.getElementById('scanStatusBadge').textContent = `AI Extracted (${sample.confidence}% Confidence)`;
      document.getElementById('scanDateBadge').textContent = sample.billDate;

      const itemsBox = document.getElementById('scanLineItemsBox');
      if (itemsBox) {
        itemsBox.innerHTML = sample.items.map(it => `
          <div style="display:flex; justify-content:space-between; padding:4px 0; border-bottom:1px dashed #E2E8F0;">
            <span>${escapeHtml(it.name)} (x${it.qty})</span>
            <strong>₹${it.total.toLocaleString('en-IN')}</strong>
          </div>
        `).join('');
      }

      activeScannedBillDraft = sample;
      showToast(t.toasts && t.toasts.billScanned ? t.toasts.billScanned : 'Bill details extracted!');
    }, 600);
  }

  function simulateScanCustomImage(imgData, fileName) {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ta;
    const canvas = document.getElementById('scannerCanvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        // Draw OCR bounding scan lines
        ctx.strokeStyle = '#00F2FE';
        ctx.lineWidth = 2;
        ctx.strokeRect(20, 20, canvas.width - 40, 40);
        ctx.strokeRect(20, 80, canvas.width - 40, 100);
      };
      img.src = imgData;
    }

    showToast(t.toasts && t.toasts.aiReadingImage ? t.toasts.aiReadingImage : 'AI reading image...');
    setTimeout(() => {
      document.getElementById('scanMerchantName').value = fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') || 'Local Mart';
      document.getElementById('scanTotalAmount').value = 1850;
      document.getElementById('scanBillType').value = 'purchase';
      document.getElementById('scanCategory').value = 'inventory';
      document.getElementById('scanStatusBadge').textContent = 'AI Extracted (95% Confidence)';
      document.getElementById('scanDateBadge').textContent = new Date().toISOString().split('T')[0];

      const itemsBox = document.getElementById('scanLineItemsBox');
      if (itemsBox) {
        itemsBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; padding:4px 0;">
            <span>Uploaded Bill Supplies (Batch)</span>
            <strong>₹1,850.00</strong>
          </div>
        `;
      }

      activeScannedBillDraft = {
        merchantName: fileName,
        totalAmount: 1850,
        billType: 'purchase',
        category: 'inventory',
        items: [{ name: 'Uploaded Supplies', qty: 1, price: 1850, total: 1850 }],
        notes: fileName
      };
      showToast(t.toasts && t.toasts.billScanned ? t.toasts.billScanned : 'Bill details extracted!');
    }, 800);
  }

  function drawReceiptOnCanvas(merchant, items, total) {
    const canvas = document.getElementById('scannerCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0B132B';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw receipt paper background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(40, 15, canvas.width - 80, canvas.height - 30);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(merchant.toUpperCase().substring(0, 28), canvas.width / 2, 40);

    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.fillText(`DATE: ${new Date().toLocaleDateString()} | TAX INVOICE`, canvas.width / 2, 56);

    ctx.strokeStyle = '#CBD5E1';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(50, 68);
    ctx.lineTo(canvas.width - 50, 68);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'left';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = '#1E293B';
    let y = 88;
    items.forEach(it => {
      ctx.fillText(it.name.substring(0, 22), 52, y);
      ctx.textAlign = 'right';
      ctx.fillText(`₹${it.total}`, canvas.width - 52, y);
      ctx.textAlign = 'left';
      y += 18;
    });

    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#0B132B';
    ctx.fillText('TOTAL DUE:', 52, canvas.height - 30);
    ctx.textAlign = 'right';
    ctx.fillText(`₹${total.toLocaleString('en-IN')}`, canvas.width - 52, canvas.height - 30);

    // Glowing laser scanner line animation
    let scanY = 15;
    const scanInterval = setInterval(() => {
      ctx.strokeStyle = '#00F2FE';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(35, scanY);
      ctx.lineTo(canvas.width - 35, scanY);
      ctx.stroke();
      scanY += 12;
      if (scanY > canvas.height - 20) {
        clearInterval(scanInterval);
      }
    }, 40);
  }

  // 2. DAILY CLOSING ASSISTANT CONTROLLER
  function renderDailyClosing() {
    const summary = advanced.getDailyClosingSummary(currentLang);
    const t = TRANSLATIONS[currentLang];

    document.getElementById('closingEstimatedProfitText').textContent = `₹${summary.estimatedProfit.toLocaleString('en-IN')}`;
    document.getElementById('closingTodaySalesText').textContent = `₹${summary.todaySales.toLocaleString('en-IN')}`;
    document.getElementById('closingTodayExpensesText').textContent = `₹${summary.todayExpenses.toLocaleString('en-IN')}`;
    document.getElementById('closingCashInDrawerText').textContent = `₹${summary.cashInHand.toLocaleString('en-IN')}`;
    document.getElementById('closingDigitalSalesText').textContent = `₹${summary.digitalSales.toLocaleString('en-IN')}`;
    document.getElementById('closingCreditGivenText').textContent = `₹${summary.creditSales.toLocaleString('en-IN')}`;
    document.getElementById('closingTopProductText').textContent = summary.topProduct;
    document.getElementById('closingNarrativeText').textContent = `"${summary.narrative}"`;
    document.getElementById('closingShopMetaText').textContent = store.state.settings.shopName;
    document.getElementById('closingDateText').textContent = `${new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`;

    // Read Aloud in Regional Language Button
    const readBtn = document.getElementById('btnClosingReadAloud');
    if (readBtn && !readBtn.dataset.bound) {
      readBtn.dataset.bound = 'true';
      readBtn.addEventListener('click', () => {
        speech.speak(summary.narrative, t.locale, store.state.settings.voiceSpeed);
        showToast(t.toasts && t.toasts.readingSummary ? t.toasts.readingSummary : 'Reading summary aloud...');
      });
    }

    // Download / Print Slip
    const printBtn = document.getElementById('btnClosingDownloadSlip');
    if (printBtn && !printBtn.dataset.bound) {
      printBtn.dataset.bound = 'true';
      printBtn.addEventListener('click', () => window.print());
    }

    // Save Daily Closing
    const saveCloseBtn = document.getElementById('btnPerformClosingSave');
    if (saveCloseBtn && !saveCloseBtn.dataset.bound) {
      saveCloseBtn.dataset.bound = 'true';
      saveCloseBtn.addEventListener('click', () => {
        store.saveDailyClosing(summary);
        showToast(t.toasts && t.toasts.closingRecorded ? t.toasts.closingRecorded : 'Daily closing recorded successfully!');
        renderDailyClosing();
      });
    }

    // Populate past closings table
    const tbody = document.getElementById('closingHistoryTableBody');
    if (tbody) {
      tbody.innerHTML = '';
      const list = store.state.dailyClosings || [];
      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color:var(--text-muted);">${t.ui && t.ui.noPreviousClosings ? t.ui.noPreviousClosings : 'No previous closing records'}</td></tr>`;
      } else {
        list.forEach(c => {
          const tr = document.createElement('tr');
          const d = new Date(c.date || c.timestamp);
          tr.innerHTML = `
            <td>${d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</td>
            <td style="font-weight:700; color:var(--teal-600);">₹${c.totalSales.toLocaleString('en-IN')}</td>
            <td style="font-weight:700; color:var(--coral-500);">₹${c.totalExpenses.toLocaleString('en-IN')}</td>
            <td style="font-weight:800; color:var(--navy-900);">₹${c.estimatedProfit.toLocaleString('en-IN')}</td>
            <td>₹${(c.cashTotal || c.cashInHand || 0).toLocaleString('en-IN')}</td>
            <td>₹${(c.digitalTotal || c.digitalSales || 0).toLocaleString('en-IN')}</td>
            <td><strong>${escapeHtml(c.topProduct || 'General Sale')}</strong></td>
          `;
          tbody.appendChild(tr);
        });
      }
    }
  }

    // ================= AUTHENTICATION & ONBOARDING CONTROLLER =================
  function checkAuthState() {
    const authWrapper = document.getElementById('authWrapper');
    const appContainer = document.getElementById('appContainer');
    if (!authWrapper || !appContainer) return;

    if (!auth.isAuthenticated()) {
      authWrapper.style.display = 'flex';
      appContainer.style.display = 'none';
      showAuthCard('authLoginCard');
      const authLangSelect = document.getElementById('authLanguageSelect');
      if (authLangSelect) authLangSelect.value = currentLang;
      return;
    }

    const user = auth.getCurrentUser();
    if (!user.onboarded) {
      authWrapper.style.display = 'flex';
      appContainer.style.display = 'none';
      showAuthCard('authOnboardingCard');

      const ownerInput = document.getElementById('onboardOwnerName');
      const langInput = document.getElementById('onboardLanguage');
      if (ownerInput && !ownerInput.value) ownerInput.value = user.name || '';
      if (langInput) langInput.value = user.language || currentLang;
      return;
    }

    authWrapper.style.display = 'none';
    appContainer.style.display = 'flex';

    store.loadForUser(user);

    const preferredLang = user.language || store.state.settings.language || currentLang;
    if (preferredLang !== currentLang) {
      applyLanguage(preferredLang);
    } else {
      renderAll();
    }
    setTimeout(() => renderCharts(), 120);

    const nameEl = document.getElementById('sidebarShopName');
    const ownerEl = document.getElementById('sidebarOwnerName');
    const avatarEl = document.getElementById('sidebarShopAvatar');
    if (nameEl) nameEl.textContent = user.shopName || store.state.settings.shopName;
    if (ownerEl) ownerEl.textContent = user.name || store.state.settings.ownerName;
    if (avatarEl) {
      avatarEl.textContent = (user.shopName || store.state.settings.shopName || 'KS').substring(0, 2).toUpperCase();
    }
  }

  function showAuthCard(cardId) {
    const cards = ['authLoginCard', 'authSignupCard', 'authOtpCard', 'authForgotCard', 'authOnboardingCard'];
    cards.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = id === cardId ? 'block' : 'none';
    });
    ['loginAlertBox', 'signupAlertBox', 'otpAlertBox', 'forgotAlertBox', 'onboardingAlertBox'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.style.display = 'none';
        el.textContent = '';
      }
    });
  }

  function showAuthAlert(boxId, message, type = 'error') {
    const el = document.getElementById(boxId);
    if (!el) return;
    el.className = 'auth-alert ' + type;
    el.textContent = message;
    el.style.display = 'block';
  }

  function setupAuthEvents() {
    const t = () => (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang].auth) || TRANSLATIONS.ta.auth;

    const authLangSelect = document.getElementById('authLanguageSelect');
    if (authLangSelect) {
      authLangSelect.value = currentLang;
      authLangSelect.addEventListener('change', (e) => {
        applyLanguage(e.target.value);
      });
    }

    document.getElementById('btnFillDemoCredentials')?.addEventListener('click', () => {
      const idEl = document.getElementById('loginIdentifier');
      const passEl = document.getElementById('loginPassword');
      if (idEl) idEl.value = 'demo@kuralsync.in';
      if (passEl) passEl.value = 'Kural@123';
      showToast(t().toasts && t().toasts.demoFilled ? t().toasts.demoFilled : (TRANSLATIONS[currentLang]?.toasts?.demoFilled || 'Demo credentials filled in!'));
    });

    document.querySelectorAll('.btn-toggle-password').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (!input) return;
        const eyeOpen = btn.querySelector('.eye-open');
        const eyeClosed = btn.querySelector('.eye-closed');
        if (input.type === 'password') {
          input.type = 'text';
          if (eyeOpen) eyeOpen.style.display = 'none';
          if (eyeClosed) eyeClosed.style.display = 'block';
        } else {
          input.type = 'password';
          if (eyeOpen) eyeOpen.style.display = 'block';
          if (eyeClosed) eyeClosed.style.display = 'none';
        }
      });
    });

    document.getElementById('linkGoToSignup')?.addEventListener('click', () => showAuthCard('authSignupCard'));
    document.getElementById('linkGoToLogin')?.addEventListener('click', () => showAuthCard('authLoginCard'));
    document.getElementById('linkForgotPassword')?.addEventListener('click', () => {
      showAuthCard('authForgotCard');
      const s1 = document.getElementById('formForgotStep1');
      const s2 = document.getElementById('formForgotStep2');
      const b = document.getElementById('recoveryOtpBanner');
      if (s1) s1.style.display = 'block';
      if (s2) s2.style.display = 'none';
      if (b) b.style.display = 'none';
    });
    document.getElementById('linkBackToLoginFromForgot')?.addEventListener('click', () => showAuthCard('authLoginCard'));
    document.getElementById('btnBackToSignup')?.addEventListener('click', () => showAuthCard('authSignupCard'));

    document.getElementById('formLogin')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const identifier = document.getElementById('loginIdentifier')?.value.trim();
      const password = document.getElementById('loginPassword')?.value;
      const rememberMe = document.getElementById('loginRememberMe')?.checked !== false;

      const res = await auth.login(identifier, password, rememberMe);
      if (res.success) {
        showToast(TRANSLATIONS[currentLang]?.toasts?.loggedIn || 'Signed in successfully!');
        checkAuthState();
      } else {
        const errMsg = t().errors.invalidCredentials;
        showAuthAlert('loginAlertBox', errMsg);
      }
    });

    document.getElementById('formSignup')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('signupName')?.value.trim();
      const mobile = document.getElementById('signupMobile')?.value.trim();
      const email = document.getElementById('signupEmail')?.value.trim();
      const password = document.getElementById('signupPassword')?.value;
      const confirmPassword = document.getElementById('signupConfirmPassword')?.value;
      const agreeTerms = document.getElementById('signupAgreeTerms')?.checked;

      const res = await auth.initiateSignup({ name, mobile, email, password, confirmPassword, agreeTerms });
      if (res.success) {
        showAuthCard('authOtpCard');
        const otpDisp = document.getElementById('authGeneratedOtpDisplay');
        if (otpDisp) otpDisp.textContent = res.otp;
        ['otpDigit1', 'otpDigit2', 'otpDigit3', 'otpDigit4'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.value = '';
        });
        document.getElementById('otpDigit1')?.focus();
        showToast('சரிபார்ப்பு OTP (' + res.otp + ') உருவாக்கப்பட்டது!');
      } else {
        const errKey = res.error === 'USER_EXISTS' ? 'userExists'
          : (res.error === 'PASSWORD_MISMATCH' ? 'passwordMismatch'
          : (res.error === 'PASSWORD_TOO_SHORT' ? 'passwordTooShort'
          : (res.error === 'INVALID_MOBILE' ? 'invalidMobile'
          : (res.error === 'INVALID_EMAIL' ? 'invalidEmail' : 'termsRequired'))));
        showAuthAlert('signupAlertBox', t().errors[errKey] || 'Signup failed');
      }
    });

    const otpFields = [
      document.getElementById('otpDigit1'),
      document.getElementById('otpDigit2'),
      document.getElementById('otpDigit3'),
      document.getElementById('otpDigit4')
    ];
    otpFields.forEach((field, idx) => {
      if (!field) return;
      field.addEventListener('input', () => {
        if (field.value.length === 1 && idx < otpFields.length - 1) {
          otpFields[idx + 1].focus();
        }
      });
      field.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !field.value && idx > 0) {
          otpFields[idx - 1].focus();
        }
      });
    });

    document.getElementById('formOtp')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const otp = otpFields.map(f => f ? f.value.trim() : '').join('');
      if (otp.length !== 4) {
        showAuthAlert('otpAlertBox', t().errors.invalidOtp);
        return;
      }

      const res = await auth.verifyOtpAndCreateUser(otp);
      if (res.success) {
        showToast(TRANSLATIONS[currentLang]?.toasts?.otpVerified || 'Mobile verified successfully!');
        checkAuthState();
      } else {
        showAuthAlert('otpAlertBox', t().errors.invalidOtp);
      }
    });

    document.getElementById('btnResendOtp')?.addEventListener('click', () => {
      if (auth.pendingSignup) {
        const newOtp = Math.floor(1000 + Math.random() * 9000).toString();
        auth.pendingSignup.otp = newOtp;
        auth.pendingSignup.otpExpiresAt = Date.now() + 5 * 60 * 1000;
        const otpDisp = document.getElementById('authGeneratedOtpDisplay');
        if (otpDisp) otpDisp.textContent = newOtp;
        showToast('புதிய OTP குறியீடு உருவாக்கப்பட்டது: ' + newOtp);
      }
    });

    document.getElementById('formForgotStep1')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idVal = document.getElementById('forgotIdentifier')?.value.trim();
      const res = await auth.initiatePasswordRecovery(idVal);
      if (res.success) {
        document.getElementById('formForgotStep1').style.display = 'none';
        document.getElementById('formForgotStep2').style.display = 'block';
        const banner = document.getElementById('recoveryOtpBanner');
        const disp = document.getElementById('recoveryOtpDisplay');
        if (banner) banner.style.display = 'block';
        if (disp) disp.textContent = res.otp;
        showToast('மீட்புக் குறியீடு (' + res.otp + ') அனுப்பப்பட்டது!');
      } else {
        showAuthAlert('forgotAlertBox', t().errors.userNotFound);
      }
    });

    document.getElementById('formForgotStep2')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const otp = document.getElementById('forgotEnteredOtp')?.value.trim();
      const newPass = document.getElementById('forgotNewPassword')?.value;

      const res = await auth.resetPassword(otp, newPass);
      if (res.success) {
        showToast(TRANSLATIONS[currentLang]?.toasts?.passwordReset || 'Password updated successfully!');
        showAuthCard('authLoginCard');
      } else {
        const errMsg = res.error === 'INVALID_OTP' ? t().errors.invalidOtp : t().errors.passwordTooShort;
        showAuthAlert('forgotAlertBox', errMsg);
      }
    });

    document.getElementById('formOnboarding')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const shopName = document.getElementById('onboardShopName')?.value.trim();
      const businessType = document.getElementById('onboardBusinessType')?.value;
      const ownerName = document.getElementById('onboardOwnerName')?.value.trim();
      const city = document.getElementById('onboardCity')?.value.trim();
      const language = document.getElementById('onboardLanguage')?.value || currentLang;

      const res = await auth.completeOnboarding({ shopName, businessType, ownerName, language, city });
      if (res.success) {
        showToast(TRANSLATIONS[currentLang]?.toasts?.signupComplete || 'Business profile setup complete!');
        checkAuthState();
      } else {
        showAuthAlert('onboardingAlertBox', 'Please fill all required fields');
      }
    });

    document.getElementById('sidebarLogoutBtn')?.addEventListener('click', () => {
      const confirmMsg = TRANSLATIONS[currentLang]?.toasts?.logoutConfirm || 'Are you sure you want to log out?';
      if (confirm(confirmMsg)) {
        auth.logout();
        showToast(TRANSLATIONS[currentLang]?.toasts?.loggedOut || 'Logged out successfully.');
        checkAuthState();
      }
    });
  }

  // 4. AI BUSINESS COACH CONTROLLER
  function renderCoach() {
    const chipsContainer = document.getElementById('coachSampleQuestionChips');
    const recGrid = document.getElementById('coachRecommendationsGrid');
    const t = TRANSLATIONS[currentLang];
    const insights = store.getCoachInsights();

    // Update KPI Meters
    document.getElementById('coachProfitMarginText').textContent = `${insights.weeklyProfitMargin}%`;
    document.getElementById('coachBestDayText').textContent = `${insights.bestDay.label} (₹${insights.bestDay.sales.toLocaleString('en-IN')})`;
    const catLabels = t.expenses.categories || {};
    document.getElementById('coachTopExpenseText').textContent = catLabels[insights.topExpenseCategory] || insights.topExpenseCategory;

    // Populate Sample Question Chips
    if (chipsContainer && t.coach && t.coach.sampleQuestions) {
      chipsContainer.innerHTML = '';
      t.coach.sampleQuestions.forEach(q => {
        const chip = document.createElement('button');
        chip.className = 'sample-chip';
        chip.innerHTML = `<span>💬 "${q}"</span>`;
        chip.addEventListener('click', () => {
          document.getElementById('coachQuestionInput').value = q;
          executeCoachQuery(q);
        });
        chipsContainer.appendChild(chip);
      });
    }

    // Populate Actionable Recommendations
    if (recGrid) {
      recGrid.innerHTML = '';
      const recs = advanced.generateActionableAdvice(currentLang);
      recs.forEach(r => {
        const card = document.createElement('div');
        card.className = 'coach-card';
        card.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span class="badge ${r.type === 'UDHAAR' ? 'credit' : 'clear'}">${r.badge}</span>
            <span style="font-size:0.75rem; color:var(--text-muted);">AI Suggestion</span>
          </div>
          <strong style="font-size:1.05rem; color:var(--navy-900); display:block; margin-bottom:6px;">${r.title}</strong>
          <p style="font-size:0.88rem; color:var(--text-secondary); line-height:1.5;">${r.desc}</p>
        `;
        recGrid.appendChild(card);
      });
    }

    // Q&A Submit Button
    const submitBtn = document.getElementById('coachAskSubmitBtn');
    const inputEl = document.getElementById('coachQuestionInput');
    if (submitBtn && !submitBtn.dataset.bound) {
      submitBtn.dataset.bound = 'true';
      submitBtn.addEventListener('click', () => {
        const q = inputEl.value.trim();
        if (q) executeCoachQuery(q);
      });
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const q = inputEl.value.trim();
          if (q) executeCoachQuery(q);
        }
      });
    }

    // Voice Ask Button for Coach
    const voiceAskBtn = document.getElementById('coachVoiceAskBtn');
    if (voiceAskBtn && !voiceAskBtn.dataset.bound) {
      voiceAskBtn.dataset.bound = 'true';
      voiceAskBtn.addEventListener('click', () => {
        openVoiceModalAndListen();
      });
    }

    // Speak Coach Answer
    const speakAnsBtn = document.getElementById('coachSpeakAnswerBtn');
    if (speakAnsBtn && !speakAnsBtn.dataset.bound) {
      speakAnsBtn.dataset.bound = 'true';
      speakAnsBtn.addEventListener('click', () => {
        const text = document.getElementById('coachAnswerBodyText')?.textContent;
        if (text) speech.speak(text, t.locale, store.state.settings.voiceSpeed);
      });
    }
  }

  function executeCoachQuery(question) {
    const res = store.answerCoachQuestion(question, currentLang);
    const t = TRANSLATIONS[currentLang];
    const answer = res.answer[currentLang] || res.answer.en || res.answer.ta;

    const card = document.getElementById('coachAnswerCard');
    const echo = document.getElementById('coachQuestionEchoText');
    const body = document.getElementById('coachAnswerBodyText');

    if (card && echo && body) {
      card.style.display = 'block';
      echo.textContent = `"${question}"`;
      body.textContent = answer;

      if (store.state.settings.voiceFeedback) {
        speech.speak(answer, t.locale, store.state.settings.voiceSpeed);
      }
    }
  }

  // 5. UNUSUAL TRANSACTION ALERTS CONTROLLER
  function renderAlerts() {
    const container = document.getElementById('alertsListContainer');
    if (!container) return;
    const t = TRANSLATIONS[currentLang];

    container.innerHTML = '';
    const alerts = store.state.alerts || [];
    const activeAlerts = alerts.filter(a => a.status === 'ACTIVE');

    if (activeAlerts.length === 0) {
      container.innerHTML = `
        <div style="background:#FFFFFF; border:1px solid var(--border-card); border-radius:var(--radius-lg); padding:40px; text-align:center;">
          <div style="width:54px; height:54px; border-radius:50%; background:var(--teal-100); color:var(--teal-600); display:flex; align-items:center; justify-content:center; margin:0 auto 14px; font-size:1.6rem;">✓</div>
          <h3 style="font-size:1.2rem; font-weight:800; color:var(--navy-900); margin-bottom:6px;">${t.alerts.noAlerts}</h3>
          <p style="font-size:0.85rem; color:var(--text-muted);">${t.ui && t.ui.noDuplicateAlerts ? t.ui.noDuplicateAlerts : 'No duplicate records or unusual expenses detected.'}</p>
        </div>
      `;
      return;
    }

    activeAlerts.forEach(alt => {
      const card = document.createElement('div');
      card.className = `alert-item-card ${alt.severity === 'MEDIUM' ? 'medium' : ''}`;
      card.innerHTML = `
        <div style="flex:1;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
            <span class="badge ${alt.severity === 'HIGH' ? 'debt' : 'upi'}">${alt.severity} PRIORITY</span>
            <span style="font-size:0.75rem; color:var(--text-muted);">${new Date(alt.detectedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <strong style="font-size:1.1rem; color:var(--navy-900); display:block; margin-bottom:4px;">${alt.title}</strong>
          <p style="font-size:0.92rem; color:var(--text-secondary); line-height:1.5;">${alt.description}</p>
          <div style="font-size:0.8rem; color:var(--coral-500); font-weight:700; margin-top:6px;">* ${t.alerts.whyFlagged} ${currentLang === 'ta' ? 'தானியங்கி நிதி பாதுகாப்பு நெறிமுறையால் சரிபார்ப்பிற்கு பரிந்துரைக்கப்பட்டது.' : 'flagged by automated financial safety protocol.'}</div>
        </div>
        <div style="display:flex; gap:8px; flex-shrink:0;">
          <button class="action-btn secondary" style="font-size:0.8rem; font-weight:700; padding:6px 12px;" onclick="window.kuralApp.dismissAlert('${alt.id}')">
            ${t.alerts.dismissAlert}
          </button>
          <button class="action-btn teal" style="font-size:0.8rem; font-weight:700; padding:6px 14px;" onclick="window.kuralApp.confirmAlert('${alt.id}')">
            ✓ ${t.alerts.confirmValid}
          </button>
        </div>
      `;
      container.appendChild(card);
    });

    const refreshBtn = document.getElementById('btnRefreshAlerts');
    if (refreshBtn && !refreshBtn.dataset.bound) {
      refreshBtn.dataset.bound = 'true';
      refreshBtn.addEventListener('click', () => {
        showToast(t.toasts && t.toasts.rechecking ? t.toasts.rechecking : 'Re-analyzing transactions...');
        renderAlerts();
        renderDashboardAlertsBanner();
      });
    }
  }

  // 6. Responsive Charts Rendering
  function renderCharts() {
    try {
      const activeT = TRANSLATIONS[currentLang] || TRANSLATIONS.ta;

      // 1. Weekly Sales vs Expense
      const weeklyData = store.getWeeklyTrend();
      KuralCharts.renderWeeklyTrend('weeklyTrendCanvas', weeklyData);
      KuralCharts.renderWeeklyTrend('reportsWeeklyCanvas', weeklyData);

      // 2. Payment Distribution Donut
      const paymentData = store.getPaymentModeBreakdown();
      const paymentColors = { cash: '#06D6A0', upi: '#00B4D8', credit: '#EF476F', card: '#6366F1' };
      const paymentLabels = { cash: 'Cash', upi: 'UPI/GPay', credit: 'Udhaar', card: 'Card' };
      KuralCharts.renderDonut('paymentModeCanvas', paymentData, paymentColors, paymentLabels);

      // 3. Expense Categories Donut
      const expData = store.getExpenseCategoryBreakdown();
      const expColors = {
        inventory: '#0B132B', rent: '#EF476F', utilities: '#00B4D8',
        salary: '#6366F1', tea_snacks: '#FFD166', transport: '#06D6A0',
        maintenance: '#A855F7', misc: '#94A3B8'
      };
      const catLabels = activeT?.expenses?.categories || {};
      KuralCharts.renderDonut('expenseCategoryCanvas', expData, expColors, catLabels);
      KuralCharts.renderDonut('reportsCategoryCanvas', expData, expColors, catLabels);
    } catch (e) {
      console.warn('renderCharts error:', e);
    }
  }

  window.addEventListener('resize', () => {
    renderCharts();
  });

  window.addEventListener('load', () => {
    setTimeout(() => renderCharts(), 100);
  });

  // 7. Voice Interaction & Workflow
  let lastVoiceAnswerText = '';

  function openVoiceModalAndListen() {
    const modal = document.getElementById('voiceModal');
    if (!modal) return;
    modal.classList.add('active');

    // Reset Voice Modal UI
    document.getElementById('voiceConfirmationCard').style.display = 'none';
    document.getElementById('voiceAnswerCard').style.display = 'none';
    document.getElementById('voiceConfirmActions').style.display = 'none';
    document.getElementById('voiceRetryWrap').style.display = 'block';
    document.getElementById('voiceTranscriptBox').textContent = '...';

    const t = TRANSLATIONS[currentLang];
    const statusPill = document.getElementById('voiceStatusPill');
    const statusText = document.getElementById('voiceStatusText');
    if (statusPill) statusPill.className = 'voice-status-pill recording';
    if (statusText) statusText.textContent = t.voice.listening;

    // Start Browser Recognition with current locale
    const started = speech.startListening(t.locale);
    if (!started) {
      // If mic is unavailable or blocked, fall back to sample simulation
      console.log('Microphone not available, using voice test fallback');
    }
  }

  function openVoiceModalAndSimulate(sampleText) {
    const modal = document.getElementById('voiceModal');
    if (!modal) return;
    modal.classList.add('active');

    document.getElementById('voiceConfirmationCard').style.display = 'none';
    document.getElementById('voiceAnswerCard').style.display = 'none';
    document.getElementById('voiceConfirmActions').style.display = 'none';
    document.getElementById('voiceRetryWrap').style.display = 'block';

    const t = TRANSLATIONS[currentLang];
    const statusPill = document.getElementById('voiceStatusPill');
    const statusText = document.getElementById('voiceStatusText');
    if (statusPill) statusPill.className = 'voice-status-pill recording';
    if (statusText) statusText.textContent = t.voice.listening;

    speech.simulateVoiceCommand(sampleText, (finalText) => {
      // Completed simulation
    });
  }


  function updateVoiceModalState(state) {
    const t = TRANSLATIONS[currentLang];
    const statusPill = document.getElementById('voiceStatusPill');
    const statusText = document.getElementById('voiceStatusText');
    if (!statusPill || !statusText) return;

    if (state === 'LISTENING') {
      statusPill.className = 'voice-status-pill recording';
      statusText.textContent = t.voice.listening;
    } else if (state === 'PROCESSING') {
      statusPill.className = 'voice-status-pill';
      statusText.textContent = t.voice.processing;
    } else if (state === 'SPEAKING') {
      statusPill.className = 'voice-status-pill';
      statusText.textContent = t.voice.speaking;
    } else {
      statusPill.className = 'voice-status-pill';
      statusText.textContent = t.voice.tapToSpeak;
    }
  }

  // Handle final parsed speech result & intent extraction
  function handleFinalVoiceResult(finalText) {
    const t = TRANSLATIONS[currentLang];
    const nlpResult = nlp.processVoiceInput(finalText, currentLang, store, store.state.customers);

    console.log('NLP Engine Extracted:', nlpResult);

    const confCard = document.getElementById('voiceConfirmationCard');
    const answerCard = document.getElementById('voiceAnswerCard');
    const actions = document.getElementById('voiceConfirmActions');
    const retryWrap = document.getElementById('voiceRetryWrap');

    if (!nlpResult || !nlpResult.success) {
      if (confCard) confCard.style.display = 'none';
      if (answerCard) answerCard.style.display = 'none';
      if (actions) actions.style.display = 'none';
      if (retryWrap) retryWrap.style.display = 'block';

      const failMsg = nlpResult?.answerText || t.voice.notUnderstood;
      document.getElementById('voiceStatusText').textContent = failMsg;
      showToast(failMsg, 'error');
      
      store.addVoiceLog({
        transcript: finalText,
        intent: nlpResult?.intent || 'UNKNOWN',
        extracted: nlpResult?.entities || {},
        confidence: nlpResult?.confidence || 0,
        language: nlpResult?.language || currentLang,
        status: 'UNCERTAIN'
      });
      renderVoiceHistoryTable();
      return;
    }

    // 1. FINANCIAL TRANSACTIONS (Requires explicit user confirmation)
    if (nlpResult.type === 'TRANSACTION') {
      activePendingVoiceTransaction = nlpResult;
      displayVoiceConfirmationCard(nlpResult);
      return;
    }

    // 2. NAVIGATION COMMANDS
    if (nlpResult.type === 'NAVIGATION') {
      const answer = nlpResult.answerText;
      lastVoiceAnswerText = answer;

      if (confCard) confCard.style.display = 'none';
      if (actions) actions.style.display = 'none';
      if (retryWrap) retryWrap.style.display = 'block';

      if (answerCard) {
        answerCard.style.display = 'block';
        const badge = document.getElementById('voiceAnswerBadge');
        if (badge) badge.textContent = 'NAVIGATION';
        const answerTextEl = document.getElementById('voiceAnswerText');
        if (answerTextEl) answerTextEl.textContent = answer;
        const confBadge = document.getElementById('voiceAnswerConfidenceBadge');
        if (confBadge) confBadge.textContent = `${nlpResult.confidence || 98}%`;
      }

      document.getElementById('voiceStatusText').textContent = answer;
      showToast(answer, 'info');

      if (store.state.settings.voiceFeedback) {
        speech.speak(answer, t.locale, store.state.settings.voiceSpeed);
      }

      store.addVoiceLog({
        transcript: finalText,
        intent: nlpResult.intent,
        extracted: { targetView: nlpResult.targetView },
        confidence: nlpResult.confidence || 98,
        language: nlpResult.language || currentLang,
        status: 'SUCCESS'
      });
      renderVoiceHistoryTable();

      setTimeout(() => {
        closeVoiceModal();
        if (nlpResult.targetView) {
          switchView(nlpResult.targetView);
        }
      }, 950);
      return;
    }

    // 3. BUSINESS Q&A, ADVICE & CONVERSATIONAL ANSWERS
    const answer = nlpResult.answerText;
    lastVoiceAnswerText = answer;

    if (confCard) confCard.style.display = 'none';
    if (actions) actions.style.display = 'none';
    if (retryWrap) retryWrap.style.display = 'block';

    if (answerCard) {
      answerCard.style.display = 'block';
      const badge = document.getElementById('voiceAnswerBadge');
      if (badge) {
        if (nlpResult.type === 'ADVICE') badge.textContent = 'AI ADVICE';
        else if (nlpResult.type === 'CONVERSATIONAL') badge.textContent = 'AI ASSISTANT';
        else badge.textContent = 'BUSINESS INTELLIGENCE';
      }
      const answerTextEl = document.getElementById('voiceAnswerText');
      if (answerTextEl) answerTextEl.textContent = answer;
      const confBadge = document.getElementById('voiceAnswerConfidenceBadge');
      if (confBadge) confBadge.textContent = `${nlpResult.confidence || 95}%`;
    }

    document.getElementById('voiceStatusText').textContent = t.voice.speaking || 'AI Assistant';

    if (store.state.settings.voiceFeedback) {
      speech.speak(answer, t.locale, store.state.settings.voiceSpeed);
    }

    store.addVoiceLog({
      transcript: finalText,
      intent: nlpResult.intent,
      extracted: nlpResult.entities || { answer },
      confidence: nlpResult.confidence || 95,
      language: nlpResult.language || currentLang,
      status: 'SUCCESS'
    });
    renderVoiceHistoryTable();
  }

  function displayVoiceConfirmationCard(result) {
    const t = TRANSLATIONS[currentLang];
    const card = document.getElementById('voiceConfirmationCard');
    const answerCard = document.getElementById('voiceAnswerCard');
    const actions = document.getElementById('voiceConfirmActions');
    const retryWrap = document.getElementById('voiceRetryWrap');

    if (answerCard) answerCard.style.display = 'none';
    if (!card) return;
    card.style.display = 'block';
    actions.style.display = 'flex';
    retryWrap.style.display = 'none';
    retryWrap.style.display = 'none';

    document.getElementById('voiceStatusText').textContent = t.voice.confirmTitle;

    // Set Intent Badge
    const badge = document.getElementById('voiceIntentBadge');
    let intentLabel = result.intent;
    if (result.intent === 'ADD_SALE') intentLabel = t.sales.title;
    else if (result.intent === 'ADD_EXPENSE') intentLabel = t.expenses.title;
    else if (result.intent === 'ADD_UDHAAR_CREDIT') intentLabel = t.customers.giveCredit;
    else if (result.intent === 'RECEIVE_PAYMENT') intentLabel = t.customers.receivePayment;
    badge.textContent = intentLabel;

    // Amount
    const amtEl = document.getElementById('voiceAmountHero');
    amtEl.textContent = `₹${result.entities.amount.toLocaleString('en-IN')}`;

    // Item / Description
    document.getElementById('voiceItemValue').textContent = result.entities.item || 'Business Item';

    // Customer Row
    const custRow = document.getElementById('voiceCustomerRow');
    if (result.entities.customer) {
      custRow.style.display = 'flex';
      document.getElementById('voiceCustomerValue').textContent = result.entities.customer;
    } else {
      custRow.style.display = 'none';
    }

    // Payment Mode
    document.getElementById('voicePaymentModeValue').textContent = result.entities.paymentMode.toUpperCase();

    // Confidence
    document.getElementById('voiceConfidenceText').textContent = `${result.confidence}%`;
  }

  // User clicked Confirm & Save
  function commitVoiceTransaction() {
    if (!activePendingVoiceTransaction) return;
    const t = TRANSLATIONS[currentLang];
    const { intent, entities, rawText, language, confidence } = activePendingVoiceTransaction;

    let spokenResponse = '';

    if (intent === 'ADD_SALE') {
      store.addSale({
        amount: entities.amount,
        item: entities.item,
        paymentMode: entities.paymentMode,
        customer: entities.customer || ''
      });
      spokenResponse = (currentLang === 'ta')
        ? `₹${entities.amount} விற்பனை வெற்றிகரமாகப் பதிவு செய்யப்பட்டது.`
        : (currentLang === 'hi')
        ? `₹${entities.amount} की बिक्री सफलतापूर्वक दर्ज हुई।`
        : `Sale of ₹${entities.amount} recorded successfully.`;
    } else if (intent === 'ADD_EXPENSE') {
      store.addExpense({
        amount: entities.amount,
        category: entities.category,
        notes: entities.item
      });
      spokenResponse = (currentLang === 'ta')
        ? `₹${entities.amount} செலவு பதிவு செய்யப்பட்டது.`
        : (currentLang === 'hi')
        ? `₹${entities.amount} का खर्च दर्ज हुआ।`
        : `Expense of ₹${entities.amount} recorded successfully.`;
    } else if (intent === 'ADD_UDHAAR_CREDIT') {
      const custName = entities.customer || 'Customer';
      store.adjustCustomerBalanceByName(custName, entities.amount);
      store.addSale({
        amount: entities.amount,
        item: `Credit - ${entities.item || 'Items'}`,
        paymentMode: 'credit',
        customer: custName
      });
      spokenResponse = (currentLang === 'ta')
        ? `${custName} கணக்கில் ₹${entities.amount} கடன் பற்று வைக்கப்பட்டது.`
        : (currentLang === 'hi')
        ? `${custName} के खाते में ₹${entities.amount} उधार दर्ज हुआ।`
        : `Added ₹${entities.amount} credit to ${custName}'s account.`;
    } else if (intent === 'RECEIVE_PAYMENT') {
      const custName = entities.customer || 'Customer';
      store.adjustCustomerBalanceByName(custName, -entities.amount);
      spokenResponse = (currentLang === 'ta')
        ? `${custName} அவர்களிடமிருந்து ₹${entities.amount} வரவு வைக்கப்பட்டது.`
        : (currentLang === 'hi')
        ? `${custName} से ₹${entities.amount} भुगतान प्राप्त हुआ।`
        : `Recorded ₹${entities.amount} payment received from ${custName}.`;
    }

    // Log to Voice History
    store.addVoiceLog({
      transcript: rawText,
      intent,
      extracted: entities,
      confidence,
      language,
      status: 'SUCCESS'
    });

    closeVoiceModal();
    renderAll();
    showToast(spokenResponse);

    // Speak aloud in user's preferred language
    if (store.state.settings.voiceFeedback && spokenResponse) {
      speech.speak(spokenResponse, t.locale, store.state.settings.voiceSpeed);
    }

    activePendingVoiceTransaction = null;
  }

  function handleSpeechError(err) {
    const t = TRANSLATIONS[currentLang];
    let msg = t.voice.notUnderstood;
    if (err === 'not-allowed' || err === 'NOT_SUPPORTED') {
      msg = t.voice.micBlocked;
    }
    document.getElementById('voiceStatusText').textContent = msg;
    showToast(msg, 'error');
  }

  function closeVoiceModal() {
    speech.stopListening();
    speech.stopSpeaking();
    document.getElementById('voiceModal')?.classList.remove('active');
    activePendingVoiceTransaction = null;
  }

  // 8. Attach Voice Trigger Buttons
  document.getElementById('heroMicBtn')?.addEventListener('click', openVoiceModalAndListen);
  document.getElementById('headerVoiceBtn')?.addEventListener('click', openVoiceModalAndListen);
  document.getElementById('mobileMicBtn')?.addEventListener('click', openVoiceModalAndListen);
  document.getElementById('salesVoiceAddBtn')?.addEventListener('click', openVoiceModalAndListen);
  document.getElementById('expensesVoiceAddBtn')?.addEventListener('click', openVoiceModalAndListen);
  document.getElementById('historyVoiceTestBtn')?.addEventListener('click', openVoiceModalAndListen);

  document.getElementById('closeVoiceModalBtn')?.addEventListener('click', closeVoiceModal);
  document.getElementById('btnCancelVoiceTransaction')?.addEventListener('click', closeVoiceModal);
  document.getElementById('btnConfirmVoiceTransaction')?.addEventListener('click', commitVoiceTransaction);
  document.getElementById('btnVoiceSpeakAgain')?.addEventListener('click', openVoiceModalAndListen);
  document.getElementById('btnVoiceReplayAnswer')?.addEventListener('click', () => {
    if (lastVoiceAnswerText) {
      const t = TRANSLATIONS[currentLang];
      speech.speak(lastVoiceAnswerText, t.locale, store.state.settings.voiceSpeed);
    }
  });

  // 9. Language Selection Modal (All 13 Languages)
  function setupLanguageModal() {
    const grid = document.getElementById('langModalGrid');
    const select = document.getElementById('settingLanguageSelect');
    if (!grid) return;

    grid.innerHTML = '';
    if (select) select.innerHTML = '';

    Object.values(TRANSLATIONS).forEach(lang => {
      // Modal Button
      const btn = document.createElement('button');
      btn.className = `lang-btn ${lang.code === currentLang ? 'active' : ''}`;
      btn.innerHTML = `
        <span class="native-script">${lang.nativeName}</span>
        <span class="english-name">${lang.name} (${lang.code.toUpperCase()})</span>
      `;
      btn.addEventListener('click', () => {
        applyLanguage(lang.code);
        document.getElementById('langModal')?.classList.remove('active');
      });
      grid.appendChild(btn);

      // Settings Select
      if (select) {
        const opt = document.createElement('option');
        opt.value = lang.code;
        opt.textContent = `${lang.nativeName} (${lang.name})`;
        if (lang.code === currentLang) opt.selected = true;
        select.appendChild(opt);
      }
    });
  }


  document.getElementById('openLangModalBtn')?.addEventListener('click', () => {
    setupLanguageModal();
    document.getElementById('langModal')?.classList.add('active');
  });
  document.getElementById('closeLangModalBtn')?.addEventListener('click', () => {
    document.getElementById('langModal')?.classList.remove('active');
  });

  // 10. Manual Forms Management
  // Add Sale Modal
  document.getElementById('dashAddSaleBtn')?.addEventListener('click', () => {
    document.getElementById('addSaleModal')?.classList.add('active');
  });
  document.getElementById('openAddSaleModalBtn')?.addEventListener('click', () => {
    document.getElementById('addSaleModal')?.classList.add('active');
  });
  document.getElementById('closeAddSaleModalBtn')?.addEventListener('click', () => {
    document.getElementById('addSaleModal')?.classList.remove('active');
  });
  document.getElementById('cancelAddSaleModalBtn')?.addEventListener('click', () => {
    document.getElementById('addSaleModal')?.classList.remove('active');
  });

  document.getElementById('addSaleForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('saleFormAmount').value);
    const item = document.getElementById('saleFormItem').value.trim() || 'General Sale';
    const customer = document.getElementById('saleFormCustomer').value.trim();
    const paymentMode = document.getElementById('saleFormPaymentMode').value;

    if (!amount || isNaN(amount)) return;

    store.addSale({ amount, item, customer, paymentMode });
    document.getElementById('addSaleModal')?.classList.remove('active');
    document.getElementById('addSaleForm').reset();
    renderAll();
    showToast(TRANSLATIONS[currentLang]?.toasts?.saleAdded ? TRANSLATIONS[currentLang].toasts.saleAdded.replace('{amount}', amount) : `₹${amount} sale recorded`);
  });

  // Add Expense Modal
  document.getElementById('openAddExpenseModalBtn')?.addEventListener('click', () => {
    document.getElementById('addExpenseModal')?.classList.add('active');
  });
  document.getElementById('closeAddExpenseModalBtn')?.addEventListener('click', () => {
    document.getElementById('addExpenseModal')?.classList.remove('active');
  });
  document.getElementById('cancelAddExpenseModalBtn')?.addEventListener('click', () => {
    document.getElementById('addExpenseModal')?.classList.remove('active');
  });

  document.getElementById('addExpenseForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('expFormAmount').value);
    const category = document.getElementById('expFormCategory').value;
    const notes = document.getElementById('expFormNotes').value.trim();

    if (!amount || isNaN(amount)) return;

    store.addExpense({ amount, category, notes });
    document.getElementById('addExpenseModal')?.classList.remove('active');
    document.getElementById('addExpenseForm').reset();
    renderAll();
    showToast(TRANSLATIONS[currentLang]?.toasts?.expenseAdded ? TRANSLATIONS[currentLang].toasts.expenseAdded.replace('{amount}', amount) : `₹${amount} expense recorded`);
  });

  // Add Customer Modal
  document.getElementById('openAddCustomerModalBtn')?.addEventListener('click', () => {
    document.getElementById('addCustomerModal')?.classList.add('active');
  });
  document.getElementById('closeAddCustomerModalBtn')?.addEventListener('click', () => {
    document.getElementById('addCustomerModal')?.classList.remove('active');
  });
  document.getElementById('cancelAddCustomerModalBtn')?.addEventListener('click', () => {
    document.getElementById('addCustomerModal')?.classList.remove('active');
  });

  document.getElementById('addCustomerForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('custFormName').value.trim();
    const phone = document.getElementById('custFormPhone').value.trim();
    const balance = parseFloat(document.getElementById('custFormBalance').value) || 0;

    if (!name) return;

    store.addCustomer({ name, phone, balance });
    document.getElementById('addCustomerModal')?.classList.remove('active');
    document.getElementById('addCustomerForm').reset();
    renderAll();
    showToast(TRANSLATIONS[currentLang]?.toasts?.customerAdded ? TRANSLATIONS[currentLang].toasts.customerAdded.replace('{name}', name) : `Customer ${name} added`);
  });

  // Settle / Adjust Udhaar Modal
  document.getElementById('closeSettleModalBtn')?.addEventListener('click', () => {
    document.getElementById('settleUdhaarModal')?.classList.remove('active');
  });
  document.getElementById('cancelSettleModalBtn')?.addEventListener('click', () => {
    document.getElementById('settleUdhaarModal')?.classList.remove('active');
  });

  document.getElementById('settleUdhaarForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const custId = document.getElementById('settleCustomerId').value;
    const actionType = document.getElementById('settleActionType').value;
    const amount = parseFloat(document.getElementById('settleAmountInput').value);

    if (!custId || isNaN(amount) || amount <= 0) return;

    const delta = actionType === 'GIVE' ? amount : -amount;
    const cust = store.adjustCustomerBalanceById(custId, delta);
    document.getElementById('settleUdhaarModal')?.classList.remove('active');
    document.getElementById('settleUdhaarForm').reset();
    renderAll();
    showToast(TRANSLATIONS[currentLang]?.toasts?.customerUpdated ? TRANSLATIONS[currentLang].toasts.customerUpdated.replace('{name}', cust ? cust.name : '') : `Account updated for ${cust ? cust.name : ''}`);
  });

  // Sales Search & Filter Pill Buttons
  document.getElementById('salesSearchInput')?.addEventListener('input', () => {
    renderSalesTable();
  });

  document.querySelectorAll('[data-filter-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeSalesFilter = btn.getAttribute('data-filter-mode');
      renderSalesTable();
    });
  });

  function renderVoiceHistoryTable() {
    const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ta;
    const tbody = document.getElementById('voiceHistoryTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    const logs = store.state.voiceLogs || [];
    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">${t.ui && t.ui.noVoiceLogs ? t.ui.noVoiceLogs : 'No voice logs yet'}</td></tr>`;
      return;
    }

    logs.forEach(log => {
      const tr = document.createElement('tr');
      const timeStr = new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const extractedStr = log.extracted ? Object.entries(log.extracted).map(([k, v]) => `${k}: ${v}`).join(', ') : '-';
      const conf = log.confidence || 95;
      const confColor = conf >= 90 ? 'var(--teal-600)' : (conf >= 75 ? 'var(--navy-700)' : 'var(--coral-500)');

      tr.innerHTML = `
        <td style="font-size:0.85rem; color:var(--text-muted);">${timeStr}</td>
        <td><span class="badge upi" style="text-transform:uppercase;">${log.language || currentLang}</span></td>
        <td><strong>"${escapeHtml(log.transcript)}"</strong></td>
        <td><span class="badge ${log.status === 'SUCCESS' ? 'cash' : (log.status === 'UNCERTAIN' ? 'debt' : 'upi')}">${escapeHtml(log.intent || 'GENERAL')}</span></td>
        <td style="font-size:0.85rem; color:var(--text-secondary); max-width:240px; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(extractedStr)}</td>
        <td style="font-weight:700; color:${confColor};">${conf}%</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Customer Search
  document.getElementById('customerSearchInput')?.addEventListener('input', () => {
    renderCustomersGrid();
  });

  // Settings Form Submit
  document.getElementById('settingsForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const shopName = document.getElementById('settingShopName').value.trim();
    const ownerName = document.getElementById('settingOwnerName').value.trim();
    const phone = document.getElementById('settingPhone').value.trim();
    const businessType = document.getElementById('settingBusinessType').value;
    const lang = document.getElementById('settingLanguageSelect').value;
    const voiceSpeed = parseFloat(document.getElementById('settingVoiceSpeed').value);
    const voiceFeedback = document.getElementById('settingVoiceFeedback').checked;

    store.updateSettings({
      shopName, ownerName, phone, businessType, language: lang, voiceSpeed, voiceFeedback
    });

    if (lang !== currentLang) {
      applyLanguage(lang);
    } else {
      renderAll();
    }
    showToast(TRANSLATIONS[currentLang]?.toasts?.settingsSaved || 'Settings saved successfully!');
  });

  // Voice Speed Slider label update
  document.getElementById('settingVoiceSpeed')?.addEventListener('input', (e) => {
    const val = e.target.value;
    const lbl = document.getElementById('voiceSpeedLabel');
    if (lbl) lbl.textContent = `${val}x`;
  });

  // Reset Demo Data
  document.getElementById('resetDemoDataBtn')?.addEventListener('click', () => {
    const t = TRANSLATIONS[currentLang];
    if (confirm(t.common.confirmDelete)) {
      store.reset();
      renderAll();
      showToast(TRANSLATIONS[currentLang]?.toasts?.dataReset || 'Sample data reset to default!');
    }
  });

  // Export / Print Report
  document.getElementById('exportReportBtn')?.addEventListener('click', () => {
    window.print();
  });

  // Toast Notification Helper
  function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 14 14"/></svg>
      <span>${escapeHtml(message)}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag] || tag));
  }

  // 11. Global App Bridge for Inline Event Handlers
  window.kuralApp = {
    deleteSale: (id) => {
      const t = TRANSLATIONS[currentLang];
      if (confirm(t.common.confirmDelete)) {
        store.deleteSale(id);
        renderAll();
        showToast(TRANSLATIONS[currentLang]?.toasts?.saleDeleted || 'Sale record deleted');
      }
    },
    deleteExpense: (id) => {
      const t = TRANSLATIONS[currentLang];
      if (confirm(t.common.confirmDelete)) {
        store.deleteExpense(id);
        renderAll();
        showToast(TRANSLATIONS[currentLang]?.toasts?.expenseDeleted || 'Expense record deleted');
      }
    },
    openSettleModal: (customerId, actionType) => {
      const cust = store.state.customers.find(c => c.id === customerId);
      if (!cust) return;
      const t = TRANSLATIONS[currentLang];

      document.getElementById('settleCustomerId').value = cust.id;
      document.getElementById('settleActionType').value = actionType;
      document.getElementById('settleCustomerNameText').textContent = cust.name;
      document.getElementById('settleCustomerCurrentBalanceText').textContent = `₹${(cust.balance || 0).toLocaleString('en-IN')}`;

      const titleEl = document.getElementById('settleModalTitle');
      const labelEl = document.getElementById('settleAmountLabel');
      const btnEl = document.getElementById('settleSubmitBtnText');

      if (actionType === 'GIVE') {
        if (titleEl) titleEl.textContent = `${t.customers.giveCredit} - ${cust.name}`;
        if (labelEl) labelEl.textContent = t.ui && t.ui.settleCreditLabel ? t.ui.settleCreditLabel : 'Credit Amount to Give (₹) *';
        if (btnEl) btnEl.textContent = t.ui && t.ui.settleAddCreditBtn ? t.ui.settleAddCreditBtn : 'Add Credit to Account';
      } else {
        if (titleEl) titleEl.textContent = `${t.customers.receivePayment} - ${cust.name}`;
        if (labelEl) labelEl.textContent = t.ui && t.ui.settlePaymentLabel ? t.ui.settlePaymentLabel : 'Received Payment Amount (₹) *';
        if (btnEl) btnEl.textContent = t.ui && t.ui.settleReceivePaymentBtn ? t.ui.settleReceivePaymentBtn : 'Record Received Payment';
      }

      document.getElementById('settleUdhaarModal')?.classList.add('active');
    },
    sendWhatsAppReminder: (customerId) => {
      const cust = store.state.customers.find(c => c.id === customerId);
      if (!cust || !cust.phone) return;
      const t = TRANSLATIONS[currentLang];
      const shopName = store.state.settings.shopName;
      const msg = advanced.generateReminderMessage(cust, 'polite', currentLang);

      // Clean phone number (add 91 if 10 digits)
      let phone = cust.phone.replace(/\D/g, '');
      if (phone.length === 10) phone = '91' + phone;

      const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank');
      showToast(TRANSLATIONS[currentLang]?.toasts?.whatsappSent || 'WhatsApp reminder sent!');
    },

    confirmAlert: (alertId) => {
      store.confirmAlert(alertId);
      showToast(TRANSLATIONS[currentLang]?.toasts?.alertConfirmed || 'Transaction verified and approved ✓');
      renderAlerts();
      renderDashboardAlertsBanner();
    },
    dismissAlert: (alertId) => {
      store.dismissAlert(alertId);
      showToast(TRANSLATIONS[currentLang]?.toasts?.alertDismissed || 'Alert dismissed');
      renderAlerts();
      renderDashboardAlertsBanner();
    }
  };

  // Setup Auth & Initial Run
  setupLanguageModal();
  setupAuthEvents();
  applyLanguage(currentLang);
  checkAuthState();
});
