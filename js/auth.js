// KuralSync - Authentication & User Session Manager
// Features: Pure JS SHA-256 Hashing with Salt, OTP Verification, Data Isolation, Onboarding

class KuralAuth {
  constructor() {
    this.USERS_STORAGE_KEY = 'kuralsync_auth_users_v1';
    this.SESSION_STORAGE_KEY = 'kuralsync_auth_session_v1';
    this.currentUser = null;
    this.pendingSignup = null;
    this.pendingRecovery = null;
    this.onAuthStateChangeCallbacks = [];

    this.initUsersStore();
    this.restoreSession();
  }

  // Pure JavaScript SHA-256 implementation (works in all environments, file://, localhost, etc.)
  sha256(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    const lengthProperty = 'length';
    let i, j;
    let result = '';

    const words = [];
    const asciiBitLength = ascii[lengthProperty] * 8;

    let hash = [];
    let k = [];
    let primeCounter = 0;

    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = 0; i < 313; i += candidate) {
          isComposite[i] = candidate;
        }
        hash[primeCounter] = (mathPow(candidate, .5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += '\x80';
    while (ascii[lengthProperty] % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii[lengthProperty]; i++) {
      j = ascii.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words[lengthProperty]] = ((asciiBitLength / maxWord) | 0);
    words[words[lengthProperty]] = (asciiBitLength) | 0;

    for (j = 0; j < words[lengthProperty];) {
      const w = words.slice(j, j += 16);
      const oldHash = hash.slice(0, 8);

      for (i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];

        const a = hash[0], e = hash[4];
        const temp1 = hash[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0
          );
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }

      for (i = 0; i < 8; i++) {
        hash[i] = (hash[i] + oldHash[i]) | 0;
      }
    }

    for (i = 0; i < 8; i++) {
      for (let i2 = 3; i2 >= 0; i2--) {
        const c = (hash[i] >> (i2 * 8)) & 255;
        result += ((c < 16) ? '0' : '') + c.toString(16);
      }
    }
    return result;
  }

  // Pre-seed default demo account and auto-heal if outdated
  initUsersStore() {
    try {
      let users = this.getUsers();
      const demoSalt = 'kural_demo_salt_2026';
      const demoHash = this.sha256('Kural@123' + demoSalt);

      const demoUserIdx = users.findIndex(u => u.id === 'demo_user_1' || (u.email && u.email.toLowerCase() === 'demo@kuralsync.in'));
      if (demoUserIdx === -1) {
        users.unshift({
          id: 'demo_user_1',
          name: 'Selvam',
          email: 'demo@kuralsync.in',
          mobile: '9840123456',
          salt: demoSalt,
          passwordHash: demoHash,
          onboarded: true,
          shopName: 'Sri Murugan Provisions & Kirana',
          businessCategory: 'retail_grocery',
          businessType: 'retail_grocery',
          language: 'ta',
          city: 'Chennai',
          createdAt: '2026-01-01T00:00:00.000Z'
        });
        this.saveUsers(users);
      } else {
        // Auto-heal demo user password hash and onboarded flag if missing or outdated
        users[demoUserIdx].id = 'demo_user_1';
        users[demoUserIdx].salt = demoSalt;
        users[demoUserIdx].passwordHash = demoHash;
        users[demoUserIdx].onboarded = true;
        if (!users[demoUserIdx].businessCategory) {
          users[demoUserIdx].businessCategory = 'retail_grocery';
        }
        this.saveUsers(users);
      }
    } catch (e) {
      console.warn('Auth users store init error:', e);
    }
  }

