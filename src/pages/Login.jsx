import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

function Login({ onSwitchToRegister, onBack, initialEmail = '', initialPhone = '', invitationToken = null }) {
  const { sendOtp, loginWithOtp, sendHrmsOtp, loginWithHrmsOtp } = useAuth();
  const [authMode, setAuthMode] = useState('local'); // 'local' | 'hrms'
  const [phone, setPhone] = useState(initialPhone || initialEmail || '');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInfoMsg, setOtpInfoMsg] = useState('');
  const [localError, setLocalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getCleanDigits = (val) => String(val).replace(/\D/g, '');

  const handleModeSwitch = (mode) => {
    if (isSubmitting || mode === authMode) return;
    setAuthMode(mode);
    setOtpSent(false);
    setOtp('');
    setOtpInfoMsg('');
    setLocalError('');
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setLocalError('');

    const digits = getCleanDigits(phone);
    if (authMode === 'hrms') {
      if (!/^[0-9]{10}$/.test(digits.slice(-10)) || digits.length < 10) {
        setLocalError('Please enter a valid 10-digit HRMS mobile number');
        return;
      }
    } else if (digits.length < 7 || digits.length > 15) {
      setLocalError('Please enter a valid mobile number (7-15 digits)');
      return;
    }

    setIsSubmitting(true);
    const result = authMode === 'hrms'
      ? await sendHrmsOtp(digits.slice(-10))
      : await sendOtp(digits);
    setIsSubmitting(false);

    if (result.success) {
      setOtpSent(true);
      setOtpInfoMsg(result.data?.message || `OTP sent to mobile number ${digits}`);
    } else {
      setLocalError(result.error);
    }
  };

  const handleVerifyAndLogin = async (e) => {
    e.preventDefault();
    setLocalError('');

    const digits = getCleanDigits(phone);
    if (digits.length < 7 || digits.length > 15) {
      setLocalError('Please enter a valid mobile number');
      return;
    }
    if (!/^[0-9]{6}$/.test(otp.trim())) {
      setLocalError('Please enter the 6-digit OTP');
      return;
    }

    setIsSubmitting(true);
    const result = authMode === 'hrms'
      ? await loginWithHrmsOtp(digits.slice(-10), otp.trim(), invitationToken)
      : await loginWithOtp(digits, otp.trim(), invitationToken);
    setIsSubmitting(false);

    if (!result.success) {
      setLocalError(result.error);
    }
  };

  const handleChangeNumber = () => {
    setOtpSent(false);
    setOtp('');
    setOtpInfoMsg('');
    setLocalError('');
  };

  return (
    <div className="auth-card">
      {onBack && (
        <button className="back-link-btn" onClick={onBack} aria-label="Go back">← Back</button>
      )}
      <h2 className="auth-title">Welcome Back</h2>
      <p className="auth-subtitle">
        {authMode === 'hrms'
          ? 'Sign in with Villzone HRMS to auto-sync your organization & team'
          : invitationToken
          ? 'Sign in with Mobile Number & OTP to accept your invitation'
          : 'Sign in with Mobile Number & OTP to access your V-Teams organization'}
      </p>

      {/* Two Login Options Switcher */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '6px',
          padding: '4px',
          borderRadius: '10px',
          background: 'var(--subpanel-bg, #f1f5f9)',
          marginBottom: '16px',
        }}
      >
        <button
          type="button"
          onClick={() => handleModeSwitch('local')}
          disabled={isSubmitting}
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 600,
            background: authMode === 'local' ? 'var(--primary-accent, #0284c7)' : 'transparent',
            color: authMode === 'local' ? '#fff' : 'var(--text-muted, #64748b)',
            transition: 'all 0.2s ease',
          }}
        >
          V-Teams OTP
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch('hrms')}
          disabled={isSubmitting}
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 600,
            background: authMode === 'hrms' ? 'var(--primary-accent, #0284c7)' : 'transparent',
            color: authMode === 'hrms' ? '#fff' : 'var(--text-muted, #64748b)',
            transition: 'all 0.2s ease',
          }}
        >
          Villzone HRMS
        </button>
      </div>

      {localError && <div className="alert alert-error">{localError}</div>}

      {otpSent && otpInfoMsg && (
        <div
          className="alert alert-success"
          style={{ fontSize: '13px', marginBottom: '12px' }}
        >
          {otpInfoMsg}
        </div>
      )}

      {!otpSent ? (
        <form onSubmit={handleSendOtp} className="auth-form">
          <div className="form-group">
            <label className="form-label" htmlFor="login-phone">Mobile Number</label>
            <input
              id="login-phone"
              type="tel"
              className="form-input"
              placeholder={authMode === 'hrms' ? 'Enter 10-digit HRMS mobile number' : 'Enter your mobile number'}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\s-]/g, ''))}
              disabled={isSubmitting}
              maxLength={18}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Sending OTP...' : 'Send OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyAndLogin} className="auth-form">
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="login-phone-readonly">Mobile Number</label>
              <button
                type="button"
                className="link-btn"
                style={{ fontSize: '12px' }}
                onClick={handleChangeNumber}
                disabled={isSubmitting}
              >
                Change
              </button>
            </div>
            <input
              id="login-phone-readonly"
              type="tel"
              className="form-input"
              value={phone}
              disabled
              readOnly
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="login-otp">6-Digit OTP</label>
              <button
                type="button"
                className="link-btn"
                style={{ fontSize: '12px' }}
                onClick={handleSendOtp}
                disabled={isSubmitting}
              >
                Resend OTP
              </button>
            </div>
            <input
              id="login-otp"
              type="text"
              inputMode="numeric"
              className="form-input"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={isSubmitting}
              maxLength={6}
              autoFocus
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Verifying...' : 'Verify & Login'}
          </button>
        </form>
      )}
    </div>
  );
}

export default Login;
