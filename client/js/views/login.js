/**
 * LifeLine AI — Login & Registration View
 * Handles Sign In, Sign Up, Google Sign-In, and LocalStorage Demo Mode fallback
 */

import { 
  auth, 
  googleProvider, 
  isFirebaseConfigured,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile
} from '../firebase.js';

import { showToast } from '../app.js';

export function renderLogin() {
  return `
    <div class="auth-container">
      <div class="auth-glow"></div>
      <div class="auth-card glass-card">
        <div class="auth-header">
          <div class="brand-icon-large">
            <svg width="48" height="48" viewBox="0 0 32 32" fill="none">
              <defs>
                <linearGradient id="loginBrandGrad" x1="0" y1="0" x2="32" y2="32">
                  <stop offset="0%" stop-color="#6366f1"/>
                  <stop offset="100%" stop-color="#06b6d4"/>
                </linearGradient>
              </defs>
              <circle cx="16" cy="16" r="14" stroke="url(#loginBrandGrad)" stroke-width="2.5" fill="none"/>
              <path d="M16 8 L16 16 L22 20" stroke="url(#loginBrandGrad)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
              <circle cx="16" cy="16" r="2" fill="url(#loginBrandGrad)"/>
            </svg>
          </div>
          <h1 class="auth-title">Welcome to LifeLine<span class="brand-ai">AI</span></h1>
          <p class="auth-subtitle">AI-Powered Productivity Companion</p>
        </div>

        <div class="firebase-status-banner" id="firebase-status-banner"></div>

        <div class="auth-tabs-container">
          <div class="auth-tabs">
            <button class="auth-tab active" data-tab="signin">Sign In</button>
            <button class="auth-tab" data-tab="signup">Create Account</button>
          </div>
        </div>

        <form id="auth-form" class="auth-form">
          <div class="form-group" id="name-group" style="display: none;">
            <label for="auth-name">Full Name</label>
            <input type="text" id="auth-name" placeholder="John Doe" autocomplete="name" />
          </div>

          <div class="form-group">
            <label for="auth-email">Email Address</label>
            <input type="email" id="auth-email" placeholder="you@example.com" required autocomplete="email" />
          </div>

          <div class="form-group">
            <label for="auth-password">Password</label>
            <input type="password" id="auth-password" placeholder="••••••••" required autocomplete="current-password" />
          </div>

          <div class="auth-error-message" id="auth-error-message" style="display: none;"></div>

          <button type="submit" class="btn btn-primary btn-glow auth-submit-btn" id="auth-submit-btn">
            Sign In
          </button>
        </form>

        <div class="auth-providers-section" id="auth-providers-section">
          <div class="auth-divider">
            <span>or</span>
          </div>

          <button class="btn btn-secondary google-signin-btn" id="google-signin-btn">
            <svg class="google-icon" width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.5-.1.14-.97 1.05v2.53h4.63c2.7-2.48 4.26-6.13 4.26-10.43z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.88-3.01c-1.08.72-2.47 1.16-4.08 1.16-3.13 0-5.78-2.11-6.73-4.96H1.54v3.12C3.52 20.38 7.48 24 12 24z"/>
              <path fill="#FBBC05" d="M5.27 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.6H1.54C.56 8.56 0 10.74 0 13s.56 4.44 1.54 6.4l3.73-3.12z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.96 1.19 15.24 0 12 0 7.48 0 3.52 3.62 1.54 7.6l3.73 3.12c.95-2.85 3.6-4.97 6.73-4.97z"/>
            </svg>
            Continue with Google
          </button>
        </div>

        <div class="auth-footer">
          <button type="button" class="btn-link" id="continue-offline-btn">
            Continue in Offline/Demo Mode
          </button>
        </div>
      </div>
    </div>
  `;
}