  getUsers() {
    try {
      const data = localStorage.getItem(this.USERS_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  saveUsers(users) {
    try {
      localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (e) {
      console.error('Failed to save users:', e);
    }
  }

  // Cryptographic SHA-256 password hashing with salt
  async hashPassword(password, salt) {
    return this.sha256(password + salt);
  }

  generateSalt() {
    return 'salt_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
  }

  // Restore authenticated session from localStorage or sessionStorage
  restoreSession() {
    try {
      const sessionStr = localStorage.getItem(this.SESSION_STORAGE_KEY) || sessionStorage.getItem(this.SESSION_STORAGE_KEY);
      if (sessionStr) {
        const session = JSON.parse(sessionStr);
        if (session.expiresAt && Date.now() < session.expiresAt) {
          const users = this.getUsers();
          const user = users.find(u => u.id === session.userId);
          if (user) {
            this.currentUser = user;
            return;
          }
        }
      }
    } catch (e) {
      console.warn('Session restore error:', e);
    }
    this.currentUser = null;
  }

  // LOGIN FLOW
  async login(identifier, password, rememberMe = true) {
    const rawId = (identifier || '').trim();
    const cleanId = rawId.toLowerCase();
    const cleanDigits = rawId.replace(/\D/g, '');
    const clean10 = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : cleanDigits;
    const users = this.getUsers();

    const user = users.find(u => {
      if (u.email && u.email.toLowerCase() === cleanId) return true;
      if (u.mobile) {
        const uDigits = u.mobile.replace(/\D/g, '');
        const u10 = uDigits.length >= 10 ? uDigits.slice(-10) : uDigits;
        if (clean10 && u10 && clean10 === u10) return true;
      }
      return false;
    });

    if (!user) {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }

    const calculatedHash = await this.hashPassword(password, user.salt);
    const calculatedHashTrimmed = await this.hashPassword((password || '').trim(), user.salt);

    const isMatch = (calculatedHash === user.passwordHash) ||
      (calculatedHashTrimmed === user.passwordHash) ||
      (user.id === 'demo_user_1' && ((password || '').trim() === 'Kural@123'));

    if (!isMatch) {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }

    // Authentication Successful: Create Session
    const sessionToken = 'kural_tk_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = Date.now() + (rememberMe ? 30 * 24 * 3600 * 1000 : 24 * 3600 * 1000);
    const sessionData = {
      token: sessionToken,
      userId: user.id,
      expiresAt,
      rememberMe
    };

    if (rememberMe) {
      localStorage.setItem(this.SESSION_STORAGE_KEY, JSON.stringify(sessionData));
      sessionStorage.removeItem(this.SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(this.SESSION_STORAGE_KEY, JSON.stringify(sessionData));
      localStorage.removeItem(this.SESSION_STORAGE_KEY);
    }

    this.currentUser = user;
    this.notifyAuthState();
    return { success: true, user, onboarded: !!user.onboarded };
  }

  // SIGNUP STEP 1: Validate and issue OTP
  async initiateSignup({ name, mobile, email, password, confirmPassword, agreeTerms }) {
    if (!agreeTerms) {
      return { success: false, error: 'TERMS_REQUIRED' };
    }
    if (!name || name.trim().length < 2) {
      return { success: false, error: 'INVALID_NAME' };
    }
    const cleanMobile = (mobile || '').replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      return { success: false, error: 'INVALID_MOBILE' };
    }
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'INVALID_EMAIL' };
    }
    if (!password || password.length < 6) {
      return { success: false, error: 'PASSWORD_TOO_SHORT' };
    }
    if (password !== confirmPassword) {
      return { success: false, error: 'PASSWORD_MISMATCH' };
    }

    // Check uniqueness
    const users = this.getUsers();
    const clean10 = cleanMobile.slice(-10);
    const exists = users.some(u => {
      const matchEmail = u.email && u.email.toLowerCase() === cleanEmail;
      const uDigits = (u.mobile || '').replace(/\D/g, '');
      const matchMobile = uDigits.slice(-10) === clean10;
      return matchEmail || matchMobile;
    });

    if (exists) {
      return { success: false, error: 'USER_EXISTS' };
    }

    // Generate 4-digit verification OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    this.pendingSignup = {
      name: name.trim(),
      mobile: cleanMobile,
      email: cleanEmail,
      password,
      otp,
      otpExpiresAt: Date.now() + 5 * 60 * 1000
    };

    const maskedMobile = cleanMobile.substring(0, 2) + '******' + cleanMobile.slice(-2);
    return {
      success: true,
      otp,
      maskedMobile
    };
  }

  // SIGNUP STEP 2: Verify OTP and create user
  async verifyOtpAndCreateUser(enteredOtp) {
    if (!this.pendingSignup) {
      return { success: false, error: 'NO_PENDING_SIGNUP' };
    }
    if (Date.now() > this.pendingSignup.otpExpiresAt) {
      return { success: false, error: 'OTP_EXPIRED' };
    }
    if (enteredOtp.trim() !== this.pendingSignup.otp) {
      return { success: false, error: 'INVALID_OTP' };
    }

    // Create user
    const salt = this.generateSalt();
    const passwordHash = await this.hashPassword(this.pendingSignup.password, salt);
    const newUser = {
      id: 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
      name: this.pendingSignup.name,
      mobile: this.pendingSignup.mobile,
      email: this.pendingSignup.email,
      salt,
      passwordHash,
      onboarded: false,
      shopName: '',
      businessCategory: 'retail_grocery',
      businessType: 'retail_grocery',
      language: 'ta',
      city: '',
      createdAt: new Date().toISOString()
    };

    const users = this.getUsers();
    users.push(newUser);
    this.saveUsers(users);

    const rawPassword = this.pendingSignup.password;
    this.pendingSignup = null;

    // Auto-login the new user
    return await this.login(newUser.email, rawPassword, true);
  }

  // ONBOARDING: Complete shop details for new user
  async completeOnboarding({ shopName, businessCategory, businessType, ownerName, language, city }) {
    if (!this.currentUser) {
      return { success: false, error: 'NOT_AUTHENTICATED' };
    }
    if (!shopName || shopName.trim().length < 2) {
      return { success: false, error: 'INVALID_SHOP_NAME' };
    }

    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === this.currentUser.id);
    if (idx === -1) {
      return { success: false, error: 'USER_NOT_FOUND' };
    }

    const cat = businessCategory || businessType || 'retail_grocery';
    users[idx].shopName = shopName.trim();
    users[idx].businessCategory = cat;
    users[idx].businessType = cat;
    users[idx].name = (ownerName || users[idx].name).trim();
    users[idx].language = language || 'ta';
    users[idx].city = (city || '').trim();
    users[idx].onboarded = true;

    this.saveUsers(users);
    this.currentUser = users[idx];
    this.notifyAuthState();

    return { success: true, user: this.currentUser };
  }

