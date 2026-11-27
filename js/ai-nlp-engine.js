// KuralSync - AI Multilingual Natural Language Processing & Transaction Extraction Engine
class KuralAIEngine {
  constructor() {
    this.indicNumbers = {
      // Tamil
      'நூறு': 100, 'இருநூறு': 200, 'முந்நூறு': 300, 'ஐந்நூறு': 500, 'ஐநூறு': 500,
      'ஆயிரம்': 1000, 'இரண்டாயிரம்': 2000, 'மூன்றாயிரம்': 3000, 'ஐயாயிரம்': 5000, 'பத்தாயிரம்': 10000, 'லட்சம்': 100000,
      'ஒன்று': 1, 'இரண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5, 'பத்து': 10, 'இருபது': 20, 'ஐம்பது': 50,
      
      // Hindi / Marathi
      'सौ': 100, 'दो सौ': 200, 'तीन सौ': 300, 'चार सौ': 400, 'पांच सौ': 500, 'पाँच सौ': 500,
      'हज़ार': 1000, 'हजार': 1000, 'दो हज़ार': 2000, 'दो हजार': 2000, 'तीन हज़ार': 3000, 'पांच हज़ार': 5000, 'पाँच हज़ार': 5000, 'दस हज़ार': 10000, 'लाख': 100000,
      'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'दस': 10, 'बीस': 20, 'पचास': 50,

      // Telugu
      'వంద': 100, 'రెండు వందలు': 200, 'ఐదు వందలు': 500,
      'వెయ్యి': 1000, 'రెండు వేలు': 2000, 'ఐదు వేలు': 5000, 'పది వేలు': 10000, 'లక్ష': 100000,

      // English words
      'hundred': 100, 'two hundred': 200, 'three hundred': 300, 'four hundred': 400, 'five hundred': 500,
      'thousand': 1000, 'two thousand': 2000, 'three thousand': 3000, 'five thousand': 5000, 'ten thousand': 10000, 'lakh': 100000
    };

    this.categoryKeywords = {
      inventory: ['stock', 'inventory', 'சரக்கு', 'பொருட்கள்', 'माल', 'सामान', 'సరుకులు', 'സാധനങ്ങൾ', 'ಖರೀದಿ', 'মুদিখানা'],
      rent: ['rent', 'வாடகை', 'கடை வாடகை', 'किराया', 'दुकान का किराया', 'అద్దె', 'വാടക', 'ಬಾಡಿಗೆ', 'ভাড়া'],
      utilities: ['current bill', 'electricity', 'water', 'மின்சாரம்', 'மின் கட்டணம்', 'தண்ணீர்', 'बिजली', 'पानी बिल', 'కరెంట్ బిల్లు', 'വൈദ്യുതി'],
      salary: ['salary', 'wage', 'சம்பளம்', 'கூலி', 'ஊதியம்', 'वेतन', 'पगार', 'జీతం', 'ശമ്പളം', 'ವೇತನ', 'দরমহা'],
      tea_snacks: ['tea', 'chai', 'coffee', 'snacks', 'biscuit', 'டீ', 'காபி', 'பிஸ்கட்', 'சிற்றுண்டி', 'चाय', 'नाश्ता', 'दूध', 'milk', 'பால்', 'టీ', 'സ്നാക്സ്'],
      transport: ['auto', 'freight', 'transport', 'diesel', 'petrol', 'ஆட்டோ', 'டீசல்', 'பெட்ரோல்', 'ભાડું', 'गाड़ी भाड़ा', 'రవాణా', 'പെട്രോൾ'],
      maintenance: ['repair', 'service', 'பழுது', 'பராமரிப்பு', 'मरम्मत', 'റിപ്പയർ', 'ದುರಸ್ತಿ', 'মেরামত']
    };
  }

