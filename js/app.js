// KuralSync - Main Application Orchestrator
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Core Engines & Auth
  const auth = new KuralAuth();
  const store = new KuralStore(auth.getCurrentUser() ? auth.getCurrentUser().id : 'demo_user_1');
  const nlp = new KuralAIEngine();
  
  let currentLang = store.state.settings.language || 'ta';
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
    const t = TRANSLATIONS[langCode];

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
      const val = getNestedTranslation(t, key);
      if (val && typeof val === 'string') {
        el.textContent = val;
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
    renderShopInfo();
    renderPersonalizedDashboard();
    renderDashboardAlertsBanner();
    renderSalesTable();
    renderExpensesTable();
    renderCustomersGrid();
    renderVoiceHistoryTable();
    renderCharts();
    renderScannedBills();
    renderDailyClosing();
    renderCoach();
    renderAlerts();
  }

  const CAT_META = {
    retail_grocery: {
      id: 'retail_grocery',
      icon: '🏪',
      title: 'மளிகை & நுகர்பொருள் (Retail & Grocery)',
      badge: 'Retail',
      desc: 'உங்கள் சில்லறை வணிகத்தின் இன்றைய விற்பனை, சரக்கு இருப்பு மற்றும் வாடிக்கையாளர் கடன் கணக்குகள்:'
    },
    roadside_street: {
      id: 'roadside_street',
      icon: '☕',
      title: 'சாலையோர & தெரு வணிகம் (Roadside & Street)',
      badge: 'Street',
      desc: 'உங்கள் டீ கடை / தள்ளுவண்டி வணிகத்தின் அதிவேக 1-டேப் விற்பனை மற்றும் ரொக்கம்/UPI வசூல்கள்:'
    },
    market_wholesale: {
      id: 'market_wholesale',
      icon: '📦',
      title: 'சந்தை & மொத்த வியாபாரம் (Market & Wholesale)',
      badge: 'Wholesale',
      desc: 'உங்கள் மண்டி மற்றும் மொத்த ஆர்டர்கள், லாரி டிஸ்பாட்ச் மற்றும் சப்ளையர் கணக்குகள்:'
    },
    service_business: {
      id: 'service_business',
      icon: '🛠️',
      title: 'சேவை & பழுதுபார்ப்பு (Service Businesses)',
      badge: 'Service',
      desc: 'உங்கள் வாடிக்கையாளர் வேலை கார்டுகள், முன்பணம் மற்றும் பழுதுபார்ப்பு நிலவரம்:'
    }
  };

  function getCategoryMeta(catId) {
    return CAT_META[catId] || CAT_META.retail_grocery;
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
    const activeCat = store.getBusinessCategory();
    if (setType) setType.value = activeCat;
    if (setSpeed) setSpeed.value = s.voiceSpeed || 1.0;
    if (setFeedback) setFeedback.checked = s.voiceFeedback !== false;

    // Highlight active category in settings
    document.querySelectorAll('.settings-cat-card').forEach(card => {
      card.classList.toggle('active', card.getAttribute('data-set-cat') === activeCat);
    });
  }

  // Active POS Cart state for Retail & Grocery
  let activePosCart = [];

  // ================= 1. RETAIL POS DASHBOARD BUILDER =================
  function renderRetailPOSDashboard() {
    const m = store.getCategoryMetrics('retail_grocery');
    
    // 1. KPIs
    const elSales = document.getElementById('retailKpiSales');
    const elBills = document.getElementById('retailKpiBillCount');
    const elProfit = document.getElementById('retailKpiProfit');
    const elUdhaar = document.getElementById('retailKpiUdhaar');
    const elStock = document.getElementById('retailKpiLowStock');
    
    if (elSales) elSales.textContent = `₹${m.todaySales.toLocaleString('en-IN')}`;
    if (elBills) elBills.textContent = `${m.todaySalesCount} பில்கள் போடப்பட்டுள்ளன`;
    if (elProfit) elProfit.textContent = `₹${m.estimatedProfit.toLocaleString('en-IN')}`;
    if (elUdhaar) elUdhaar.textContent = `₹${m.pendingUdhaar.toLocaleString('en-IN')}`;
    if (elStock) elStock.textContent = `${m.lowStockCount} SKUs எச்சரிக்கை`;

    // 2. Customer select for Udhaar
    const custSel = document.getElementById('posCustomerSelect');
    if (custSel) {
      const customers = store.state.customers || [];
      custSel.innerHTML = `<option value="">நேரடி வாடிக்கையாளர் (Walk-in Customer)</option>` +
        customers.map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)} (பாக்கி: ₹${c.balance || 0})</option>`).join('');
    }

    // 3. Render Product Catalog Grid
    renderPosCatalogGrid('all');

    // 4. Render Active Cart
    renderPosCart();

    // 5. Render Inventory Table
    renderRetailInventoryTable();
  }

  function renderPosCatalogGrid(filterCategory = 'all') {
    const grid = document.getElementById('posProductsGrid');
    if (!grid) return;

    let items = store.state.inventory || [];
    if (filterCategory !== 'all') {
      items = items.filter(i => (i.category || '').toLowerCase().includes(filterCategory.toLowerCase()));
    }

    const searchVal = document.getElementById('posProductSearchInput')?.value.trim().toLowerCase();
    if (searchVal) {
      items = items.filter(i => (i.name || '').toLowerCase().includes(searchVal));
    }

    if (items.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:30px; color:#94A3B8;">பொருட்கள் எதுவும் கிடைக்கவில்லை</div>`;
      return;
    }

    grid.innerHTML = items.map(item => {
      const isLow = (item.stock || 0) <= (item.minStock || 5);
      const icon = item.category === 'grains' ? '🌾' : (item.category === 'oils' ? '🛢️' : (item.category === 'pulses' ? '🫘' : (item.category === 'spices' ? '🌶️' : '📦')));
      return `
        <div class="pos-prod-card" data-prod-id="${item.id}">
          <div class="pos-prod-top">
            <span class="pos-prod-badge">${icon}</span>
            <span class="pos-stock-tag ${isLow ? 'low-stock' : 'in-stock'}">${item.stock} ${item.unit}</span>
          </div>
          <div class="pos-prod-name">${escapeHtml(item.name)}</div>
          <div class="pos-prod-unit">விலை / ${item.unit}</div>
          <div class="pos-prod-bottom">
            <span class="pos-prod-price">₹${item.sellingPrice}</span>
            <button type="button" class="pos-btn-add" onclick="window.kuralApp.posAddToCart('${item.id}')">+ பில்லில் சேர்</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderPosCart() {
    const list = document.getElementById('posCartItemsList');
    const elCount = document.getElementById('posCartItemCount');
    const elSub = document.getElementById('posCartSubtotal');
    const elNet = document.getElementById('posCartNetAmount');
    if (!list) return;

    if (activePosCart.length === 0) {
      list.innerHTML = `
        <div class="pos-cart-empty">
          <div class="empty-cart-icon">🛒</div>
          <p>பொருட்களை பில்லில் சேர்க்க இடப்பக்க அட்டவணையில் கிளிக் செய்யவும்</p>
        </div>
      `;
      if (elCount) elCount.textContent = '0';
      if (elSub) elSub.textContent = '₹0.00';
      if (elNet) elNet.textContent = '₹0.00';
      return;
    }

    let subtotal = 0;
    let totalQty = 0;

    list.innerHTML = activePosCart.map((ci, idx) => {
      const itemTotal = ci.price * ci.qty;
      subtotal += itemTotal;
      totalQty += ci.qty;

      return `
        <div class="pos-cart-item">
          <div class="pos-ci-left">
            <div class="pos-ci-name">${escapeHtml(ci.name)}</div>
            <div class="pos-ci-rate">₹${ci.price} × ${ci.qty} ${ci.unit}</div>
          </div>
          <div class="pos-ci-qty-ctrls">
            <button type="button" class="pos-qty-btn" onclick="window.kuralApp.posCartQty(${idx}, -1)">-</button>
            <span class="pos-qty-val">${ci.qty}</span>
            <button type="button" class="pos-qty-btn" onclick="window.kuralApp.posCartQty(${idx}, 1)">+</button>
          </div>
          <div class="pos-ci-total">₹${itemTotal.toLocaleString('en-IN')}</div>
        </div>
      `;
    }).join('');

    if (elCount) elCount.textContent = `${totalQty} (${activePosCart.length} SKUs)`;
    if (elSub) elSub.textContent = `₹${subtotal.toLocaleString('en-IN')}`;
    if (elNet) elNet.textContent = `₹${subtotal.toLocaleString('en-IN')}`;
  }

  function renderRetailInventoryTable() {
    const tbody = document.getElementById('retailInventoryTableBody');
    if (!tbody) return;

    const inv = store.state.inventory || [];
    tbody.innerHTML = inv.map(item => {
      const isLow = (item.stock || 0) <= (item.minStock || 5);
      return `
        <tr>
          <td><strong>${escapeHtml(item.name)}</strong></td>
          <td><span class="badge clear">${escapeHtml(item.category)}</span></td>
          <td>${item.unit}</td>
          <td style="font-weight:900; color:${isLow ? 'var(--coral-500)' : 'var(--navy-900)'};">
            ${item.stock} ${item.unit} ${isLow ? '<span style="color:var(--coral-500); font-size:0.75rem;">(குறைவு)</span>' : ''}
          </td>
          <td style="font-weight:800; color:var(--teal-600);">₹${item.sellingPrice}</td>
          <td style="color:#64748B;">₹${item.purchasePrice || '-'}</td>
          <td style="font-size:0.8rem; color:var(--text-secondary);">${escapeHtml(item.supplier || 'Local Mills')}</td>
          <td>
            <button class="action-btn secondary small" onclick="window.kuralApp.restockItem('${item.id}', 10)">+10 சேர்</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ================= 2. ROADSIDE STREET COCKPIT BUILDER =================
  function renderStreetCounterDashboard() {
    const m = store.getCategoryMetrics('roadside_street');

    // 1. Giant Ticker
    const elGiant = document.getElementById('streetGiantSales');
    const elCash = document.getElementById('streetSplitCash');
    const elUpi = document.getElementById('streetSplitUpi');
    const elProfit = document.getElementById('streetSplitProfit');

    if (elGiant) elGiant.textContent = m.todaySales.toLocaleString('en-IN');
    if (elCash) elCash.textContent = `₹${m.cashCollected.toLocaleString('en-IN')}`;
    if (elUpi) elUpi.textContent = `₹${m.upiCollections.toLocaleString('en-IN')}`;
    if (elProfit) elProfit.textContent = `₹${m.estimatedProfit.toLocaleString('en-IN')}`;

    // 2. Menu Item Tiles Grid
    const menuGrid = document.getElementById('streetMenuTilesGrid');
    if (menuGrid) {
      const items = store.state.menuItems || [];
      menuGrid.innerHTML = items.map(item => `
        <button type="button" class="street-menu-tile-btn" onclick="window.kuralApp.triggerStreetMenuItemSale('${escapeHtml(item.name)}', ${item.price})">
          <div>
            <span class="street-menu-title">${escapeHtml(item.name)}</span>
            <span class="street-menu-price">₹${item.price}</span>
          </div>
          <span class="street-tile-plus">+1</span>
        </button>
      `).join('');
    }

    // 3. Live Stream of Today's Sales
    renderStreetLiveStream();
  }

  function renderStreetLiveStream() {
    const stream = document.getElementById('streetStreamList');
    if (!stream) return;

    const sales = (store.state.sales || []).slice(0, 8);
    if (sales.length === 0) {
      stream.innerHTML = `<div style="text-align:center; padding:20px; color:#94A3B8;">இன்னும் விற்பனைகள் பதிவாகவில்லை. மேலேயுள்ள பட்டனை கிளிக் செய்யவும்.</div>`;
      return;
    }

    stream.innerHTML = sales.map(s => {
      const timeStr = new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `
        <div class="street-stream-item">
          <div>
            <span class="street-si-time">${timeStr}</span> · 
            <strong class="street-si-name">${escapeHtml(s.item || 'உடனடி கவுண்டர் விற்பனை')}</strong>
          </div>
          <div style="display:flex; align-items:center; gap:12px;">
            <span class="street-si-mode ${s.paymentMode === 'upi' ? 'upi' : 'cash'}">${s.paymentMode || 'CASH'}</span>
            <span class="street-si-amt">₹${s.amount.toLocaleString('en-IN')}</span>
            <button type="button" class="pos-btn-clear" onclick="window.kuralApp.undoSale('${s.id}')" title="Undo">அழி ↩</button>
          </div>
        </div>
      `;
    }).join('');
  }

  // ================= 3. WHOLESALE MANDI ERP BUILDER =================
  function renderWholesaleERPDashboard() {
    const m = store.getCategoryMetrics('market_wholesale');

    // 1. Mandi Enterprise Ticker
    const elTurnover = document.getElementById('wsKpiTurnover');
    const elVol = document.getElementById('wsKpiVolume');
    const elRec = document.getElementById('wsKpiReceivables');
    const elPay = document.getElementById('wsKpiPayables');
    const elDisp = document.getElementById('wsKpiDispatches');

    if (elTurnover) elTurnover.textContent = `₹${m.todaySales.toLocaleString('en-IN')}`;
    if (elVol) elVol.textContent = `${m.totalBags} Bags / Crates`;
    if (elRec) elRec.textContent = `₹${m.pendingUdhaar.toLocaleString('en-IN')}`;
    if (elPay) elPay.textContent = `₹${m.supplierDues.toLocaleString('en-IN')}`;
    if (elDisp) elDisp.textContent = `${m.activeDispatches} லாரிகள் வழியில்`;

    // 2. Active Bulk Orders Table
    const tbody = document.getElementById('wsOrdersTableBody');
    if (tbody) {
      const orders = store.state.wholesaleOrders || [];
      tbody.innerHTML = orders.map(o => `
        <tr>
          <td><strong style="font-family:monospace; color:#2563EB;">#${escapeHtml(o.id)}</strong></td>
          <td><strong>${escapeHtml(o.partyName)}</strong></td>
          <td>${escapeHtml(o.item)}</td>
          <td><span class="badge clear" style="font-weight:800;">${o.qty} ${o.unit}</span></td>
          <td>₹${o.rate || 0}</td>
          <td style="font-weight:900; color:var(--teal-600);">₹${(o.totalAmount || 0).toLocaleString('en-IN')}</td>
          <td>
            <div>முன்பணம்: <strong>₹${o.advance || 0}</strong></div>
            <div style="font-size:0.75rem; color:${o.balance > 0 ? '#DC2626' : '#16A34A'};">பாக்கி: ₹${o.balance || 0}</div>
          </td>
          <td><span style="font-family:monospace; font-weight:700; background:#F1F5F9; padding:2px 6px; border-radius:4px;">${escapeHtml(o.vehicleNo || 'TN-45-AQ-2910')}</span></td>
          <td>
            <select class="form-select" style="padding:4px 8px; font-size:0.75rem; border-radius:6px; font-weight:700;" onchange="window.kuralApp.changeWholesaleStatus('${o.id}', this.value)">
              <option value="In Transit" ${o.dispatchStatus === 'In Transit' ? 'selected' : ''}>🚚 வழியில் (In Transit)</option>
              <option value="Pending Dispatch" ${o.dispatchStatus === 'Pending Dispatch' ? 'selected' : ''}>⏳ தயார் (Pending)</option>
              <option value="Delivered" ${o.dispatchStatus === 'Delivered' ? 'selected' : ''}>✅ டெலிவரி (Delivered)</option>
            </select>
          </td>
          <td>
            <button class="action-btn secondary small" onclick="alert('ஆர்டர் #${o.id} லாரி பில் அச்சிடப்பட்டது')">பில் 🖨️</button>
          </td>
        </tr>
      `).join('');
    }

    // 3. Mandi Daily Rates List
    const ratesList = document.getElementById('wsMandiRatesList');
    if (ratesList) {
      const commodities = [
        { name: 'பெல்லாரி வெங்காயம் (Onion)', stock: '180 மூட்டைகள்', rate: '₹2,400', unit: '50kg மூட்டை', change: '+₹40 ▲' },
        { name: 'தக்காளி நாட்டு ரகம் (Tomato)', stock: '95 கூடைகள்', rate: '₹680', unit: '25kg கூடை', change: '-₹20 ▼' },
        { name: 'ஷிம்லா ஆப்பிள் (Apple)', stock: '45 பெட்டிகள்', rate: '₹1,950', unit: '20kg பெட்டி', change: '+₹100 ▲' },
        { name: 'சோனா மசூரி அரிசி (Rice)', stock: '320 மூட்டைகள்', rate: '₹3,400', unit: '75kg மூட்டை', change: 'நிலையானது' },
        { name: 'ஆக்ரா உருளைக்கிழங்கு (Potato)', stock: '140 மூட்டைகள்', rate: '₹1,450', unit: '50kg மூட்டை', change: '+₹15 ▲' }
      ];

      ratesList.innerHTML = commodities.map(c => `
        <div class="mandi-rate-card">
          <div>
            <div class="mandi-rc-name">${c.name}</div>
            <div class="mandi-rc-stock">இருப்பு: ${c.stock}</div>
          </div>
          <div style="text-align:right;">
            <div class="mandi-rc-rate">${c.rate}</div>
            <div class="mandi-rc-unit">அலகு: ${c.unit} <span style="color:#16A34A; font-weight:800;">${c.change}</span></div>
          </div>
        </div>
      `).join('');
    }

    // 4. Mandi Transporter Ledger Summary
    const ledgerGrid = document.getElementById('wsLedgerGrid');
    if (ledgerGrid) {
      ledgerGrid.innerHTML = `
        <div class="mandi-ledger-card">
          <div class="mandi-ledger-title">🚚 லாரி டிரான்ஸ்போர்ட் வாடகை</div>
          <div style="font-size:1.2rem; font-weight:900; color:var(--navy-900);">₹14,500 கொடுக்கப்பட்டது</div>
          <p style="font-size:0.75rem; color:#64748B; margin:4px 0 0;">சேலம் & மதுரை ரூட் லாரிகள்</p>
        </div>
        <div class="mandi-ledger-card">
          <div class="mandi-ledger-title">🌾 சப்ளையர்/விவசாயி கமிஷன்</div>
          <div style="font-size:1.2rem; font-weight:900; color:var(--coral-600);">₹18,500 பாக்கி உள்ளது</div>
          <p style="font-size:0.75rem; color:#64748B; margin:4px 0 0;">3 விவசாய கூட்டமைப்புகள்</p>
        </div>
        <div class="mandi-ledger-card">
          <div class="mandi-ledger-title">📦 கூலி & லோடிங் செலவுகள்</div>
          <div style="font-size:1.2rem; font-weight:900; color:var(--teal-600);">₹3,200 இன்று தீர்க்கப்பட்டது</div>
          <p style="font-size:0.75rem; color:#64748B; margin:4px 0 0;">மண்டி தொழிலாளர்கள் 8 பேர்</p>
        </div>
      `;
    }
  }

  // ================= 4. SERVICE CRM & KANBAN BUILDER =================
  function renderServiceCRMDashboard() {
    const m = store.getCategoryMetrics('service_business');

    // 1. Service KPIs
    const elRev = document.getElementById('srvKpiRevenue');
    const elAct = document.getElementById('srvKpiActive');
    const elReady = document.getElementById('srvKpiReady');
    const elAdv = document.getElementById('srvKpiAdvance');
    const elBal = document.getElementById('srvKpiBalance');

    if (elRev) elRev.textContent = `₹${m.todaySales.toLocaleString('en-IN')}`;
    if (elAct) elAct.textContent = `${m.activeOrders} பணிகள்`;
    if (elReady) elReady.textContent = `${m.completedToday} சேவைகள்`;
    if (elAdv) elAdv.textContent = `₹${m.totalAdvances.toLocaleString('en-IN')}`;
    if (elBal) elBal.textContent = `₹${m.totalBalances.toLocaleString('en-IN')}`;

    // 2. 4-Stage Kanban Pipeline
    const orders = store.state.serviceOrders || [];

    const colReceived = document.getElementById('srvColReceived');
    const colProgress = document.getElementById('srvColProgress');
    const colReady = document.getElementById('srvColReady');
    const colDelivered = document.getElementById('srvColDelivered');

    const listReceived = orders.filter(o => o.status === 'Received');
    const listProgress = orders.filter(o => o.status === 'In Progress');
    const listReady = orders.filter(o => o.status === 'Ready');
    const listDelivered = orders.filter(o => o.status === 'Delivered');

    document.getElementById('srvCountReceived').textContent = listReceived.length;
    document.getElementById('srvCountProgress').textContent = listProgress.length;
    document.getElementById('srvCountReady').textContent = listReady.length;
    document.getElementById('srvCountDelivered').textContent = listDelivered.length;

    const renderKanbanCard = (o, nextStage = null, actionLabel = 'நகர்த்து ➔') => `
      <div class="service-job-card-kanban">
        <div class="sjk-top">
          <span class="sjk-id">#${escapeHtml(o.id)}</span>
          <span class="sjk-date-badge">டெலிவரி: ${new Date(o.expectedDate || Date.now()).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
        </div>
        <div class="sjk-customer">${escapeHtml(o.customerName)}</div>
        <div class="sjk-service">🧵 ${escapeHtml(o.serviceType)}</div>
        <div class="sjk-money-row">
          <span>கட்டணம்: <strong>₹${o.charge}</strong></span>
          <span>முன்பணம்: <strong style="color:#059669;">₹${o.advance}</strong></span>
          <span class="sjk-balance-due">பாக்கி: ₹${o.balance}</span>
        </div>
        ${nextStage ? `
          <div class="sjk-actions">
            <button type="button" class="sjk-btn-advance" onclick="window.kuralApp.changeServiceStatus('${o.id}', '${nextStage}')">${actionLabel}</button>
          </div>
        ` : (o.status === 'Ready' ? `
          <div class="sjk-actions">
            <button type="button" class="sjk-btn-advance" style="background:var(--teal-500); color:var(--navy-950); font-weight:900;" onclick="window.kuralApp.deliverServiceJob('${o.id}')">📦 டெலிவரி & வசூலி</button>
          </div>
        ` : `
          <div style="font-size:0.75rem; color:#059669; font-weight:800; text-align:center;">வாடிக்கையாளரிடம் வழங்கப்பட்டது ✓</div>
        `)}
      </div>
    `;

    if (colReceived) colReceived.innerHTML = listReceived.map(o => renderKanbanCard(o, 'In Progress', 'பணி தொடங்குக ➔')).join('') || '<div style="padding:20px; text-align:center; color:#94A3B8; font-size:0.8rem;">புதிய ஆர்டர்கள் இல்லை</div>';
    if (colProgress) colProgress.innerHTML = listProgress.map(o => renderKanbanCard(o, 'Ready', 'வேலை முடிந்தது ✅')).join('') || '<div style="padding:20px; text-align:center; color:#94A3B8; font-size:0.8rem;">பணியில் இல்லை</div>';
    if (colReady) colReady.innerHTML = listReady.map(o => renderKanbanCard(o, null, '')).join('') || '<div style="padding:20px; text-align:center; color:#94A3B8; font-size:0.8rem;">டெலிவரிக்கு தயாரானவை இல்லை</div>';
    if (colDelivered) colDelivered.innerHTML = listDelivered.map(o => renderKanbanCard(o, null, '')).join('') || '<div style="padding:20px; text-align:center; color:#94A3B8; font-size:0.8rem;">வழங்கப்பட்டவை இல்லை</div>';

    // 3. 48-Hour Delivery Timeline
    const timeline = document.getElementById('srvTimelineCards');
    if (timeline) {
      const upcoming = orders.filter(o => o.status !== 'Delivered');
      timeline.innerHTML = upcoming.map(o => `
        <div class="timeline-card-item">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <strong style="color:var(--navy-900);">${escapeHtml(o.customerName)}</strong>
            <span style="font-size:0.72rem; font-weight:800; color:#2563EB;">${escapeHtml(o.phone || '-')}</span>
          </div>
          <div style="font-size:0.82rem; color:#475569; margin-bottom:6px;">${escapeHtml(o.serviceType)}</div>
          <div style="display:flex; justify-content:space-between; font-size:0.78rem;">
            <span>வாக்களித்த தேதி: <strong>${new Date(o.expectedDate || Date.now()).toLocaleDateString()}</strong></span>
            <span style="color:#DC2626; font-weight:800;">பாக்கி: ₹${o.balance}</span>
          </div>
        </div>
      `).join('') || '<div style="color:#94A3B8; font-size:0.85rem;">அடுத்த 48 மணிநேரத்திற்கு டெலிவரி பணிகள் இல்லை</div>';
    }
  }

  // Unified Dashboard Orchestrator
  function renderPersonalizedDashboard() {
    const cat = store.getBusinessCategory();
    
    // Set category styling class on body
    document.body.className = `cat-${cat}`;

    // Hide all 4 category experiences
    ['dashExpRetail', 'dashExpStreet', 'dashExpWholesale', 'dashExpService'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.remove('active');
      if (el) el.style.display = 'none';
    });

    // Show only the selected category experience
    const catMap = {
      retail_grocery: 'dashExpRetail',
      roadside_street: 'dashExpStreet',
      market_wholesale: 'dashExpWholesale',
      service_business: 'dashExpService'
    };

    const targetId = catMap[cat] || 'dashExpRetail';
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.classList.add('active');
      targetEl.style.display = 'block';
    }

    // Call specialized category renderer
    if (cat === 'roadside_street') {
      renderStreetCounterDashboard();
    } else if (cat === 'market_wholesale') {
      renderWholesaleERPDashboard();
    } else if (cat === 'service_business') {
      renderServiceCRMDashboard();
    } else {
      renderRetailPOSDashboard();
    }

    // Adapt Sidebar Navigation labels per category persona
    const navLabels = {
      retail_grocery: {
        dashboard: '🏪 POS கவுண்டர் (POS)',
        sales: '🛒 சில்லறை விற்பனை',
        expenses: '💸 கடை செலவுகள்',
        customers: '👥 கிரானா खाता (Udhaar)',
        scanner: '📷 பில் & பார்கோடு (OCR)'
      },
      roadside_street: {
        dashboard: '⚡ 1-டேப் கவுண்டர் (Cockpit)',
        sales: '💰 ரொக்கம் & UPI வசூல்',
        expenses: '🥛 பால் & மூலப்பொருள்',
        customers: '📝 வாடிக்கையாளர் கடன்',
        closing: '🌙 அன்றாட கல்லா முடிவு'
      },
      market_wholesale: {
        dashboard: '📦 மண்டி டெர்மினல் (ERP)',
        sales: '🚛 மொத்த ஆர்டர்கள் (Bulk)',
        expenses: '🚚 லாரி & கூலி செலவு',
        customers: '📑 வியாபாரி கணக்கு (Khata)',
        closing: '⚖️ மண்டி இருப்பு முடிவு'
      },
      service_business: {
        dashboard: '🛠️ வேலை போர்டு (Kanban)',
        sales: '🧵 பணி முன்பணம் & வசூல்',
        expenses: '✂️ உதிரிபாகங்கள் செலவு',
        customers: '👤 வாடிக்கையாளர் டைரி',
        closing: '📋 தினசரி வேலை முடிவு'
      }
    };

    const curLabels = navLabels[cat] || navLabels.retail_grocery;
    Object.keys(curLabels).forEach(viewKey => {
      const btnSpan = document.querySelector(`.sidebar-nav .nav-item[data-view="${viewKey}"] span`);
      if (btnSpan) btnSpan.textContent = curLabels[viewKey];
    });

    // Render Recent Transactions (used in common views)
    renderRecentTransactions();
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
              <div class="cust-phone">${c.phone ? '📞 ' + escapeHtml(c.phone) : 'தொலைபேசி எண் இல்லை'}</div>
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
    if (activeAlerts.length > 0) {
      banner.style.display = 'flex';
      const count = activeAlerts.length;
      document.getElementById('dashAlertTitle').textContent = `கவனிக்கவும்: ${count} அசாதாரண பரிவர்த்தனைகள் கண்டறியப்பட்டுள்ளன`;
      document.getElementById('dashAlertSubtitle').textContent = activeAlerts[0].description;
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
        <div style="font-size:0.8rem; color:var(--text-secondary);">${sample.items.length} பொருட்கள் • ₹${sample.totalAmount.toLocaleString('en-IN')}</div>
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
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">இதுவரை ஸ்கேன் செய்யப்பட்ட பில்கள் இல்லை</td></tr>`;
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
    drawReceiptOnCanvas(sample.merchantName, sample.items, sample.totalAmount);
    showToast('AI பில் ஸ்கேன் செய்யப்படுகிறது...');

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
      showToast('விவரங்கள் பிரித்தெடுக்கப்பட்டன! சரிபார்த்து சேமிக்கவும்.');
    }, 600);
  }

  function simulateScanCustomImage(imgData, fileName) {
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

    showToast('படத்திலிருந்து AI தகவல்களைப் படிக்கிறது...');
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
      showToast('பில் விவரங்கள் பிரித்தெடுக்கப்பட்டன!');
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
        showToast('குரலில் கணக்கு சுருக்கம் வாசிக்கப்படுகிறது...');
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
        showToast('இன்றைய கணக்கு முடிவு வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!');
        renderDailyClosing();
      });
    }

    // Populate past closings table
    const tbody = document.getElementById('closingHistoryTableBody');
    if (tbody) {
      tbody.innerHTML = '';
      const list = store.state.dailyClosings || [];
      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color:var(--text-muted);">முந்தைய கணக்கு முடிவு பதிவுகள் எதுவும் இல்லை</td></tr>`;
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
      const hasVisited = localStorage.getItem('kuralsync_visited');
      if (!hasVisited) {
        showAuthCard('authWelcomeCard');
      } else {
        showAuthCard('authLoginCard');
      }
      const authLangSelect = document.getElementById('authLanguageSelect');
      if (authLangSelect) authLangSelect.value = currentLang;
      return;
    }

    const user = auth.getCurrentUser();
    if (!user.onboarded) {
      authWrapper.style.display = 'flex';
      appContainer.style.display = 'none';
      showAuthCard('authCategoryCard');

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
    const cards = ['authWelcomeCard', 'authLoginCard', 'authSignupCard', 'authOtpCard', 'authForgotCard', 'authCategoryCard', 'authOnboardingCard'];
    cards.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = id === cardId ? 'block' : 'none';
    });
    ['loginAlertBox', 'signupAlertBox', 'otpAlertBox', 'forgotAlertBox', 'categoryAlertBox', 'onboardingAlertBox'].forEach(id => {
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

    // Welcome Card CTAs
    document.getElementById('btnWelcomeGetStarted')?.addEventListener('click', () => {
      localStorage.setItem('kuralsync_visited', 'true');
      showAuthCard('authSignupCard');
    });
    document.getElementById('btnWelcomeGoToLogin')?.addEventListener('click', () => {
      localStorage.setItem('kuralsync_visited', 'true');
      showAuthCard('authLoginCard');
    });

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
      showToast('மாதிரி கணக்கு விவரங்கள் நிரப்பப்பட்டன! (Click Sign In)');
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
        showToast('வெற்றிகரமாக உள்நுழைந்தீர்கள்! வருக KuralSync-க்கு.');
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
        showToast('கைபேசி சரிபார்ப்பு முடிந்தது! வணிகத்தை அமைப்போம்.');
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
        showToast('கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது! உள்நுழையவும்.');
        showAuthCard('authLoginCard');
      } else {
        const errMsg = res.error === 'INVALID_OTP' ? t().errors.invalidOtp : t().errors.passwordTooShort;
        showAuthAlert('forgotAlertBox', errMsg);
      }
    });

    // 1. Category Selection in Onboarding (Step 1)
    document.querySelectorAll('#authCategoryCard .category-choice-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#authCategoryCard .category-choice-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const cat = card.getAttribute('data-category');
        const hiddenInp = document.getElementById('onboardSelectedCategory');
        if (hiddenInp) hiddenInp.value = cat;
      });
    });

    document.getElementById('btnContinueCategory')?.addEventListener('click', () => {
      const activeCard = document.querySelector('#authCategoryCard .category-choice-card.active');
      const cat = (activeCard && activeCard.getAttribute('data-category')) || 'retail_grocery';
      const hiddenInp = document.getElementById('onboardSelectedCategory');
      if (hiddenInp) hiddenInp.value = cat;

      const meta = getCategoryMeta(cat);
      const nameDisp = document.getElementById('onboardCategoryName');
      if (nameDisp) {
        nameDisp.textContent = `${meta.badge} ${meta.title} (${meta.titleEn})`;
      }

      showAuthCard('authOnboardingCard');
    });

    document.getElementById('btnChangeSelectedCategory')?.addEventListener('click', () => {
      showAuthCard('authCategoryCard');
    });

    // 2. Business Profile Onboarding (Step 2)
    document.getElementById('formOnboarding')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const shopName = document.getElementById('onboardShopName')?.value.trim();
      const businessCategory = document.getElementById('onboardSelectedCategory')?.value || 'retail_grocery';
      const ownerName = document.getElementById('onboardOwnerName')?.value.trim();
      const city = document.getElementById('onboardCity')?.value.trim();
      const language = document.getElementById('onboardLanguage')?.value || currentLang;

      const res = await auth.completeOnboarding({
        shopName,
        businessCategory,
        businessType: businessCategory,
        ownerName,
        language,
        city
      });
      if (res.success) {
        store.setBusinessCategory(businessCategory);
        store.updateSettings({
          shopName,
          ownerName,
          businessType: businessCategory,
          businessCategory,
          language
        });
        showToast('வணிகக் கணக்கு அமைக்கப்பட்டது! வரவேற்போம் KuralSync.');
        checkAuthState();
      } else {
        showAuthAlert('onboardingAlertBox', 'Please fill all required fields');
      }
    });

    // 3. Category Switcher Modal
    const openSwitchCatModal = () => {
      const activeCat = store.getBusinessCategory();
      document.querySelectorAll('#modalSwitchCategory .category-choice-card').forEach(card => {
        card.classList.toggle('active', card.getAttribute('data-switch-cat') === activeCat);
      });
      document.getElementById('modalSwitchCategory')?.classList.add('active');
    };

    document.getElementById('headerCategoryPill')?.addEventListener('click', openSwitchCatModal);
    document.getElementById('dashSwitchCategoryBtn')?.addEventListener('click', openSwitchCatModal);

    document.querySelectorAll('#modalSwitchCategory .category-choice-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#modalSwitchCategory .category-choice-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
      });
    });

    const closeSwitchCatModal = () => {
      document.getElementById('modalSwitchCategory')?.classList.remove('active');
    };
    document.getElementById('closeSwitchCatModalBtn')?.addEventListener('click', closeSwitchCatModal);
    document.getElementById('cancelSwitchCatBtn')?.addEventListener('click', closeSwitchCatModal);

    document.getElementById('btnConfirmSwitchCategory')?.addEventListener('click', () => {
      const activeCard = document.querySelector('#modalSwitchCategory .category-choice-card.active');
      if (activeCard) {
        const newCat = activeCard.getAttribute('data-switch-cat');
        store.setBusinessCategory(newCat);
        auth.updateUserCategory(newCat);
        closeSwitchCatModal();
        renderAll();
        const meta = getCategoryMeta(newCat);
        showToast(`${meta.badge} ${meta.title} பயன்முறைக்கு வெற்றிகரமாக மாற்றப்பட்டது!`);
      }
    });

    // 4. Settings Category Selection Grid
    document.querySelectorAll('.settings-cat-card').forEach(card => {
      card.addEventListener('click', () => {
        const cat = card.getAttribute('data-set-cat');
        document.querySelectorAll('.settings-cat-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const typeInp = document.getElementById('settingBusinessType');
        if (typeInp) typeInp.value = cat;
        store.setBusinessCategory(cat);
        auth.updateUserCategory(cat);
        renderPersonalizedDashboard();
        renderShopInfo();
        const meta = getCategoryMeta(cat);
        showToast(`${meta.badge} ${meta.title} தேர்வு செய்யப்பட்டது`);
      });
    });

    // 5. Category-Specific Action Modals & Forms
    // A. Retail: Add Product
    document.getElementById('btnQuickAddProduct')?.addEventListener('click', () => {
      document.getElementById('modalAddProduct')?.classList.add('active');
    });
    document.getElementById('closeAddProductModalBtn')?.addEventListener('click', () => {
      document.getElementById('modalAddProduct')?.classList.remove('active');
    });
    document.getElementById('cancelAddProductBtn')?.addEventListener('click', () => {
      document.getElementById('modalAddProduct')?.classList.remove('active');
    });
    document.getElementById('formAddProduct')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('prodName')?.value.trim();
      const category = document.getElementById('prodCategory')?.value;
      const unit = document.getElementById('prodUnit')?.value;
      const stock = parseFloat(document.getElementById('prodStock')?.value) || 0;
      const minStock = parseFloat(document.getElementById('prodMinStock')?.value) || 0;
      const sellingPrice = parseFloat(document.getElementById('prodSellingPrice')?.value) || 0;
      const purchasePrice = parseFloat(document.getElementById('prodPurchasePrice')?.value) || 0;
      const supplier = document.getElementById('prodSupplier')?.value.trim();

      store.addInventoryItem({
        name, category, unit, stock, minStock, sellingPrice, purchasePrice, supplier
      });

      document.getElementById('modalAddProduct')?.classList.remove('active');
      document.getElementById('formAddProduct')?.reset();
      renderPersonalizedDashboard();
      showToast(`'${name}' சரக்கு கையிருப்பில் சேர்க்கப்பட்டது ✓`);
    });

    // B. Wholesale: Bulk Order
    document.getElementById('btnQuickBulkOrder')?.addEventListener('click', () => {
      document.getElementById('modalAddWholesaleOrder')?.classList.add('active');
    });
    document.getElementById('closeAddWholesaleModalBtn')?.addEventListener('click', () => {
      document.getElementById('modalAddWholesaleOrder')?.classList.remove('active');
    });
    document.getElementById('cancelAddWholesaleBtn')?.addEventListener('click', () => {
      document.getElementById('modalAddWholesaleOrder')?.classList.remove('active');
    });
    document.getElementById('formAddWholesaleOrder')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const party = document.getElementById('wsPartyName')?.value.trim();
      const item = document.getElementById('wsItemName')?.value.trim();
      const qty = parseFloat(document.getElementById('wsQty')?.value) || 0;
      const unit = document.getElementById('wsUnit')?.value;
      const rate = parseFloat(document.getElementById('wsRate')?.value) || 0;
      const advance = parseFloat(document.getElementById('wsAdvance')?.value) || 0;
      const vehicleNo = document.getElementById('wsVehicleNo')?.value.trim();
      const dispatchStatus = document.getElementById('wsDispatchStatus')?.value || 'In Transit';

      store.addWholesaleOrder({
        party, item, qty, unit, rate, advance, vehicleNo, dispatchStatus
      });

      document.getElementById('modalAddWholesaleOrder')?.classList.remove('active');
      document.getElementById('formAddWholesaleOrder')?.reset();
      renderPersonalizedDashboard();
      showToast(`மொத்த ஆர்டர் (${party} - ${qty} ${unit}) பதிவு செய்யப்பட்டது ✓`);
    });

    // C. Service: Customer Order Card
    document.getElementById('btnQuickCustomerOrder')?.addEventListener('click', () => {
      const expDateInput = document.getElementById('srvExpectedDate');
      if (expDateInput && !expDateInput.value) {
        expDateInput.value = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
      }
      document.getElementById('modalAddServiceOrder')?.classList.add('active');
    });
    document.getElementById('closeAddServiceModalBtn')?.addEventListener('click', () => {
      document.getElementById('modalAddServiceOrder')?.classList.remove('active');
    });
    document.getElementById('cancelAddServiceBtn')?.addEventListener('click', () => {
      document.getElementById('modalAddServiceOrder')?.classList.remove('active');
    });
    document.getElementById('formAddServiceOrder')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const customerName = document.getElementById('srvCustomerName')?.value.trim();
      const phone = document.getElementById('srvPhone')?.value.trim();
      const serviceType = document.getElementById('srvType')?.value.trim();
      const charge = parseFloat(document.getElementById('srvCharge')?.value) || 0;
      const advance = parseFloat(document.getElementById('srvAdvance')?.value) || 0;
      const expectedDate = document.getElementById('srvExpectedDate')?.value;
      const status = document.getElementById('srvInitialStatus')?.value || 'Received';

      store.addServiceOrder({
        customerName, phone, serviceType, charge, advance, expectedDate, status
      });

      document.getElementById('modalAddServiceOrder')?.classList.remove('active');
      document.getElementById('formAddServiceOrder')?.reset();
      renderPersonalizedDashboard();
      showToast(`வாடிக்கையாளர் வேலை கார்டு (${customerName}) உருவாக்கப்பட்டது ✓`);
    });

    // D. Street: Add Menu Item
    document.getElementById('btnQuickAddMenu')?.addEventListener('click', () => {
      document.getElementById('modalAddMenuItem')?.classList.add('active');
    });
    document.getElementById('closeAddMenuModalBtn')?.addEventListener('click', () => {
      document.getElementById('modalAddMenuItem')?.classList.remove('active');
    });
    document.getElementById('cancelAddMenuBtn')?.addEventListener('click', () => {
      document.getElementById('modalAddMenuItem')?.classList.remove('active');
    });
    document.getElementById('formAddMenuItem')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('menuItemName')?.value.trim();
      const price = parseFloat(document.getElementById('menuItemPrice')?.value) || 0;
      const category = document.getElementById('menuItemCategory')?.value;

      store.addMenuItem({ name, price, category });

      document.getElementById('modalAddMenuItem')?.classList.remove('active');
      document.getElementById('formAddMenuItem')?.reset();
      renderPersonalizedDashboard();
      showToast(`மெனு உருப்படி '${name}' சேர்க்கப்பட்டது ✓`);
    });

    // E. Street Register: Presets and Direct Counter Sales
    document.querySelectorAll('.street-payment-toggle .mode-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.street-payment-toggle .mode-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
      });
    });

    document.querySelectorAll('.street-presets-grid .preset-chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-amt');
        const inp = document.getElementById('streetPresetAmount');
        if (inp) inp.value = val;
      });
    });

    document.getElementById('btnStreetRecordSale')?.addEventListener('click', () => {
      const inp = document.getElementById('streetPresetAmount');
      const amt = parseFloat(inp?.value) || 0;
      if (amt <= 0) {
        showToast('செல்லுபடியாகும் தொகையை உள்ளிடவும்');
        return;
      }
      const activePill = document.querySelector('.street-payment-toggle .mode-pill.active');
      const mode = (activePill && activePill.getAttribute('data-mode')) || 'cash';

      store.quickStreetSale(amt, mode, '1-டேப் கவுண்டர் விற்பனை');
      inp.value = '';
      renderPersonalizedDashboard();
      showToast(`₹${amt} (${mode.toUpperCase()}) விற்பனை வெற்றிகரமாக பதிவானது! ⚡`);
    });

    // F. Retail POS Event Listeners
    document.querySelectorAll('#posCategoryPills .pos-cat-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('#posCategoryPills .pos-cat-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        renderPosCatalogGrid(pill.getAttribute('data-filter') || 'all');
      });
    });

    document.getElementById('posProductSearchInput')?.addEventListener('input', () => {
      const activePill = document.querySelector('#posCategoryPills .pos-cat-pill.active');
      renderPosCatalogGrid(activePill ? activePill.getAttribute('data-filter') : 'all');
    });

    document.getElementById('posBtnClearCart')?.addEventListener('click', () => {
      if (activePosCart.length > 0) {
        activePosCart = [];
        renderPosCart();
        showToast('நடப்பு பில் அழிக்கப்பட்டது');
      }
    });

    document.querySelectorAll('.pos-pay-modes .pos-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.pos-pay-modes .pos-mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    document.getElementById('posBtnCheckout')?.addEventListener('click', () => {
      if (activePosCart.length === 0) {
        showToast('பில்லில் எந்தப் பொருட்களும் இல்லை!');
        return;
      }

      const activeModeBtn = document.querySelector('.pos-pay-modes .pos-mode-btn.active');
      const mode = (activeModeBtn && activeModeBtn.getAttribute('data-mode')) || 'cash';
      const custName = document.getElementById('posCustomerSelect')?.value || 'வாடிக்கையாளர்';

      let total = 0;
      const itemsSummary = activePosCart.map(ci => {
        total += ci.price * ci.qty;
        // Decrement stock
        const invItem = (store.state.inventory || []).find(i => i.id === ci.id);
        if (invItem) {
          invItem.stock = Math.max(0, (invItem.stock || 0) - ci.qty);
        }
        return `${ci.name} (${ci.qty} ${ci.unit})`;
      }).join(', ');

      store.addSale({
        amount: total,
        item: `POS: ${itemsSummary}`,
        paymentMode: mode,
        customer: custName
      });

      activePosCart = [];
      renderPosCart();
      renderRetailInventoryTable();
      renderRetailPOSDashboard();
      showToast(`₹${total.toLocaleString('en-IN')} பில் வெற்றிகரமாக முடிக்கப்பட்டு அச்சிடப்பட்டது! 🧾`);
    });

    document.getElementById('posBtnNewProduct')?.addEventListener('click', () => {
      document.getElementById('modalAddProduct')?.classList.add('active');
    });
    document.getElementById('retailBtnAddStockModal')?.addEventListener('click', () => {
      document.getElementById('modalAddProduct')?.classList.add('active');
    });
    document.getElementById('retailBtnScanBill')?.addEventListener('click', () => {
      switchView('scanner');
    });

    // G. Street Cockpit Presets & Fast Actions
    document.querySelectorAll('#streetFastPayToggle .street-switch-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#streetFastPayToggle .street-switch-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    document.querySelectorAll('.street-presets-matrix .street-preset-tile').forEach(tile => {
      tile.addEventListener('click', () => {
        const val = parseFloat(tile.getAttribute('data-val')) || 0;
        const activePill = document.querySelector('#streetFastPayToggle .street-switch-btn.active');
        const mode = (activePill && activePill.getAttribute('data-mode')) || 'cash';

        store.quickStreetSale(val, mode, `உடனடி விற்பனை ₹${val}`);
        renderPersonalizedDashboard();
        showToast(`₹${val} (${mode.toUpperCase()}) விற்பனை பதிவானது! ⚡`);
      });
    });

    document.getElementById('streetBtnRecordCustom')?.addEventListener('click', () => {
      const inp = document.getElementById('streetCustomAmtInp');
      const val = parseFloat(inp?.value) || 0;
      if (val <= 0) {
        showToast('செல்லுபடியாகும் தொகையை உள்ளிடவும்');
        return;
      }

      const activePill = document.querySelector('#streetFastPayToggle .street-switch-btn.active');
      const mode = (activePill && activePill.getAttribute('data-mode')) || 'cash';

      store.quickStreetSale(val, mode, `கவுண்டர் விற்பனை ₹${val}`);
      inp.value = '';
      renderPersonalizedDashboard();
      showToast(`₹${val} (${mode.toUpperCase()}) விற்பனை பதிவானது! ⚡`);
    });

    document.getElementById('streetBtnAddMenuItemModal')?.addEventListener('click', () => {
      document.getElementById('modalAddMenuItem')?.classList.add('active');
    });

    document.getElementById('streetMicPulseBtn')?.addEventListener('click', () => {
      openVoiceModalAndSimulate('ஒரு டீ மற்றும் சமோசா ₹25 கேஷ்');
    });
    document.getElementById('streetBtnVoiceTap')?.addEventListener('click', () => {
      openVoiceModalAndSimulate('ஒரு டீ மற்றும் சமோசா ₹25 கேஷ்');
    });

    // H. Wholesale Shortcuts
    document.getElementById('wsBtnOpenBulkModal')?.addEventListener('click', () => {
      document.getElementById('modalAddWholesaleOrder')?.classList.add('active');
    });
    document.getElementById('wsBtnRecordSupplierPay')?.addEventListener('click', () => {
      document.getElementById('addExpenseModal')?.classList.add('active');
    });

    // I. Service CRM Shortcuts
    document.getElementById('srvBtnNewOrderModal')?.addEventListener('click', () => {
      document.getElementById('modalAddServiceOrder')?.classList.add('active');
    });

    document.getElementById('sidebarLogoutBtn')?.addEventListener('click', () => {
      if (confirm('நிச்சயமாக வெளியேற விரும்புகிறீர்களா? (Logout)')) {
        auth.logout();
        showToast('வெற்றிகரமாக வெளியேறிவிட்டீர்கள்.');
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
          <p style="font-size:0.85rem; color:var(--text-muted);">எந்தவொரு இரட்டை பதிவோ அல்லது அசாதாரண செலவோ இல்லை.</p>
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
          <div style="font-size:0.8rem; color:var(--coral-500); font-weight:700; margin-top:6px;">* ${t.alerts.whyFlagged} தானியங்கி நிதி பாதுகாப்பு நெறிமுறையால் சரிபார்ப்பிற்கு பரிந்துரைக்கப்பட்டது.</div>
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
        showToast('கணக்குகள் மீண்டும் ஆய்வு செய்யப்படுகின்றன...');
        renderAlerts();
        renderDashboardAlertsBanner();
      });
    }
  }

  // 6. Responsive Charts Rendering
  function renderCharts() {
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
    const t = TRANSLATIONS[currentLang];
    const expData = store.getExpenseCategoryBreakdown();
    const expColors = {
      inventory: '#0B132B', rent: '#EF476F', utilities: '#00B4D8',
      salary: '#6366F1', tea_snacks: '#FFD166', transport: '#06D6A0',
      maintenance: '#A855F7', misc: '#94A3B8'
    };
    KuralCharts.renderDonut('expenseCategoryCanvas', expData, expColors, t.expenses.categories);
    KuralCharts.renderDonut('reportsCategoryCanvas', expData, expColors, t.expenses.categories);
  }

  window.addEventListener('resize', () => {
    renderCharts();
  });

  // 7. Voice Interaction & Workflow
  function openVoiceModalAndListen() {
    const modal = document.getElementById('voiceModal');
    if (!modal) return;
    modal.classList.add('active');

    // Reset Voice Modal UI
    document.getElementById('voiceConfirmationCard').style.display = 'none';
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
    const nlpResult = nlp.processVoiceInput(finalText, currentLang, store.state.customers);

    console.log('NLP Engine Extracted:', nlpResult);

    if (!nlpResult.success) {
      // Could not extract actionable financial transaction
      document.getElementById('voiceStatusText').textContent = t.voice.notUnderstood;
      showToast(t.voice.notUnderstood, 'error');
      
      // Still log attempt in voice history
      store.addVoiceLog({
        transcript: finalText,
        intent: nlpResult.intent,
        extracted: nlpResult.entities,
        confidence: nlpResult.confidence,
        language: nlpResult.language,
        status: 'UNCERTAIN'
      });
      renderVoiceHistoryTable();
      return;
    }

    // If query report intent
    if (nlpResult.intent === 'QUERY_REPORT') {
      closeVoiceModal();
      switchView('reports');
      const responseVoice = t.voice.responses.reportShown;
      showToast(responseVoice);
      if (store.state.settings.voiceFeedback) {
        speech.speak(responseVoice, t.locale, store.state.settings.voiceSpeed);
      }
      store.addVoiceLog({
        transcript: finalText,
        intent: 'QUERY_REPORT',
        extracted: { query: 'reports' },
        confidence: 96,
        language: nlpResult.language,
        status: 'SUCCESS'
      });
      renderVoiceHistoryTable();
      return;
    }

    // Display AI Extracted Confirmation Card ("Never save uncertain transactions without user confirmation")
    activePendingVoiceTransaction = nlpResult;
    displayVoiceConfirmationCard(nlpResult);
  }

  function displayVoiceConfirmationCard(result) {
    const t = TRANSLATIONS[currentLang];
    const card = document.getElementById('voiceConfirmationCard');
    const actions = document.getElementById('voiceConfirmActions');
    const retryWrap = document.getElementById('voiceRetryWrap');

    if (!card) return;
    card.style.display = 'block';
    actions.style.display = 'flex';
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
      spokenResponse = t.voice.responses.saleRecorded(entities.amount, entities.item);
    } else if (intent === 'ADD_EXPENSE') {
      store.addExpense({
        amount: entities.amount,
        category: entities.category,
        notes: entities.item
      });
      spokenResponse = t.voice.responses.expenseRecorded(entities.amount, entities.item);
    } else if (intent === 'ADD_UDHAAR_CREDIT') {
      const custName = entities.customer || 'Customer';
      store.adjustCustomerBalanceByName(custName, entities.amount);
      // Also record as a credit sale
      store.addSale({
        amount: entities.amount,
        item: `Udhaar - ${entities.item || 'Items'}`,
        paymentMode: 'credit',
        customer: custName
      });
      spokenResponse = t.voice.responses.creditGiven(custName, entities.amount);
    } else if (intent === 'RECEIVE_PAYMENT') {
      const custName = entities.customer || 'Customer';
      store.adjustCustomerBalanceByName(custName, -entities.amount);
      spokenResponse = t.voice.responses.paymentReceived(custName, entities.amount);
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
    showToast(`₹${amount} விற்பனை சேர்க்கப்பட்டது`);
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
    showToast(`₹${amount} செலவு சேர்க்கப்பட்டது`);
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
    showToast(`வாடிக்கையாளர் ${name} சேர்க்கப்பட்டார்`);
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
    showToast(`${cust ? cust.name : ''} கணக்கு புதுப்பிக்கப்பட்டது`);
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
    const tbody = document.getElementById('voiceHistoryTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    const logs = store.state.voiceLogs || [];
    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">குரல் பதிவுகள் எதுவும் இல்லை</td></tr>`;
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
    showToast('அமைப்புகள் வெற்றிகரமாக சேமிக்கப்பட்டன!');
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
      showToast('மாதிரி தரவுகள் மீட்டமைக்கப்பட்டன!');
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
        showToast('விற்பனை பதிவு நீக்கப்பட்டது');
      }
    },
    deleteExpense: (id) => {
      const t = TRANSLATIONS[currentLang];
      if (confirm(t.common.confirmDelete)) {
        store.deleteExpense(id);
        renderAll();
        showToast('செலவு பதிவு நீக்கப்பட்டது');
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
        if (labelEl) labelEl.textContent = 'வழங்கும் கடன் தொகை (₹) *';
        if (btnEl) btnEl.textContent = 'கடனை கணக்கில் ஏற்று';
      } else {
        if (titleEl) titleEl.textContent = `${t.customers.receivePayment} - ${cust.name}`;
        if (labelEl) labelEl.textContent = 'வசூலிக்கும் தொகை (₹) *';
        if (btnEl) btnEl.textContent = 'தொகையை வரவு வை';
      }

      document.getElementById('settleUdhaarModal')?.classList.add('active');
    },
    sendWhatsAppReminder: (customerId) => {
      const cust = store.state.customers.find(c => c.id === customerId);
      if (!cust || !cust.phone) return;
      const t = TRANSLATIONS[currentLang];
      const shopName = store.state.settings.shopName;
      const msg = t.customers.reminderMsg(cust.name, (cust.balance || 0).toLocaleString('en-IN'), shopName);

      // Clean phone number (add 91 if 10 digits)
      let phone = cust.phone.replace(/\D/g, '');
      if (phone.length === 10) phone = '91' + phone;

      const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank');
      showToast(`வாட்ஸ்அப் நினைவூட்டல் அனுப்பப்பட்டது`);
    },

    confirmAlert: (alertId) => {
      store.confirmAlert(alertId);
      showToast('பரிவர்த்தனை சரிபார்க்கப்பட்டு ஏற்றுக்கொள்ளப்பட்டது ✓');
      renderAlerts();
      renderDashboardAlertsBanner();
    },
    dismissAlert: (alertId) => {
      store.dismissAlert(alertId);
      showToast('எச்சரிக்கை நிராகரிக்கப்பட்டது');
      renderAlerts();
      renderDashboardAlertsBanner();
    },

    // 4-Category Specialized Helper Actions
    openCategorySwitchModal: () => {
      const activeCat = store.getBusinessCategory();
      document.querySelectorAll('#modalSwitchCategory .category-choice-card').forEach(card => {
        card.classList.toggle('active', card.getAttribute('data-switch-cat') === activeCat);
      });
      document.getElementById('modalSwitchCategory')?.classList.add('active');
    },

    // A. Retail POS Cart Methods
    posAddToCart: (productId) => {
      const item = (store.state.inventory || []).find(i => i.id === productId);
      if (!item) return;

      const existing = activePosCart.find(ci => ci.id === productId);
      if (existing) {
        existing.qty += 1;
      } else {
        activePosCart.push({
          id: item.id,
          name: item.name,
          price: item.sellingPrice || 10,
          unit: item.unit || 'Pkg',
          qty: 1
        });
      }
      renderPosCart();
      showToast(`'${item.name}' பில்லில் சேர்க்கப்பட்டது 🛒`);
    },

    posCartQty: (idx, delta) => {
      if (activePosCart[idx]) {
        activePosCart[idx].qty += delta;
        if (activePosCart[idx].qty <= 0) {
          activePosCart.splice(idx, 1);
        }
      }
      renderPosCart();
    },

    // B. Street Fast Actions
    triggerStreetMenuItemSale: (name, price) => {
      const activePill = document.querySelector('#streetFastPayToggle .street-switch-btn.active');
      const mode = (activePill && activePill.getAttribute('data-mode')) || 'cash';
      store.quickStreetSale(price, mode, name);
      renderPersonalizedDashboard();
      showToast(`1 ${name} (₹${price}) விற்பனை பதிவானது! ⚡`);
    },

    undoSale: (saleId) => {
      const idx = (store.state.sales || []).findIndex(s => s.id === saleId);
      if (idx !== -1) {
        const removed = store.state.sales.splice(idx, 1)[0];
        store.persist();
        renderPersonalizedDashboard();
        showToast(`விற்பனை (₹${removed.amount}) நீக்கப்பட்டது ↩`);
      }
    },

    triggerQuickStreetPreset: (amt, mode = 'cash') => {
      store.quickStreetSale(amt, mode, '1-டேப் உடனடி விற்பனை');
      renderPersonalizedDashboard();
      showToast(`₹${amt} (${mode.toUpperCase()}) விற்பனை பதிவானது! ⚡`);
    },
    restockItem: (id, addQty = 10) => {
      store.updateInventoryStock(id, addQty);
      renderPersonalizedDashboard();
      showToast(`சரக்கு கையிருப்பு +${addQty} சேர்க்கப்பட்டது ✓`);
    },
    changeWholesaleStatus: (id, status) => {
      store.updateWholesaleDispatchStatus(id, status);
      renderPersonalizedDashboard();
      showToast(`டிஸ்பாட்ச் நிலை புதுப்பிக்கப்பட்டது: ${status} ✓`);
    },
    changeServiceStatus: (id, status) => {
      store.updateServiceOrderStatus(id, status);
      renderPersonalizedDashboard();
      showToast(`வேலை நிலை புதுப்பிக்கப்பட்டது: ${status} ✓`);
    },
    deliverServiceJob: (id) => {
      const order = (store.state.serviceOrders || []).find(o => o.id === id);
      if (order && order.balance > 0) {
        if (confirm(`மீதி பாக்கி ₹${order.balance} வசூலிக்கப்பட்டு டெலிவரி செய்யப்பட்டதா?`)) {
          store.recordServicePayment(id, order.balance);
          renderPersonalizedDashboard();
          showToast(`வேலை முழுமை அடைந்து மீதி ₹${order.balance} வரவு வைக்கப்பட்டது ✓`);
        }
      } else {
        store.updateServiceOrderStatus(id, 'Delivered');
        renderPersonalizedDashboard();
        showToast(`வேலை வாடிக்கையாளரிடம் வழங்கப்பட்டது ✓`);
      }
    }
  };

  // Setup Auth & Initial Run
  setupLanguageModal();
  setupAuthEvents();
  applyLanguage(currentLang);
  checkAuthState();
});
