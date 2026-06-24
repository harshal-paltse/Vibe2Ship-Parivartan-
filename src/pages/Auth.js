import { dbService } from '../lib/db';
import { navigate } from '../main';

export function AuthPage(appEl, params) {
  appEl.innerHTML = `
    <div class="container" style="max-width: 420px; padding-top: 80px;">
      
      <div style="text-align:center; margin-bottom: 40px;">
        <span style="font-size:36px; display:block; margin-bottom:12px;">⚡</span>
        <h1 style="font-size: 26px; letter-spacing:0.2em;">PARIVARTAN</h1>
        <p style="font-size: 13px; color: var(--text-secondary); margin-top: 6px;">Report it. Track it. Fix it.</p>
      </div>

      <div class="card" style="padding: 32px;">
        <div style="margin-bottom:24px; text-align:center;">
          <h3 style="font-size:12px; color:var(--text-secondary); text-transform:uppercase; font-family:var(--font-display); letter-spacing:0.1em; margin-bottom:16px;">Sign In</h3>
          <button class="btn" id="btn-google-login" style="width:100%; display:flex; align-items:center; justify-content:center; gap:10px;">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1 5.48 1 0 6.48 0 13.24s5.48 12.24 12.24 12.24c7.05 0 11.75-4.97 11.75-11.95 0-.8-.08-1.41-.18-2.245H12.24z"/>
            </svg>
            Continue with Google
          </button>
        </div>

        <div style="display:flex; align-items:center; margin-bottom:24px;" class="mono-text">
          <div style="flex:1; height:1px; background:var(--border-color);"></div>
          <span style="font-size:10px; color:var(--text-secondary); padding:0 12px; text-transform:uppercase;">or</span>
          <div style="flex:1; height:1px; background:var(--border-color);"></div>
        </div>

        <form id="auth-email-form">
          <div class="form-group">
            <label>Email Address</label>
            <input type="email" class="form-control" id="auth-email" placeholder="name@domain.com" required />
          </div>

          <div class="form-group">
            <label>Password</label>
            <input type="password" class="form-control" id="auth-password" placeholder="••••••••" required />
          </div>

          <div style="display:flex; flex-direction:column; gap:12px; margin-top:16px;">
            <button class="btn btn-primary" type="submit" style="width:100%;">Sign In</button>
            <button class="btn" type="button" id="btn-create-acct" style="width:100%; font-size:11px;">Create Account</button>
          </div>
        </form>
      </div>

      <div style="text-align:center; margin-top:24px;">
        <a href="/" class="mono-text" style="font-size:11px; color:var(--text-secondary); text-decoration:underline;" id="guest-browse-btn">
          Or browse as guest (read-only) →
        </a>
      </div>

    </div>
  `;

  // Google Login hook
  const googleBtn = appEl.querySelector('#btn-google-login');
  googleBtn.addEventListener('click', async () => {
    googleBtn.disabled = true;
    googleBtn.innerText = "Signing In...";
    try {
      await dbService.signInWithGoogle();
      navigate('/profile');
    } catch (err) {
      alert("Google Sign-In failed.");
      googleBtn.disabled = false;
      googleBtn.innerText = "Continue with Google";
    }
  });

  // Email form
  const emailForm = appEl.querySelector('#auth-email-form');
  emailForm.addEventListener('submit', async e => {
    e.preventDefault();
    const email = appEl.querySelector('#auth-email').value;
    const password = appEl.querySelector('#auth-password').value;

    const submitBtn = emailForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.innerText = "Processing...";

    // Mock local authentication signup/signin!
    setTimeout(() => {
      const displayName = email.split('@')[0];
      const mockUser = {
        uid: `uid_${displayName}_${Date.now().toString().slice(-4)}`,
        email: email,
        displayName: displayName,
        photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${displayName}`,
        points: 0,
        badges: [],
        reports_count: 0,
        verifications_count: 0,
        resolved_count: 0,
        ward: "7",
        city: "Nashik"
      };

      localStorage.setItem('cp_current_user', JSON.stringify(mockUser));
      window.dispatchEvent(new Event('cp-auth-change'));
      navigate('/profile');
    }, 1000);
  });

  // Create account hook
  const createBtn = appEl.querySelector('#btn-create-acct');
  createBtn.addEventListener('click', () => {
    const email = appEl.querySelector('#auth-email').value;
    if (!email) {
      alert("Please fill in email and password fields first.");
      return;
    }
    createBtn.disabled = true;
    createBtn.innerText = "Creating Account...";
    
    setTimeout(() => {
      alert("Account created successfully! Auto-logging in...");
      const displayName = email.split('@')[0];
      const mockUser = {
        uid: `uid_${displayName}_${Date.now().toString().slice(-4)}`,
        email: email,
        displayName: displayName,
        photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${displayName}`,
        points: 20, // onboarding reward
        badges: [],
        reports_count: 0,
        verifications_count: 0,
        resolved_count: 0,
        ward: "7",
        city: "Nashik"
      };

      localStorage.setItem('cp_current_user', JSON.stringify(mockUser));
      window.dispatchEvent(new Event('cp-auth-change'));
      navigate('/profile');
    }, 1000);
  });

  // Guest Link
  appEl.querySelector('#guest-browse-btn').addEventListener('click', e => {
    e.preventDefault();
    navigate('/');
  });
}