export function initLogin(onLoginSuccess, onContinueOffline) {
  const banner = document.getElementById('firebase-status-banner');
  const googleBtn = document.getElementById('google-signin-btn');
  const authForm = document.getElementById('auth-form');
  const submitBtn = document.getElementById('auth-submit-btn');
  const nameGroup = document.getElementById('name-group');
  const nameInput = document.getElementById('auth-name');
  const emailInput = document.getElementById('auth-email');
  const passwordInput = document.getElementById('auth-password');
  const errorMsg = document.getElementById('auth-error-message');
  const continueOfflineBtn = document.getElementById('continue-offline-btn');
  const providersSection = document.getElementById('auth-providers-section');

  let currentTab = 'signin'; // or 'signup'

  // Configure Banner and disable Firebase options if not configured
  if (isFirebaseConfigured) {
    banner.className = 'firebase-status-banner success';
    banner.innerHTML = `<span class="icon">☁️</span> Cloud Sync Mode Enabled (Google Firebase)`;
  } else {
    banner.className = 'firebase-status-banner warning';
    banner.innerHTML = `<span class="icon">⚠️</span> running in offline mode. Config Firebase in .env to enable sync.`;
    
    // Disable inputs and buttons that require Firebase
    if (googleBtn) googleBtn.disabled = true;
    if (submitBtn) submitBtn.disabled = true;
    emailInput.disabled = true;
    passwordInput.disabled = true;
    errorMsg.style.display = 'block';
    errorMsg.textContent = 'Email login & Google login are disabled because Firebase is not configured. Please use Local Storage Demo Mode below.';
    providersSection.style.opacity = '0.5';
    providersSection.style.pointerEvents = 'none';
  }

  // Handle Tabs Switch
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      if (!isFirebaseConfigured) return; // Prevent switching tabs if offline
      
      const targetTab = tab.dataset.tab;
      if (targetTab === currentTab) return;

      currentTab = targetTab;
      
      // Toggle active states
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t === tab));
      
      // Update form
      errorMsg.style.display = 'none';
      if (currentTab === 'signup') {
        nameGroup.style.display = 'block';
        nameInput.required = true;
        submitBtn.textContent = 'Create Account';
        passwordInput.autocomplete = 'new-password';
      } else {
        nameGroup.style.display = 'none';
        nameInput.required = false;
        submitBtn.textContent = 'Sign In';
        passwordInput.autocomplete = 'current-password';
      }
    });
  });

  // Handle Email Form Submission
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isFirebaseConfigured) return;

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const name = nameInput.value.trim();

    errorMsg.style.display = 'none';
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="ai-loading-spinner" style="width:16px;height:16px;border-width:2px;margin-right:8px"></div> Loading...';

    try {
      if (currentTab === 'signup') {
        // Register User
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Save Display Name
        if (name) {
          await updateProfile(userCredential.user, { displayName: name });
        }
        showToast(`Account created for ${name || email}!`, 'success');
      } else {
        // Login User
        await signInWithEmailAndPassword(auth, email, password);
        showToast('Signed in successfully!', 'success');
      }
      
      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      console.error("Auth error:", err);
      errorMsg.style.display = 'block';
      errorMsg.textContent = getFriendlyErrorMessage(err.code || err.message);
      submitBtn.disabled = false;
      submitBtn.textContent = currentTab === 'signup' ? 'Create Account' : 'Sign In';
    }
  });

  // Handle Google Sign-In
  googleBtn.addEventListener('click', async () => {
    if (!isFirebaseConfigured) return;

    errorMsg.style.display = 'none';
    googleBtn.disabled = true;
    googleBtn.innerHTML = '<div class="ai-loading-spinner" style="width:16px;height:16px;border-width:2px;margin-right:8px"></div> Connecting...';

    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google!', 'success');
      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      console.error("Google sign-in error:", err);
      errorMsg.style.display = 'block';
      errorMsg.textContent = getFriendlyErrorMessage(err.code || err.message);
      googleBtn.disabled = false;
      googleBtn.innerHTML = `
        <svg class="google-icon" width="18" height="18" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.5-.1.14-.97 1.05v2.53h4.63c2.7-2.48 4.26-6.13 4.26-10.43z"/>
          <path fill="#34A853" d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.88-3.01c-1.08.72-2.47 1.16-4.08 1.16-3.13 0-5.78-2.11-6.73-4.96H1.54v3.12C3.52 20.38 7.48 24 12 24z"/>
          <path fill="#FBBC05" d="M5.27 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.6H1.54C.56 8.56 0 10.74 0 13s.56 4.44 1.54 6.4l3.73-3.12z"/>
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.96 1.19 15.24 0 12 0 7.48 0 3.52 3.62 1.54 7.6l3.73 3.12c.95-2.85 3.6-4.97 6.73-4.97z"/>
        </svg>
        Continue with Google
      `;
    }
  });

  // Handle Offline/Demo Mode
  continueOfflineBtn.addEventListener('click', () => {
    showToast('Running in Local Storage Demo Mode', 'info');
    if (onContinueOffline) onContinueOffline();
  });
}

function getFriendlyErrorMessage(code) {
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This user account has been disabled.';
    case 'auth/user-not-found':
      return 'No user found with this email. Create an account instead.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'This login method is not enabled in Firebase Console.';
    case 'auth/popup-blocked':
      return 'Google sign-in popup was blocked by your browser. Please allow popups.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completion. Please try again.';
    default:
      return code.replace('auth/', '').replace(/-/g, ' ');
  }
}
