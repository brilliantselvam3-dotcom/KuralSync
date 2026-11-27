# KuralSync – AI-Powered Multilingual Voice Business Assistant
> **"Your Voice. Your Language. Your Business."**
> **"உங்கள் குரல். உங்கள் மொழி. உங்கள் வணிகம்."**

KuralSync is an AI-powered, multilingual voice-first business management platform designed for Indian small shop owners, grocery stores (Kirana), tea shops, street vendors, and local enterprises across India. It eliminates complex typing and digital forms by enabling owners to run their entire business through natural conversations in their regional languages.

---

## 🌟 Highlights

- **13 Indian Languages Supported**:
  - Tamil (தமிழ்)
  - Hindi (हिन्दी)
  - Telugu (తెలుగు)
  - Malayalam (മലയാളം)
  - Kannada (ಕನ್ನಡ)
  - Bengali (বাংলা)
  - Marathi (मराठी)
  - Gujarati (ગુજરાતી)
  - Punjabi (ਪੰਜਾਬੀ)
  - Odia (ଓଡ଼ିଆ)
  - Assamese (অসমীয়া)
  - Urdu (اردو)
  - English

- **Voice-First Experience**:
  - Large animated microphone with interactive states: `LISTENING`, `PROCESSING`, `CONFIRMING`, `SPEAKING`.
  - Real-time animated audio waveform visualizer using HTML5 Canvas.
  - Native Web Speech API integration (`SpeechRecognition` & `SpeechSynthesis`).
  - Interactive **1-Click Voice Test Simulator** with sample regional commands for testing without mic hardware.
  - Spoken audio confirmation responses in the user's selected language.

- **Intelligent AI NLP Engine**:
  - Extracts transactional intents: `ADD_SALE`, `ADD_EXPENSE`, `ADD_UDHAAR_CREDIT`, `RECEIVE_PAYMENT`, `QUERY_REPORT`.
  - Extracts entities: Amount (digits & native Indic numerals/words), Customer name, Item/Category, Payment mode (Cash, UPI, Credit, Card).
  - Handles mixed language queries (Tanglish, Hinglish).
  - **Financial Safety**: Pre-transaction confirmation modal ensures no uncertain financial data is saved without user review.

- **Core Business Modules**:
  1. **Main Dashboard**: Real-time sales, expenses, estimated profit, and pending Udhaar with 7-day trend and payment distribution charts.
  2. **Sales Management**: Record and filter sales (Cash, UPI/GPay, Credit/Udhaar, Card).
  3. **Expense Management**: Categorize spending (Stock, Rent, Bills, Salary, Tea & Snacks, Transport, Maintenance).
  4. **Customer Ledger (Udhaar Khata)**: Digital credit book with 1-click WhatsApp payment reminder generator in regional languages.
  5. **Reports & Analytics**: Visual P&L summary, weekly trend bar chart, expense categories donut chart, and printable reports.
  6. **Voice Audit Trail**: Complete log of recognized speech, detected intents, extracted entities, and confidence scores.
  7. **Business Settings**: Shop profile, language switcher, voice speed controls, and demo data reset.

---

## 🚀 How to Open and Run

### Option 1: Direct Browser Access
Open the `index.html` file in your preferred browser:
```bash
open /Users/brilliantselvam/.gemini/antigravity/scratch/kuralsync/index.html
```

### Option 2: Local Web Server
A local server is running on:
```
http://localhost:5173
```
Or start anytime with:
```bash
cd /Users/brilliantselvam/.gemini/antigravity/scratch/kuralsync
python3 -m http.server 5173
```

---

## 🎙️ Sample Spoken Commands by Language

| Language | Example Spoken Command | Extracted Action |
|---|---|---|
| **Tamil** | *"இன்று 2000 ரூபாய்க்கு விற்பனை நடந்தது."* | Sales: ₹2,000 (Cash) |
| **Tamil** | *"ரமேஷ் அண்ணன் ₹500 கடன் வாங்கினார்"* | Udhaar Credit: Ramesh ₹500 |
| **Tamil** | *"பால் பாக்கெட் வாங்க ₹250 செலவாச்சு"* | Expense: ₹250 (Tea & Snacks) |
| **Hindi** | *"आज 2000 रुपये की बिक्री हुई।"* | Sales: ₹2,000 (Cash) |
| **Hindi** | *"सुरेश जी को 500 रुपये का उधार दिया"* | Udhaar Credit: Suresh ₹500 |
| **Telugu** | *"ఈరోజు 2000 రూపాయల అమ్మకాలు జరిగాయి."* | Sales: ₹2,000 (Cash) |
| **English** | *"Today I made sales worth 2000 rupees."* | Sales: ₹2,000 (Cash) |
| **Tanglish / Hinglish** | *"Ramesh-kku 500 credit kuduthen"* / *"Aaj 3000 ka sales hua"* | Credit / Sales entry |

---

## 📁 Project Architecture

```
kuralsync/
├── index.html              # Modern responsive HTML5 application shell & modals
├── css/
│   └── app.css             # Deep Navy, White & Teal SaaS design system
├── js/
│   ├── translations.js     # 13 Indian languages dictionary & spoken voice prompts
│   ├── ai-nlp-engine.js    # Rule-based Indic NLP & transaction entity parser
│   ├── speech-engine.js    # Web Speech API, waveform visualizer & test simulator
│   ├── store.js            # LocalStorage state management & Kirana store seed data
│   ├── charts.js           # Responsive HTML5 Canvas charts (zero CDN dependencies)
│   └── app.js              # UI controller, event delegation, and workflow routing
└── README.md               # Documentation and usage guide
```
