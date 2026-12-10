import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createOrganization } from '../services/organizationService';

/**
 * CreateCompanyPage
 * Two modes:
 *  - If user is already authenticated: verify mobile via OTP, then create company
 *  - If user is NOT authenticated: registration + OTP-verified company creation in one form
 * OTP is a dummy flow: backend returns the generated OTP for testing (also logged server-side).
 */
function CreateCompanyPage({ onBack, onSuccess }) {
  const { user, sendOtp, verifyOtp } = useAuth();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [companyName, setCompanyName] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otpInfoMsg, setOtpInfoMsg] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState('');

  const getNormalizedPhone = () => {
    let digits = String(phone).replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    return /^[0-9]{10}$/.test(digits) ? digits : null;
  };

  const resetOtp = () => {
    setOtpSent(false);
    setOtpInfoMsg('');
    setOtpInput('');
    setOtpVerified(false);
    setVerificationToken('');
  };

  const handleSendOtp = async () => {
    setError('');
    const normalized = getNormalizedPhone();
    if (!normalized) {
      setError('Please enter a valid 10-digit mobile number first.');
      return;
    }
    if (normalized !== phone.replace(/\D/g, '').slice(-10)) resetOtp();

    setSendingOtp(true);
    try {
      const result = await sendOtp(normalized);
      if (result.success) {
        setOtpSent(true);
        setOtpInfoMsg(result.data?.message || `OTP sent to ${normalized}`);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to send OTP. Please try again.');
    }
    setSendingOtp(false);
  };

  const handleVerifyOtp = async () => {
    setError('');
    if (!/^[0-9]{6}$/.test(otpInput.trim())) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setVerifyingOtp(true);
    try {
      const result = await verifyOtp(getNormalizedPhone(), otpInput.trim());
      if (result.success) {
        setOtpVerified(true);
        setVerificationToken(result.data.verificationToken);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('OTP verification failed. Please try again.');
    }
    setVerifyingOtp(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!companyName.trim()) {
      setError('Company name is required.');
      return;
    }
    if (!otpVerified || !verificationToken) {
      setError('Please verify your mobile number with the OTP before creating a company.');
      return;
    }

    setSubmitting(true);
    try {
      if (user) {
        // Already signed in — create org via authenticated endpoint with phone verification
        const result = await createOrganization({
          name: companyName.trim(),
          description: companyDescription.trim(),
          verificationToken,
        });
        if (result.success) {
          onSuccess && onSuccess();
        } else {
          setError(result.message || result.data?.message || 'Failed to create company.');
        }
      } else {
        // Not signed in — single-pass register + create company (OTP verified above)
        if (!name.trim()) {
          setError('Please fill in your full name.');
          setSubmitting(false);
          return;
        }

        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'https://v-teams.onrender.com';
        const res = await fetch(`${backendUrl}/api/organizations/register-company`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            phone: getNormalizedPhone(),
            companyName: companyName.trim(),
            companyDescription: companyDescription.trim(),
            verificationToken,
          }),
        });
        const data = await res.json();

        if (data.success) {
          // Store token where AuthContext restores sessions so no reload is needed
          sessionStorage.setItem('chatapp_token', data.token);
          sessionStorage.setItem('chatapp_user', JSON.stringify(data.user || {}));
          onSuccess && onSuccess();
          window.location.reload();
        } else {
          setError(data.message || 'Failed to create company.');
        }
      }
    } catch (err) {
      setError('Network error. Please try again.');
    }
    setSubmitting(false);
  };

  return (
    <div className="auth-card">
      <div className="create-company-header">
        <button className="back-link-btn" onClick={onBack} aria-label="Go back">
          ← Back
        </button>
        <h2 className="auth-title">Create a Company</h2>
        <p className="auth-subtitle">
          {user
            ? 'Verify your mobile number and set up a new workspace.'
            : 'Enter your details and start your company workspace.'}
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {/* Account fields — only shown when not signed in */}
        {!user && (
          <div className="form-section">
            <p className="form-section-label">Your Account</p>
            <div className="form-group">
              <label className="form-label" htmlFor="cc-name">Full Name</label>
              <input
                id="cc-name"
                type="text"
                className="form-input"
                placeholder="e.g. Abinaya"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={submitting}
                required
              />
            </div>
          </div>
        )}

        {/* Mobile number + OTP verification */}
        <div className="form-section">
          <p className="form-section-label">Mobile Verification (OTP)</p>
          <div className="form-group">
            <label className="form-label" htmlFor="cc-phone">Mobile Number</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                id="cc-phone"
                type="tel"
                className="form-input"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/[^0-9+\s-]/g, ''));
                  if (otpSent) resetOtp();
                }}
                disabled={submitting || sendingOtp || otpVerified}
                maxLength={15}
                style={{ flex: 1 }}
                required
              />
              {!otpVerified ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSendOtp}
                  disabled={sendingOtp || submitting}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {sendingOtp ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={resetOtp}
                  disabled={submitting}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  Change Number
                </button>
              )}
            </div>
          </div>

          {otpSent && !otpVerified && (
            <>
              {otpInfoMsg && (
                <div className="alert alert-success" style={{ fontSize: '13px' }}>
                  {otpInfoMsg}
                </div>
              )}
              <div className="form-group">
                <label className="form-label" htmlFor="cc-otp">Enter OTP</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    id="cc-otp"
                    type="text"
                    inputMode="numeric"
                    className="form-input"
                    placeholder="6-digit OTP"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/[^0-9]/g, ''))}
                    disabled={verifyingOtp || submitting}
                    maxLength={6}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleVerifyOtp}
                    disabled={verifyingOtp || submitting}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    {verifyingOtp ? 'Verifying...' : 'Verify OTP'}
                  </button>
                </div>
              </div>
            </>
          )}

          {otpVerified && (
            <div className="alert alert-success" style={{ fontSize: '13px' }}>
              ✓ Mobile number {phone} verified successfully.
            </div>
          )}
        </div>

        {/* Company fields */}
        <div className="form-section">
          <p className="form-section-label">Company Details</p>
          <div className="form-group">
            <label className="form-label" htmlFor="cc-company-name">Company Name</label>
            <input
              id="cc-company-name"
              type="text"
              className="form-input"
              placeholder="e.g. Acme Corp"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              disabled={submitting}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cc-company-desc">
              Description <span className="form-label-optional">(optional)</span>
            </label>
            <input
              id="cc-company-desc"
              type="text"
              className="form-input"
              placeholder="What does your company do?"
              value={companyDescription}
              onChange={(e) => setCompanyDescription(e.target.value)}
              disabled={submitting}
            />
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={submitting || !otpVerified}>
          {submitting ? 'Creating...' : '🏢 Create Company'}
        </button>
      </form>

      {!user && (
        <div className="auth-footer">
          Already have an account?{' '}
          <button type="button" className="link-btn" onClick={onBack}>
            Sign In
          </button>
        </div>
      )}
    </div>
  );
}

export default CreateCompanyPage;
