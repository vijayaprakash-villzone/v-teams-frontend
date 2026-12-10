import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

function SuperAdminLogin({ onBackToWorkspace }) {
  const { superAdminLogin } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (!username.trim() || !password) {
      setLocalError('Please enter both username and password');
      return;
    }

    setIsSubmitting(true);
    const result = await superAdminLogin(username.trim(), password);
    setIsSubmitting(false);

    if (!result.success) {
      setLocalError(result.error);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="main-card" style={{ maxWidth: '440px', width: '92%' }}>
        <div className="auth-card">
          {onBackToWorkspace && (
            <button
              type="button"
              className="back-link-btn"
              onClick={onBackToWorkspace}
              aria-label="Back to user portal"
            >
              ← User Portal
            </button>
          )}
          <h2 className="auth-title">Super Admin Portal</h2>
          <p className="auth-subtitle">Sign in with your platform administrator credentials</p>

          {localError && <div className="alert alert-error">{localError}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label className="form-label" htmlFor="sa-username">Username / Email</label>
              <input
                id="sa-username"
                type="text"
                className="form-input"
                placeholder="villzone.v-teams@gmail.com"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isSubmitting}
                autoComplete="username"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sa-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="sa-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  style={{ width: '100%', paddingRight: '56px', boxSizing: 'border-box' }}
                  placeholder="Enter Super Admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign In to Super Admin'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default SuperAdminLogin;