  // Detect script and language from text
  detectLanguage(text) {
    if (!text || typeof text !== 'string') return 'en';
    const trimmed = text.trim();

    // Check Unicode ranges for Indic scripts
    if (/[\u0B80-\u0BFF]/.test(trimmed)) return 'ta'; // Tamil
    if (/[\u0900-\u097F]/.test(trimmed)) {
      // Devanagari could be Hindi or Marathi.
      if (/(झाली|केली|दिला|आहे|खर्च झाला|दाखवा)/i.test(trimmed)) return 'mr';
      return 'hi';
    }
    if (/[\u0C00-\u0C7F]/.test(trimmed)) return 'te'; // Telugu
    if (/[\u0D00-\u0D7F]/.test(trimmed)) return 'ml'; // Malayalam
    if (/[\u0C80-\u0CFF]/.test(trimmed)) return 'kn'; // Kannada
    if (/[\u0980-\u09FF]/.test(trimmed)) {
      // Bengali or Assamese
      if (/(হ’ল|দিলোঁ|কৰক|কওক|প্ৰতিবেদন)/i.test(trimmed)) return 'as';
      return 'bn';
    }
    if (/[\u0A80-\u0AFF]/.test(trimmed)) return 'gu'; // Gujarati
    if (/[\u0A00-\u0A7F]/.test(trimmed)) return 'pa'; // Punjabi
    if (/[\u0B00-\u0B7F]/.test(trimmed)) return 'or'; // Odia
    if (/[\u0600-\u06FF]/.test(trimmed)) return 'ur'; // Urdu

    // Romanized Indic (Tanglish / Hinglish)
    if (/(vithen|vilpanai|kuduthen|vaanginen|selavu|kadan|aachu|aachu|annankku)/i.test(trimmed)) return 'ta';
    if (/(aaj|bikri|hua|diya|liya|kharcha|bhai|udhari|dost|hisaab)/i.test(trimmed)) return 'hi';
    if (/(ammakam|ammakaalu|appu|karchu|ichaanu|theerchaadu)/i.test(trimmed)) return 'te';

    return 'en';
  }