  // Update business category anytime from settings
  updateUserCategory(newCategory) {
    if (!this.currentUser) return;
    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === this.currentUser.id);
    if (idx !== -1) {
      users[idx].businessCategory = newCategory;
      users[idx].businessType = newCategory;
      this.currentUser.businessCategory = newCategory;
      this.currentUser.businessType = newCategory;
      this.saveUsers(users);
      this.notifyAuthState();
    }
  }

  // PASSWORD RECOVERY: Initiate with OTP
  async initiatePasswordRecovery(identifier) {
    const rawId = (identifier || '').trim();
    const cleanId = rawId.toLowerCase();
    const cleanDigits = rawId.replace(/\D/g, '');
    const clean10 = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : cleanDigits;
    const users = this.getUsers();

    const user = users.find(u => {
      if (u.email && u.email.toLowerCase() === cleanId) return true;
      if (u.mobile) {
        const uDigits = u.mobile.replace(/\D/g, '');
        const u10 = uDigits.length >= 10 ? uDigits.slice(-10) : uDigits;
        if (clean10 && u10 && clean10 === u10) return true;
      }
      return false;
    });

    if (!user) {
      return { success: false, error: 'USER_NOT_FOUND' };
    }

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    this.pendingRecovery = {
      userId: user.id,
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000
    };

    const target = user.email || user.mobile;
    return { success: true, otp, target, user };
  }

  // PASSWORD RECOVERY: Reset password with OTP
  async resetPassword(enteredOtp, newPassword) {
    if (!this.pendingRecovery) {
      return { success: false, error: 'NO_PENDING_RECOVERY' };
    }
    if (Date.now() > this.pendingRecovery.expiresAt) {
      return { success: false, error: 'OTP_EXPIRED' };
    }
    if (enteredOtp.trim() !== this.pendingRecovery.otp) {
      return { success: false, error: 'INVALID_OTP' };
    }
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'PASSWORD_TOO_SHORT' };
    }

    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === this.pendingRecovery.userId);
    if (idx === -1) {
      return { success: false, error: 'USER_NOT_FOUND' };
    }

    const salt = this.generateSalt();
    const passwordHash = await this.hashPassword(newPassword, salt);
    users[idx].salt = salt;
    users[idx].passwordHash = passwordHash;
    this.saveUsers(users);

    this.pendingRecovery = null;
    return { success: true };
  }

  // LOGOUT
  logout() {
    this.currentUser = null;
    localStorage.removeItem(this.SESSION_STORAGE_KEY);
    sessionStorage.removeItem(this.SESSION_STORAGE_KEY);
    this.notifyAuthState();
  }

  // Check state
  isAuthenticated() {
    return !!this.currentUser;
  }

  getCurrentUser() {
    return this.currentUser;
  }

  onAuthStateChange(cb) {
    this.onAuthStateChangeCallbacks.push(cb);
  }

  notifyAuthState() {
    this.onAuthStateChangeCallbacks.forEach(cb => {
      try { cb(this.currentUser); } catch (e) { console.error(e); }
    });
  }
}

// Export to window
if (typeof window !== 'undefined') {
  window.KuralAuth = KuralAuth;
}
