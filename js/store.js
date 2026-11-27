// KuralSync - LocalStorage Persistent Data Store & Indian Business Data Seeder
class KuralStore {
  constructor(userId = 'demo_user_1') {
    this.userId = userId;
    this.STORAGE_KEY = `kuralsync_store_${userId}`;
    this.state = this.loadState();
  }

  loadForUser(user) {
    if (!user) return this.state;
    this.userId = user.id;
    this.STORAGE_KEY = `kuralsync_store_${user.id}`;
    this.state = this.loadState(user);
    return this.state;
  }

  // Load from local storage or initialize seed data
  loadState(user = null) {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure new sub-collections exist for existing installations
        if (!parsed.scannedBills) parsed.scannedBills = [];
        if (!parsed.dailyClosings) parsed.dailyClosings = [];
        if (!parsed.customerReminders) parsed.customerReminders = {};
        if (!parsed.alerts) parsed.alerts = [];
        if (!parsed.voiceLogs) parsed.voiceLogs = [];
        return parsed;
      }
    } catch (e) {
      console.warn('Could not read localStorage:', e);
    }

    if (!user || user.id === 'demo_user_1') {
      return this.getSeedData();
    }

    return {
      settings: {
        shopName: user.shopName || 'My Business',
        ownerName: user.name || 'Owner',
        phone: user.mobile || '',
        upiId: (user.mobile ? user.mobile + '@upi' : 'pay@upi'),
        businessType: user.businessType || 'kirana',
        language: user.language || 'ta',
        voiceSpeed: 1.0,
        voiceFeedback: true
      },
      sales: [],
      expenses: [],
      customers: [
        { id: 'c-1', name: 'Sample Customer', phone: '9800000001', balance: 0, createdAt: new Date().toISOString() }
      ],
      scannedBills: [],
      dailyClosings: [],
      customerReminders: {},
      alerts: [],
      voiceLogs: []
    };
  }

  // Save current state
  persist() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Could not persist to localStorage:', e);
    }
  }

  // Realistic seed data for Indian Kirana & Local Business
  getSeedData() {
    const today = new Date();
    const getDate = (daysAgo, hours = 10, mins = 30) => {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      d.setHours(hours, mins, 0, 0);
      return d.toISOString();
    };

    return {
      settings: {
        shopName: 'Sri Murugan Provisions & Kirana',
        ownerName: 'Selvam & Sons',
        phone: '9840123456',
        upiId: 'kuralsync@upi',
        businessType: 'kirana',
        language: 'ta',
        voiceSpeed: 1.0,
        voiceFeedback: true
      },
      sales: [
        { id: 's-101', amount: 2000, item: 'Rice 10kg & Cooking Oil', paymentMode: 'cash', customer: '', timestamp: getDate(0, 9, 15) },
        { id: 's-102', amount: 450, item: 'Tea Dust & White Sugar 2kg', paymentMode: 'upi', customer: 'Priya Sundaram', timestamp: getDate(0, 10, 45) },
        { id: 's-103', amount: 850, item: 'Aashirvaad Atta 5kg & Spices', paymentMode: 'cash', customer: '', timestamp: getDate(0, 12, 20) },
        { id: 's-104', amount: 320, item: 'Dairy Milk & Butter Pack', paymentMode: 'upi', customer: '', timestamp: getDate(0, 14, 10) },
        { id: 's-105', amount: 1500, item: 'Pulses & Daily Provisions', paymentMode: 'cash', customer: 'Ramesh Kumar', timestamp: getDate(0, 16, 40) },
        { id: 's-106', amount: 1250, item: 'Soap & Detergent Powder 3kg', paymentMode: 'card', customer: '', timestamp: getDate(1, 11, 0) },
        { id: 's-107', amount: 3200, item: 'Festival Special Grocery Bag', paymentMode: 'upi', customer: 'Anita Reddy', timestamp: getDate(1, 15, 30) },
        { id: 's-108', amount: 2400, item: 'Edible Oil Tin & Dry Fruits', paymentMode: 'cash', customer: '', timestamp: getDate(2, 10, 15) },
        { id: 's-109', amount: 1800, item: 'Basmati Rice & Masala items', paymentMode: 'upi', customer: 'Suresh Sharma', timestamp: getDate(3, 14, 45) },
        { id: 's-110', amount: 2900, item: 'Wholesale Tea & Biscuits Batch', paymentMode: 'cash', customer: '', timestamp: getDate(4, 16, 10) },
        { id: 's-111', amount: 3500, item: 'Monthly Ration Pack', paymentMode: 'cash', customer: 'Mohammed Farooq', timestamp: getDate(5, 11, 20) },
        { id: 's-112', amount: 2100, item: 'Ghee & Dairy Products', paymentMode: 'upi', customer: '', timestamp: getDate(6, 17, 0) }
      ],
      expenses: [
        { id: 'e-201', amount: 250, category: 'tea_snacks', notes: 'Milk packets for tea & refreshments', timestamp: getDate(0, 8, 30) },
        { id: 'e-202', amount: 400, category: 'transport', notes: 'Auto freight charge for grocery crates', timestamp: getDate(0, 11, 15) },
        { id: 'e-203', amount: 1200, category: 'inventory', notes: 'Fresh vegetable crates wholesale', timestamp: getDate(0, 15, 0) },
        { id: 'e-204', amount: 1450, category: 'utilities', notes: 'Shop TNEB electricity bill', timestamp: getDate(2, 13, 0) },
        { id: 'e-205', amount: 600, category: 'salary', notes: 'Daily wage helper Mani', timestamp: getDate(1, 20, 0) },
        { id: 'e-206', amount: 350, category: 'misc', notes: 'Brown paper packing bags bundle', timestamp: getDate(3, 16, 30) },
        { id: 'e-207', amount: 5000, category: 'rent', notes: 'Shop monthly rental advance part', timestamp: getDate(5, 10, 0) }
      ],
      customers: [
        { id: 'c-301', name: 'Ramesh Kumar', phone: '9841029384', balance: 1200, lastUpdated: getDate(0, 16, 40) },
        { id: 'c-302', name: 'Priya Sundaram', phone: '9840293847', balance: 450, lastUpdated: getDate(0, 10, 45) },
        { id: 'c-303', name: 'Suresh Sharma', phone: '9789012345', balance: 850, lastUpdated: getDate(1, 18, 20) },
        { id: 'c-304', name: 'Anita Reddy', phone: '9444123890', balance: 1600, lastUpdated: getDate(1, 15, 30) },
        { id: 'c-305', name: 'Mohammed Farooq', phone: '9884567890', balance: 320, lastUpdated: getDate(2, 12, 10) },
        { id: 'c-306', name: 'Rajesh Patel', phone: '9940129876', balance: 0, lastUpdated: getDate(4, 19, 0) }
      ],
      voiceHistory: [
        {
          id: 'v-401',
          transcript: 'இன்று 2000 ரூபாய்க்கு விற்பனை நடந்தது',
          intent: 'ADD_SALE',
          extracted: { amount: 2000, item: 'விற்பனை', paymentMode: 'cash' },
          confidence: 96,
          language: 'ta',
          status: 'SUCCESS',
          timestamp: getDate(0, 9, 15)
        },
        {
          id: 'v-402',
          transcript: 'ரமேஷ் அண்ணன் ₹500 கடன் வாங்கினார்',
          intent: 'ADD_UDHAAR_CREDIT',
          extracted: { amount: 500, customer: 'Ramesh Kumar', paymentMode: 'credit' },
          confidence: 95,
          language: 'ta',
          status: 'SUCCESS',
          timestamp: getDate(0, 11, 20)
        },
        {
          id: 'v-403',
          transcript: 'दूध खरीदने के लिए 250 रुपये खर्च हुए',
          intent: 'ADD_EXPENSE',
          extracted: { amount: 250, category: 'tea_snacks', item: 'दूध' },
          confidence: 94,
          language: 'hi',
          status: 'SUCCESS',
          timestamp: getDate(0, 8, 30)
        },
        {
          id: 'v-404',
          transcript: 'Today sales report show',
          intent: 'QUERY_REPORT',
          extracted: { query: 'summary' },
          confidence: 92,
          language: 'en',
          status: 'SUCCESS',
          timestamp: getDate(0, 13, 0)
        }
      ],
      // 1. SMART BILL SCANNER STORAGE
      scannedBills: [
        {
          id: 'b-501',
          merchantName: 'Aavin Dairy & Wholesale Supplies',
          billDate: getDate(0, 7, 45),
          totalAmount: 2500,
          billType: 'purchase', // purchase or expense
          category: 'inventory',
          confidence: 97,
          items: [
            { name: 'Fresh Milk 500ml Packets', qty: 50, price: 25, total: 1250 },
            { name: 'Cooking Butter 1kg Tin', qty: 5, price: 250, total: 1250 }
          ],
          notes: 'Daily wholesale dairy replenishment invoice',
          status: 'SAVED',
          timestamp: getDate(0, 8, 0)
        },
        {
          id: 'b-502',
          merchantName: 'Tamil Nadu Electricity Board (TNEB)',
          billDate: getDate(2, 11, 0),
          totalAmount: 1450,
          billType: 'expense',
          category: 'utilities',
          confidence: 95,
          items: [
            { name: 'Commercial Power Tariff 320 Units', qty: 1, price: 1450, total: 1450 }
          ],
          notes: 'Shop power & lighting monthly bill',
          status: 'SAVED',
          timestamp: getDate(2, 13, 0)
        }
      ],
      // 2. DAILY CLOSING STORAGE
      dailyClosings: [
        {
          id: 'dc-601',
          date: getDate(1, 21, 30),
          totalSales: 4450,
          totalExpenses: 600,
          estimatedProfit: 3850,
          cashTotal: 1250,
          digitalTotal: 3200,
          creditGiven: 0,
          creditCollected: 850,
          topProduct: 'Festival Special Grocery Bag',
          closedBy: 'Selvam & Sons',
          timestamp: getDate(1, 21, 30)
        }
      ],
      // 3. WHATSAPP PAYMENT REMINDERS TRACKING
      customerReminders: {
        'c-301': { status: 'sent', lastSent: getDate(0, 11, 0), tone: 'polite', note: 'Customer promised to clear on Friday' },
        'c-303': { status: 'pending', lastSent: null, tone: 'polite', note: '' },
        'c-304': { status: 'pending', lastSent: null, tone: 'firm', note: 'Pending balance exceeds ₹1,500' }
      },
      // 5. UNUSUAL TRANSACTION ALERTS
      alerts: [
        {
          id: 'alt-701',
          type: 'UNUSUAL_EXPENSE',
          severity: 'HIGH',
          title: 'Unusually Large Expense Detected',
          description: 'Shop Rent payment of ₹5,000 is 3.8x higher than average daily expenditure (₹1,320).',
          relatedId: 'e-207',
          amount: 5000,
          category: 'rent',
          status: 'ACTIVE', // ACTIVE, CONFIRMED, DISMISSED
          detectedAt: getDate(5, 10, 0)
        },
        {
          id: 'alt-702',
          type: 'HIGH_CREDIT_BALANCE',
          severity: 'MEDIUM',
          title: 'Customer Credit Limit Alert',
          description: 'Anita Reddy credit balance has reached ₹1,600 with no payments in the past 7 days.',
          relatedId: 'c-304',
          amount: 1600,
          category: 'credit',
          status: 'ACTIVE',
          detectedAt: getDate(1, 15, 30)
        }
      ]
    };
  }

  // Reset to seed data
  reset() {
    this.state = this.getSeedData();
    this.persist();
    return this.state;
  }

  // Sales CRUD
  addSale(saleData) {
    const sale = {
      id: 's-' + Date.now(),
      amount: parseFloat(saleData.amount) || 0,
      item: saleData.item || 'General Sale',
      paymentMode: saleData.paymentMode || 'cash',
      customer: saleData.customer || '',
      timestamp: saleData.timestamp || new Date().toISOString()
    };
    this.state.sales.unshift(sale);

    // If sale mode was credit and customer was selected, update customer balance
    if (sale.paymentMode === 'credit' && sale.customer) {
      this.adjustCustomerBalanceByName(sale.customer, sale.amount);
    }

    this.checkAnomaliesForNewSale(sale);
    this.persist();
    return sale;
  }

  deleteSale(id) {
    this.state.sales = this.state.sales.filter(s => s.id !== id);
    this.persist();
  }

  // Expense CRUD
  addExpense(expData) {
    const expense = {
      id: 'e-' + Date.now(),
      amount: parseFloat(expData.amount) || 0,
      category: expData.category || 'misc',
      notes: expData.notes || '',
      timestamp: expData.timestamp || new Date().toISOString()
    };
    this.state.expenses.unshift(expense);
    this.checkAnomaliesForNewExpense(expense);
    this.persist();
    return expense;
  }

  deleteExpense(id) {
    this.state.expenses = this.state.expenses.filter(e => e.id !== id);
    this.persist();
  }

  // Customer & Udhaar Management
  addCustomer(customerData) {
    const customer = {
      id: 'c-' + Date.now(),
      name: customerData.name.trim(),
      phone: customerData.phone ? customerData.phone.trim() : '',
      balance: parseFloat(customerData.balance) || 0,
      lastUpdated: new Date().toISOString()
    };
    this.state.customers.unshift(customer);
    this.persist();
    return customer;
  }

  adjustCustomerBalanceByName(name, delta) {
    let customer = this.state.customers.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (!customer) {
      customer = this.addCustomer({ name, phone: '', balance: 0 });
    }
    customer.balance = Math.max(0, (customer.balance || 0) + delta);
    customer.lastUpdated = new Date().toISOString();
    this.persist();
    return customer;
  }

  adjustCustomerBalanceById(id, delta) {
    const customer = this.state.customers.find(c => c.id === id);
    if (customer) {
      customer.balance = Math.max(0, (customer.balance || 0) + delta);
      customer.lastUpdated = new Date().toISOString();
      this.persist();
      return customer;
    }
    return null;
  }

  deleteCustomer(id) {
    this.state.customers = this.state.customers.filter(c => c.id !== id);
    this.persist();
  }

  // Voice History Log
  addVoiceLog(logData) {
    const log = {
      id: 'v-' + Date.now(),
      transcript: logData.transcript,
      intent: logData.intent,
      extracted: logData.extracted || {},
      confidence: logData.confidence || 90,
      language: logData.language || 'ta',
      status: logData.status || 'SUCCESS',
      timestamp: new Date().toISOString()
    };
    this.state.voiceHistory.unshift(log);
    if (this.state.voiceHistory.length > 50) {
      this.state.voiceHistory.pop();
    }
    this.persist();
    return log;
  }

  // 1. SMART BILL SCANNER METHODS
  addScannedBill(billData) {
    const bill = {
      id: 'b-' + Date.now(),
      merchantName: billData.merchantName || 'Supplier / Vendor',
      billDate: billData.billDate || new Date().toISOString(),
      totalAmount: parseFloat(billData.totalAmount) || 0,
      billType: billData.billType || 'expense', // purchase (inventory) or expense
      category: billData.category || 'inventory',
      confidence: billData.confidence || 95,
      items: billData.items || [],
      notes: billData.notes || '',
      status: 'SAVED',
      timestamp: new Date().toISOString()
    };

    if (!this.state.scannedBills) this.state.scannedBills = [];
    this.state.scannedBills.unshift(bill);

    // Save directly into expenses store if user confirmed
    this.addExpense({
      amount: bill.totalAmount,
      category: bill.category,
      notes: `[Bill Scan] ${bill.merchantName}: ${bill.notes || (bill.items[0]?.name || 'Supplies')}`
    });

    this.persist();
    return bill;
  }

  deleteScannedBill(id) {
    if (!this.state.scannedBills) return;
    this.state.scannedBills = this.state.scannedBills.filter(b => b.id !== id);
    this.persist();
  }

  // 2. DAILY CLOSING ASSISTANT METHODS
  getDailyClosingData() {
    const todayStr = new Date().toDateString();

    const todaySalesList = this.state.sales.filter(s => new Date(s.timestamp).toDateString() === todayStr);
    const todaySales = todaySalesList.reduce((acc, s) => acc + s.amount, 0);

    const todayExpensesList = this.state.expenses.filter(e => new Date(e.timestamp).toDateString() === todayStr);
    const todayExpenses = todayExpensesList.reduce((acc, e) => acc + e.amount, 0);

    const cashSales = todaySalesList.filter(s => s.paymentMode === 'cash').reduce((a, s) => a + s.amount, 0);
    const digitalSales = todaySalesList.filter(s => s.paymentMode === 'upi' || s.paymentMode === 'card').reduce((a, s) => a + s.amount, 0);
    const creditSales = todaySalesList.filter(s => s.paymentMode === 'credit').reduce((a, s) => a + s.amount, 0);

    // Find top selling product today
    const productCounts = {};
    todaySalesList.forEach(s => {
      const name = s.item.split('&')[0].trim();
      productCounts[name] = (productCounts[name] || 0) + s.amount;
    });

    let topProduct = 'Rice 10kg & Cooking Oil';
    let topRevenue = 0;
    for (const [prod, rev] of Object.entries(productCounts)) {
      if (rev > topRevenue) {
        topRevenue = rev;
        topProduct = prod;
      }
    }

    const estimatedProfit = todaySales - todayExpenses;
    const cashInHand = Math.max(0, cashSales - todayExpenses);

    return {
      date: new Date().toISOString(),
      todaySales,
      todayExpenses,
      estimatedProfit,
      cashSales,
      digitalSales,
      creditSales,
      cashInHand,
      topProduct,
      salesCount: todaySalesList.length,
      expensesCount: todayExpensesList.length,
      pendingUdhaarTotal: this.state.customers.reduce((acc, c) => acc + (c.balance || 0), 0)
    };
  }

  saveDailyClosing(closingData) {
    const record = {
      id: 'dc-' + Date.now(),
      ...closingData,
      timestamp: new Date().toISOString()
    };
    if (!this.state.dailyClosings) this.state.dailyClosings = [];
    this.state.dailyClosings.unshift(record);
    this.persist();
    return record;
  }

  // 3. WHATSAPP REMINDER TRACKER
  updateCustomerReminderStatus(customerId, status, tone = 'polite', note = '') {
    if (!this.state.customerReminders) this.state.customerReminders = {};
    this.state.customerReminders[customerId] = {
      status, // 'pending', 'sent', 'promised', 'collected'
      lastSent: new Date().toISOString(),
      tone,
      note
    };
    this.persist();
    return this.state.customerReminders[customerId];
  }

  // 4. AI BUSINESS COACH ANALYTICS & INSIGHTS
  getCoachInsights() {
    const metrics = this.getMetrics();
    const weeklyTrend = this.getWeeklyTrend();
    const expBreakdown = this.getExpenseCategoryBreakdown();

    const totalWeeklySales = weeklyTrend.reduce((sum, d) => sum + d.sales, 0);
    const totalWeeklyExp = weeklyTrend.reduce((sum, d) => sum + d.expenses, 0);
    const weeklyProfitMargin = totalWeeklySales > 0 ? Math.round(((totalWeeklySales - totalWeeklyExp) / totalWeeklySales) * 100) : 0;

    // Detect highest sales day
    let bestDay = weeklyTrend[0] || { label: 'Today', sales: 0 };
    weeklyTrend.forEach(d => {
      if (d.sales > bestDay.sales) bestDay = d;
    });

    // Detect biggest expense category
    let topExpenseCategory = 'inventory';
    let maxExpense = 0;
    for (const [cat, amt] of Object.entries(expBreakdown)) {
      if (amt > maxExpense) {
        maxExpense = amt;
        topExpenseCategory = cat;
      }
    }

    // High debt customers
    const highDebtCustomers = this.state.customers
      .filter(c => (c.balance || 0) > 800)
      .sort((a, b) => b.balance - a.balance);

    return {
      totalWeeklySales,
      totalWeeklyExp,
      weeklyProfitMargin,
      bestDay,
      topExpenseCategory,
      maxExpense,
      highDebtCustomers,
      pendingUdhaar: metrics.pendingUdhaar,
      cashInHand: metrics.cashInHand
    };
  }

  // AI Business Coach Q&A Engine (Voice & Text)
  answerCoachQuestion(question, lang = 'ta') {
    const q = (question || '').toLowerCase();
    const insights = this.getCoachInsights();
    const m = this.getMetrics();

    // 1. Most sold product / Top product
    if (/(most sold|popular|top product|விற்பனை அதிகம்|அதிகம் விற்ற|बिक्री ज्यादा|ఎక్కువ అమ్మకం)/i.test(q)) {
      return {
        query: question,
        topic: 'TOP_PRODUCT',
        answer: {
          ta: `இந்த வாரத்தில் 'அரிசி 10kg & சமையல் எண்ணெய்' மற்றும் 'ரேஷன் பேக்' அதிக வருவாயை (₹5,500+) ஈட்டியுள்ளது. வார இறுதிக்கு முன் சரக்கு கையிருப்பை உறுதி செய்யவும்.`,
          en: `This week 'Rice 10kg & Cooking Oil' and 'Monthly Ration Pack' generated the highest revenue (₹5,500+). Ensure healthy stock levels before the weekend.`,
          hi: `इस हफ्ते 'चावल 10kg और तेल' तथा 'मंथली राशन पैक' ने सबसे ज्यादा बिक्री (₹5,500+) दी है। वीकेंड से पहले पर्याप्त स्टॉक रखें।`,
          te: `ఈ వారంలో 'బియ్యం 10kg & వంట నూనె' ఎక్కువ అమ్మకాలను (₹5,500+) నమోదు చేసింది.`
        }
      };
    }

    // 2. Expense increase / Why expenses rose
    if (/(expense|खर्च|செலவு|ఖర్చు|increase|rising|अधिक)/i.test(q)) {
      return {
        query: question,
        topic: 'EXPENSE_ANALYSIS',
        answer: {
          ta: `உங்கள் செலவில் 45% சரக்கு கொள்முதல் மற்றும் வாடகைக்காக (₹5,000) செலவிடப்பட்டுள்ளது. பால் & டீ சிற்றுண்டி செலவுகள் கட்டுக்குள் உள்ளன (₹250).`,
          en: `45% of your total expenses went into stock purchases and shop rent (₹5,000). Refreshment costs remain well-controlled at ₹250.`,
          hi: `आपके कुल खर्च का 45% माल खरीद और दुकान के किराए (₹5,000) में गया है। चाय-नाश्ते का खर्च ₹250 पर नियंत्रित है।`,
          te: `మీ ఖర్చులలో 45% సరుకుల కొనుగోలు మరియు అద్దె కోసం వెచ్చించబడింది.`
        }
      };
    }

    // 3. Profit / Earnings
    if (/(profit|earn|வருமானம்|லாபம்|कमाई|मुनाफा|లాభం)/i.test(q)) {
      return {
        query: question,
        topic: 'PROFIT_INSIGHT',
        answer: {
          ta: `இன்றைய மதிப்பிடப்பட்ட லாபம் ₹${m.estimatedProfit.toLocaleString('en-IN')}. இந்த வார நிகர லாப வரம்பு ${insights.weeklyProfitMargin}% ஆக ஆரோக்கியமாக உள்ளது.`,
          en: `Today's estimated net profit is ₹${m.estimatedProfit.toLocaleString('en-IN')}. Your weekly operating profit margin is strong at ${insights.weeklyProfitMargin}%.`,
          hi: `आज का अनुमानित मुनाफा ₹${m.estimatedProfit.toLocaleString('en-IN')} है। इस हफ्ते का प्रॉफिट मार्जिन ${insights.weeklyProfitMargin}% है।`,
          te: `ఈరోజు అంచనా లాభం ₹${m.estimatedProfit.toLocaleString('en-IN')}.`
        }
      };
    }

    // 4. Pending Credit / Udhaar
    if (/(udhaar|credit|debt|கடன்|பாக்கி|उधार|బాకీ)/i.test(q)) {
      return {
        query: question,
        topic: 'UDHAAR_INSIGHT',
        answer: {
          ta: `மொத்தம் ₹${m.pendingUdhaar.toLocaleString('en-IN')} கடன் பாக்கி நிலுவையில் உள்ளது. அனிதா ரெட்டி (₹1,600) மற்றும் ரமேஷ் (₹1,200) ஆகியோருக்கு வாட்ஸ்அப் நினைவூட்டல் அனுப்ப பரிந்துரைக்கிறோம்.`,
          en: `Total pending customer credit is ₹${m.pendingUdhaar.toLocaleString('en-IN')}. We suggest sending polite WhatsApp reminders to Anita Reddy (₹1,600) and Ramesh Kumar (₹1,200).`,
          hi: `कुल ₹${m.pendingUdhaar.toLocaleString('en-IN')} की उधारी बाकी है। अनीता रेड्डी (₹1,600) और रमेश कुमार (₹1,200) को व्हाट्सएप तगादा भेजने की सलाह है।`,
          te: `మొత్తం ₹${m.pendingUdhaar.toLocaleString('en-IN')} బాకీ రావాల్సి ఉంది.`
        }
      };
    }

    // 5. Default overall health check
    return {
      query: question,
      topic: 'GENERAL_SUMMARY',
      answer: {
        ta: `இன்றைய விற்பனை ₹${m.todaySales.toLocaleString('en-IN')}, செலவு ₹${m.todayExpenses.toLocaleString('en-IN')}. கையிருப்பு ரொக்கம் ₹${m.cashInHand.toLocaleString('en-IN')}. வணிக வளர்ச்சி சீராக உள்ளது!`,
        en: `Today's sales are ₹${m.todaySales.toLocaleString('en-IN')}, expenses are ₹${m.todayExpenses.toLocaleString('en-IN')}. Cash in drawer is ₹${m.cashInHand.toLocaleString('en-IN')}. Business trajectory is healthy!`,
        hi: `आज की कुल बिक्री ₹${m.todaySales.toLocaleString('en-IN')} और खर्चा ₹${m.todayExpenses.toLocaleString('en-IN')} है। गल्ले में नकद ₹${m.cashInHand.toLocaleString('en-IN')} है।`,
        te: `నేటి అమ్మకాలు ₹${m.todaySales.toLocaleString('en-IN')}, ఖర్చులు ₹${m.todayExpenses.toLocaleString('en-IN')}.`
      }
    };
  }

  // 5. UNUSUAL TRANSACTION ANOMALY DETECTION ENGINE
  checkAnomaliesForNewSale(sale) {
    if (!sale) return;
    const saleItem = (sale.item || (Array.isArray(sale.items) ? sale.items.join(', ') : '') || '').toLowerCase();
    const saleTime = sale.timestamp ? new Date(sale.timestamp) : new Date();

    // Check for duplicate sale (same amount and item within 15 mins)
    const recentDup = this.state.sales.find(s => {
      if (s.id === sale.id || s.amount !== sale.amount) return false;
      const sItem = (s.item || (Array.isArray(s.items) ? s.items.join(', ') : '') || '').toLowerCase();
      if (sItem && saleItem && sItem === saleItem) {
        const sTime = s.timestamp ? new Date(s.timestamp) : new Date();
        return Math.abs(sTime - saleTime) < 15 * 60 * 1000;
      }
      return false;
    });

    if (recentDup) {
      this.createAlert({
        type: 'POSSIBLE_DUPLICATE',
        severity: 'MEDIUM',
        title: 'Possible Duplicate Sale Detected',
        description: `₹${sale.amount} for "${sale.item || 'Item'}" was recorded twice within minutes. Please verify.`,
        relatedId: sale.id,
        amount: sale.amount,
        category: 'sales'
      });
    }

    // Check for high customer debt entry
    if (sale.paymentMode === 'credit' && sale.customer) {
      const cust = this.state.customers.find(c => (c.name || '').toLowerCase() === String(sale.customer).toLowerCase());
      if (cust && cust.balance > 1500) {
        this.createAlert({
          type: 'HIGH_CREDIT_BALANCE',
          severity: 'HIGH',
          title: 'High Customer Credit Threshold',
          description: `${cust.name} balance reached ₹${cust.balance}. Consider requesting partial settlement.`,
          relatedId: cust.id,
          amount: cust.balance,
          category: 'credit'
        });
      }
    }
  }

  checkAnomaliesForNewExpense(expense) {
    // Check if expense is 3x higher than average
    const avgExpense = 600;
    if (expense.amount > avgExpense * 3.5) {
      this.createAlert({
        type: 'UNUSUAL_EXPENSE',
        severity: 'HIGH',
        title: 'High Unusual Expense Amount',
        description: `Expense of ₹${expense.amount} (${expense.category}) is unusually higher than typical records.`,
        relatedId: expense.id,
        amount: expense.amount,
        category: expense.category
      });
    }
  }

  createAlert(alertData) {
    if (!this.state.alerts) this.state.alerts = [];
    const alert = {
      id: 'alt-' + Date.now(),
      ...alertData,
      status: 'ACTIVE',
      detectedAt: new Date().toISOString()
    };
    this.state.alerts.unshift(alert);
    this.persist();
    return alert;
  }

  confirmAlert(alertId) {
    const alt = this.state.alerts.find(a => a.id === alertId);
    if (alt) {
      alt.status = 'CONFIRMED';
      this.persist();
    }
  }

  dismissAlert(alertId) {
    const alt = this.state.alerts.find(a => a.id === alertId);
    if (alt) {
      alt.status = 'DISMISSED';
      this.persist();
    }
  }

  // Summary Metrics calculation
  getMetrics() {
    const todayStr = new Date().toDateString();

    const todaySalesList = this.state.sales.filter(s => new Date(s.timestamp).toDateString() === todayStr);
    const todaySales = todaySalesList.reduce((acc, s) => acc + s.amount, 0);

    const todayExpensesList = this.state.expenses.filter(e => new Date(e.timestamp).toDateString() === todayStr);
    const todayExpenses = todayExpensesList.reduce((acc, e) => acc + e.amount, 0);

    const estimatedProfit = todaySales - todayExpenses;
    const pendingUdhaar = this.state.customers.reduce((acc, c) => acc + (c.balance || 0), 0);
    const totalTransactions = todaySalesList.length + todayExpensesList.length;

    // Cash in hand (today's cash sales - today's expenses)
    const cashSales = todaySalesList
      .filter(s => s.paymentMode === 'cash')
      .reduce((acc, s) => acc + s.amount, 0);
    const cashInHand = Math.max(0, cashSales - todayExpenses);

    const activeAlertsCount = (this.state.alerts || []).filter(a => a.status === 'ACTIVE').length;

    return {
      todaySales,
      todayExpenses,
      estimatedProfit,
      pendingUdhaar,
      totalTransactions,
      cashInHand,
      todaySalesCount: todaySalesList.length,
      todayExpensesCount: todayExpensesList.length,
      activeAlertsCount
    };
  }

  // 7-day Sales & Expense Trend
  getWeeklyTrend() {
    const days = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toDateString();
      const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });

      const daySales = this.state.sales
        .filter(s => new Date(s.timestamp).toDateString() === dateStr)
        .reduce((sum, s) => sum + s.amount, 0);

      const dayExpenses = this.state.expenses
        .filter(e => new Date(e.timestamp).toDateString() === dateStr)
        .reduce((sum, e) => sum + e.amount, 0);

      days.push({
        label,
        date: dateStr,
        sales: daySales,
        expenses: dayExpenses
      });
    }

    return days;
  }

  // Expense Category Breakdown
  getExpenseCategoryBreakdown() {
    const totals = {};
    for (const exp of this.state.expenses) {
      const cat = exp.category || 'misc';
      totals[cat] = (totals[cat] || 0) + exp.amount;
    }
    return totals;
  }

  // Payment Mode Distribution
  getPaymentModeBreakdown() {
    const totals = { cash: 0, upi: 0, credit: 0, card: 0 };
    for (const sale of this.state.sales) {
      const mode = sale.paymentMode || 'cash';
      totals[mode] = (totals[mode] || 0) + sale.amount;
    }
    return totals;
  }

  // Update Settings
  updateSettings(newSettings) {
    this.state.settings = { ...this.state.settings, ...newSettings };
    this.persist();
    return this.state.settings;
  }
}

// Export to window
if (typeof window !== 'undefined') {
  window.KuralStore = KuralStore;
}