  // Parse numeric amount from text (digits, k suffixes, Indic words)
  extractAmount(text) {
    if (!text) return null;

    // 1. Direct digits with rupee symbols or currency tags: ₹2000, Rs. 500, 2000 rupees, 500 ரூபாய்
    const digitMatch = text.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:k|thousand|rupees|rupee|ரூபாய்|ரூ|रुपये|रुपया|రూపాయలు|రూ|രൂപ|ರೂಪಾಯಿ|টাকা|રુપિયા|ਰੁਪਏ|ଟଙ୍କା|টকা)?/i);
    if (digitMatch && digitMatch[1]) {
      let num = parseFloat(digitMatch[1].replace(/,/g, ''));
      // Check for 'k' suffix e.g. 2k
      if (/(\d+)\s*k\b/i.test(text)) {
        const kMatch = text.match(/(\d+)\s*k\b/i);
        if (kMatch) num = parseFloat(kMatch[1]) * 1000;
      }
      if (!isNaN(num) && num > 0) return num;
    }

    // 2. Indic written words matching
    for (const [word, val] of Object.entries(this.indicNumbers)) {
      if (text.includes(word)) {
        return val;
      }
    }

    // 3. Fallback: Any standalone number
    const standalone = text.match(/\b(\d+)\b/);
    if (standalone) {
      const num = parseInt(standalone[1], 10);
      if (num >= 5 && num <= 10000000) return num;
    }

    return null;
  }

  // Extract customer name if mentioned in sentence
  extractCustomer(text, knownCustomers = []) {
    if (!text) return null;

    // Check against existing database customers first
    for (const c of knownCustomers) {
      const regex = new RegExp(`\\b${c.name}\\b`, 'i');
      if (regex.test(text)) {
        return c.name;
      }
    }

    // Common Indian names list for extraction
    const commonNames = [
      'Ramesh', 'Suresh', 'Priya', 'Rajesh', 'Anita', 'Mohammed', 'Anil', 'Murugan', 'Karthik',
      'Vijay', 'Lakshmi', 'Ganesh', 'Kumar', 'Sundar', 'Saravanan', 'Deepak', 'Manoj',
      'ரமேஷ்', 'சுரேஷ்', 'பிரியா', 'ராஜேஷ்', 'அனிதா', 'முகமது', 'முருகன்', 'கார்த்திக்',
      'सुरेश', 'रमेश', 'प्रिया', 'राजेश', 'अनिल', 'गणेश', 'दीपक',
      'రమేష్', 'సురేష్', 'ప్రియ', 'రాజేష్'
    ];

    for (const name of commonNames) {
      if (text.includes(name)) {
        return name;
      }
    }

    // Patterns like "Gave credit to <Name>", "<Name> அண்ணன்", "<Name> जी को", "<Name> గారికి"
    const patterns = [
      /(?:to|from|credit to|debt to|paid to)\s+([A-Z][a-z]+)/i,
      /([A-Z][a-z]+)\s+(?:bhai|ji|annan|anna|garu|saab)/i,
      /([^\s]+)\s+(?:அண்ணன்|அக்கா|அவர்களுக்கு|கடன்)/,
      /([^\s]+)\s+(?:जी|भाई|को|से)/,
      /([^\s]+)\s+(?:గారికి|గారు)/
    ];

    for (const pat of patterns) {
      const match = text.match(pat);
      if (match && match[1] && match[1].length > 2) {
        return match[1].trim();
      }
    }

    return null;
  }

  // Detect payment mode (Cash, UPI, Credit, Card)
  extractPaymentMode(text) {
    if (!text) return 'cash';
    const lower = text.toLowerCase();
    if (/(upi|gpay|google pay|phonepe|paytm|online|qr code|யுபிஐ|ஜிபே|போன்பே|यूपीआई|फोनपे)/i.test(lower)) {
      return 'upi';
    }
    if (/(credit|udhaar|kadan|baki|debt|கடன்|பாக்கி|उधार|బాకీ|అప్పు)/i.test(lower)) {
      return 'credit';
    }
    if (/(card|swipe|debit card|credit card|கார்டு|कार्ड)/i.test(lower)) {
      return 'card';
    }
    return 'cash';
  }

  // Identify Item or Notes
  extractItemOrNotes(text, intent) {
    if (!text) return '';

    // Check known categories
    for (const [cat, words] of Object.entries(this.categoryKeywords)) {
      for (const w of words) {
        if (text.toLowerCase().includes(w.toLowerCase())) {
          return w;
        }
      }
    }

    // Common grocery / business items
    const items = [
      'milk', 'பால்', 'दूध', 'పాలు',
      'tea', 'டீ', 'चाय', 'టీ',
      'rice', 'அரிசி', 'चावल', 'బియ్యం',
      'oil', 'எண்ணெய்', 'तेल', 'నూనె',
      'sugar', 'சர்க்கரை', 'चीनी', 'చక్కెర',
      'biscuits', 'பிஸ்கட்', 'बिस्कुट',
      'vegetables', 'காய்கறி', 'सब्जी',
      'electricity bill', 'மின் கட்டணம்', 'बिजली बिल',
      'shop rent', 'கடை வாடகை', 'दुकान किराया'
    ];

    for (const item of items) {
      if (text.toLowerCase().includes(item.toLowerCase())) {
        return item;
      }
    }

    // Fallback: Clean sentence of action words and numbers
    let cleaned = text
      .replace(/(?:₹|rs\.?|inr)?\s*\d+(?:,\d+)*(?:\.\d+)?/gi, '')
      .replace(/(விற்பனை|விற்றது|செலவு|செலவாச்சு|கடன்|உதவி|ரூபாய்|விற்பனை நடந்தது|நடந்தது|வாங்கியது|வாங்கினேன்)/gi, '')
      .replace(/(बिक्री|हुई|बिका|खर्चा|खर्च|उधार|दिया|खरीदा|रुपये)/gi, '')
      .replace(/(today|sales|sale|worth|expense|spent|bought|rupees|made|credit|debt)/gi, '')
      .trim();

    return cleaned.length > 2 && cleaned.length < 30 ? cleaned : '';
  }

  // Detect expense category
  extractCategory(text) {
    const lower = text.toLowerCase();
    for (const [cat, keywords] of Object.entries(this.categoryKeywords)) {
      for (const k of keywords) {
        if (lower.includes(k.toLowerCase())) {
          return cat;
        }
      }
    }
    return 'misc';
  }

  // Main NLP Analysis function
  processVoiceInput(rawText, activeLang = 'ta', knownCustomers = []) {
    if (!rawText || !rawText.trim()) {
      return {
        success: false,
        error: 'EMPTY_INPUT',
        confidence: 0
      };
    }

    const text = rawText.trim();
    const detectedLang = this.detectLanguage(text) || activeLang;
    const amount = this.extractAmount(text);
    const customer = this.extractCustomer(text, knownCustomers);
    const paymentMode = this.extractPaymentMode(text);
    const item = this.extractItemOrNotes(text);
    const category = this.extractCategory(text);

    // Intent Detection
    let intent = 'UNKNOWN';
    let confidence = 40;

    // 1. Report queries
    if (/(அறிக்கை|கணக்கு|ரிப்போர்ட்|நிலவரம்|रिपोर्ट|हिसाब|निవేదిక|రిపోర్ట్|റിപ്പോർട്ട്|ವರದಿ|রিপোর্ট|अहवाल|રિપોર્ટ|ਰਿਪੋਰਟ|ରିପୋର୍ଟ|প্ৰতিবেদন|رپورٹ|report|summary|how much sales|today's sale)/i.test(text)) {
      intent = 'QUERY_REPORT';
      confidence = 95;
    }
    // 2. Customer Debt repayment (Payment Received)
    else if (/(திருப்பிக் கொடுத்தார்|திரும்பி தந்தார்|திருப்பி|வசூல்|அடைத்தார்|वापस दिया|जमा किया|चुकाया|తీర్చాడు|తిరిగి ఇచ్చాడు|తిరిകെ തന്നു|হিন্দිරುಗಿಸಿದರು|ফেরত দিল|परत केली|જમા કરાવ્યા|ਵਾਪਸ ਕੀਤਾ|ଫେରାଇଲେ|ঘুৰাই দিলে|واپس دیا|returned debt|cleared debt|paid back|repaid)/i.test(text)) {
      intent = 'RECEIVE_PAYMENT';
      confidence = amount ? 92 : 75;
    }
    // 3. Customer Udhaar / Credit Given
    else if (/(கடன் வாங்கினார்|கடன் கொடுத்தேன்|கடன்|பாக்கி|உத்தரி|உதாரி|उधार दिया|उधारी|बाकी|అప్పు ఇచ్చాను|అప్పు|బాకీ|കടം കൊടുത്തു|കടം|ಸಾಲ ಕೊಟ್ಟೆ|ಸಾಲ|বাকি দিলাম|বাকি|उधार दिले|उधार આપ્યા|ਉਧਾਰ ਦਿੱਤਾ|ଉଧାର ଦେଲି|বাকী দিলোঁ|ادھار دیا|gave credit|credit to|udhaar)/i.test(text)) {
      intent = 'ADD_UDHAAR_CREDIT';
      confidence = (amount && customer) ? 96 : (amount ? 85 : 65);
    }
    // 4. Expense Entry
    else if (/(செலவாச்சு|செலவு|வாங்கினேன்|கொடுத்தேன்|செலவழித்தேன்|கட்டணம்|खर्चा|खर्च|खरीदा|दिया|बिल|కొన్నాను|ఖర్చు|చెల్లించాను|ചെലവ്|വാങ്ങി|ಖರ್ಚು|ಕೊಂಡುಕೊಂಡೆ|খরচ|কিনলাম|खर्च झाला|ખર્ચ થયો|ਖਰਚ ਹੋਏ|ଖର୍ଚ୍ଚ ହେଲା|খৰচ হ’ল|خرچ ہوئے|expense|spent|paid for|bought|purchase|cost)/i.test(text)) {
      intent = 'ADD_EXPENSE';
      confidence = amount ? 95 : 70;
    }
    // 5. Sales Entry
    else if (/(விற்பனை|விற்றது|வித்தேன்|சேல்ஸ்|நடந்தது|விற்பனை நடந்தது|बिक्री|बिका|बेचा|सेल|हुई|అమ్మకాలు|అమ్మకం|విక్రయం|വിൽപ്പന|ಮಾರಾಟ|ಮಾರಿದೆ|বিক্রি|विक्री झाली|વેચાણ થયું|ਵਿਕਰੀ ਹੋਈ|ବିକ୍ରି ହେଲା|বিক্ৰী হ’ল|فروخت ہوئی|sale|sales|sold|revenue|earned)/i.test(text)) {
      intent = 'ADD_SALE';
      confidence = amount ? 95 : 70;
    }
    // Fallback: If amount exists and mentions person -> credit, else if grocery item -> expense/sale
    else if (amount) {
      if (customer) {
        intent = 'ADD_UDHAAR_CREDIT';
        confidence = 80;
      } else {
        intent = 'ADD_SALE';
        confidence = 70;
      }
    }

    return {
      success: intent !== 'UNKNOWN' && amount !== null,
      rawText: text,
      language: detectedLang,
      intent,
      confidence,
      entities: {
        amount,
        customer,
        item: item || (intent === 'ADD_EXPENSE' ? 'Business Expense' : 'General Sale'),
        category: intent === 'ADD_EXPENSE' ? category : 'sales',
        paymentMode: intent === 'ADD_UDHAAR_CREDIT' ? 'credit' : paymentMode,
        timestamp: new Date().toISOString()
      }
    };
  }
}

// Export to window
if (typeof window !== 'undefined') {
  window.KuralAIEngine = KuralAIEngine;
}
