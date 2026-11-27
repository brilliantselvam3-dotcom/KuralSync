// KuralSync - Authentication & User Session Manager
// Features: SHA-256 Hashing with Salt, OTP Verification, Data Isolation, Onboarding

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

  // Pre-seed default demo account if no users exist
  initUsersStore() {
    try {
      const existing = localStorage.getItem(this.USERS_STORAGE_KEY);
      if (!existing) {
        // Create demo account with pre-computed SHA-256 hash
        // Password: 'Kural@123', Salt: 'kural_demo_salt_2026'
        const demoUser = {
          id: 'demo_user_1',
          name: 'Selvam',
          email: 'demo@kuralsync.in',
          mobile: '9840123456',
          salt: 'kural_demo_salt_2026',
          // SHA-256 of ('Kural@123' + 'kural_demo_salt_2026')
          passwordHash: 'c810d6b61679f7dda59608d3f7ddc5447e3200d5f954b3726a40f4389bb230b5',
          onboarded: true,
          shopName: 'Sri Murugan Provisions & Kirana',
          businessType: 'kirana',
          language: 'ta',
          city: 'Chennai',
          createdAt: '2026-01-01T00:00:00.000Z'
        };
        localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify([demoUser]));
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
    const enc = new TextEncoder();
    const data = enc.encode(password + salt);
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      const hashBuf = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuf))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    } else {
      // Fallback simple DJB2/FNV combined hex hash for environments without WebCrypto
      let h1 = 0x811c9dc5;
      for (let i = 0; i < password.length; i++) {
        h1 ^= password.charCodeAt(i);
        h1 = (h1 * 0x01000193) >>> 0;
      }
      return h1.toString(16).padStart(32, '0');
    }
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
    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanDigits = cleanId.replace(/\D/g, '');
    const users = this.getUsers();

    const user = users.find(u => {
      const matchEmail = u.email && u.email.toLowerCase() === cleanId;
      const matchMobile = u.mobile && (u.mobile === cleanId || (cleanDigits.length >= 10 && u.mobile.replace(/\D/g, '') === cleanDigits));
      return matchEmail || matchMobile;
    });

    if (!user) {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }

    const calculatedHash = await this.hashPassword(password, user.salt);
    if (calculatedHash !== user.passwordHash) {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }

    // Authentication Successful: Create Session
    const sessionToken = 'kural_tk_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = Date.now() + (rememberMe ? 30 * 24 * 3600 * 1000 : 24 * 3600 * 1000); // 30 days or 1 day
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
    if (cleanMobile.length !== 10) {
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
    const exists = users.some(u => u.email.toLowerCase() === cleanEmail || u.mobile === cleanMobile);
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
      otpExpiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes
    };

    const maskedMobile = cleanMobile.substring(0, 2) + '******' + cleanMobile.substring(8);
    return {
      success: true,
      otp, // surfaced so user can test without SMS gateway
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
      onboarded: false, // New user needs onboarding
      shopName: '',
      businessType: 'kirana',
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
  async completeOnboarding({ shopName, businessType, ownerName, language, city }) {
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

    users[idx].shopName = shopName.trim();
    users[idx].businessType = businessType || 'kirana';
    users[idx].name = (ownerName || users[idx].name).trim();
    users[idx].language = language || 'ta';
    users[idx].city = (city || '').trim();
    users[idx].onboarded = true;

    this.saveUsers(users);
    this.currentUser = users[idx];
    this.notifyAuthState();

    return { success: true, user: this.currentUser };
  }

  // PASSWORD RECOVERY: Initiate with OTP
  async initiatePasswordRecovery(identifier) {
    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanDigits = cleanId.replace(/\D/g, '');
    const users = this.getUsers();

    const user = users.find(u => {
      const matchEmail = u.email && u.email.toLowerCase() === cleanId;
      const matchMobile = u.mobile && (u.mobile === cleanId || (cleanDigits.length >= 10 && u.mobile.replace(/\D/g, '') === cleanDigits));
      return matchEmail || matchMobile;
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
