import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import LogoutConfirmModal from '../components/common/LogoutConfirmModal';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(sessionStorage.getItem('chatapp_token') || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Helper to extract clean error message
  const getErrorMessage = (err, fallback) => {
    if (err.response?.data?.message) {
      return err.response.data.message;
    }
    if (typeof err.response?.data === 'string' && err.response.data.includes('Cannot POST')) {
      return 'Authentication endpoint updated. Retrying request...';
    }
    if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
      return 'Backend server is waking up from idle mode. Please retry in a few seconds.';
    }
    if (err.code === 'ERR_NETWORK' || !err.response) {
      return 'Unable to reach backend server. Please verify your network connection and server status.';
    }
    return err.message || fallback;
  };

  // Load user profile on initial app load if a token is present
  useEffect(() => {
    const loadUser = async () => {
      const storedToken = sessionStorage.getItem('chatapp_token');
      if (storedToken) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data.user);
          setToken(storedToken);
        } catch (err) {
          if (err.response?.status === 401) {
            console.warn('Session expired (401):', err.message);
            performLogout();
          } else {
            console.warn('Server error / temporary connection issue during session restore:', err.message);
            // Fallback to stored user cache if available so UI doesn't abruptly wipe state
            try {
              const cached = JSON.parse(sessionStorage.getItem('chatapp_user') || 'null');
              if (cached) {
                setUser(cached);
                setToken(storedToken);
              }
            } catch (parseErr) {
              console.warn('User cache parse error:', parseErr);
            }
          }
        }
      }
      setLoading(false);
    };

    loadUser();
  }, []);

  // Register new user (mobile number based)
  const register = async (name, phone, password, email = '', invitationToken = null) => {
    setError(null);
    try {
      const payload = { name, phone, password };
      if (email) payload.email = email;
      if (invitationToken) payload.invitationToken = invitationToken;
      const res = await api.post('/auth/register', payload);

      if (res.data?.token && res.data?.user) {
        sessionStorage.setItem('chatapp_token', res.data.token);
        sessionStorage.setItem('chatapp_user', JSON.stringify(res.data.user));
        setToken(res.data.token);
        setUser(res.data.user);
      }

      return { success: true, data: res.data };
    } catch (err) {
      const message = getErrorMessage(err, 'Registration failed');
      setError(message);
      return { success: false, error: message };
    }
  };

  // Login existing user with mobile number (or legacy email) + password
  const login = async (phoneOrEmail, password, invitationToken = null) => {
    setError(null);
    try {
      const payload = phoneOrEmail.includes('@')
        ? { email: phoneOrEmail, password }
        : { phone: phoneOrEmail, password };
      if (invitationToken) payload.invitationToken = invitationToken;
      const res = await api.post('/auth/login', payload);
      const { token: jwtToken, user: userData } = res.data;

      // Save token and user details in sessionStorage
      sessionStorage.setItem('chatapp_token', jwtToken);
      sessionStorage.setItem('chatapp_user', JSON.stringify(userData));

      setToken(jwtToken);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      const message = getErrorMessage(err, 'Login failed');
      setError(message);
      return { success: false, error: message };
    }
  };

  // Login existing user with mobile number + OTP (works for all numbers)
  const loginWithOtp = async (phone, otp, invitationToken = null) => {
    setError(null);
    try {
      const payload = { phone, otp };
      if (invitationToken) payload.invitationToken = invitationToken;
      const res = await api.post('/auth/login-otp', payload);
      const { token: jwtToken, user: userData } = res.data;

      sessionStorage.setItem('chatapp_token', jwtToken);
      sessionStorage.setItem('chatapp_user', JSON.stringify(userData));

      setToken(jwtToken);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      const message = getErrorMessage(err, 'OTP login failed');
      setError(message);
      return { success: false, error: message };
    }
  };

  // Villzone HRMS OTP: send OTP to HRMS-registered mobile number
  const sendHrmsOtp = async (phone) => {
    try {
      let res;
      try {
        res = await api.post('/auth/hrms/send-otp', { phone });
      } catch (err) {
        if (err.response?.status === 404) {
          res = await api.post('/auth/send-otp', { phone });
        } else {
          throw err;
        }
      }
      return { success: true, data: res.data };
    } catch (err) {
      return { success: false, error: getErrorMessage(err, 'Failed to send HRMS OTP') };
    }
  };

  // Villzone HRMS OTP: verify OTP, auto-fetch org & employees, and log in
  const loginWithHrmsOtp = async (phone, otp, invitationToken = null) => {
    setError(null);
    try {
      const payload = { phone, otp };
      if (invitationToken) payload.invitationToken = invitationToken;

      let res;
      try {
        res = await api.post('/auth/hrms/verify-otp', payload);
      } catch (hrmsRouteErr) {
        if (hrmsRouteErr.response?.status === 404 || (typeof hrmsRouteErr.response?.data === 'string' && hrmsRouteErr.response.data.includes('Cannot POST'))) {
          res = await api.post('/auth/login-otp', payload);
        } else {
          throw hrmsRouteErr;
        }
      }

      const { token: jwtToken, user: userData } = res.data;

      sessionStorage.setItem('chatapp_token', jwtToken);
      sessionStorage.setItem('chatapp_user', JSON.stringify(userData));

      setToken(jwtToken);
      setUser(userData);
      return { success: true, user: userData, hrmsSync: res.data?.hrmsSync };
    } catch (err) {
      const message = getErrorMessage(err, 'HRMS OTP login failed');
      setError(message);
      return { success: false, error: message };
    }
  };

  // Super Admin Login with username/email + password
  const superAdminLogin = async (username, password) => {
    setError(null);
    try {
      const res = await api.post('/auth/superadmin/login', { username, password });
      const { token: jwtToken, user: userData } = res.data;

      sessionStorage.setItem('chatapp_token', jwtToken);
      sessionStorage.setItem('chatapp_user', JSON.stringify(userData));

      setToken(jwtToken);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      const message = getErrorMessage(err, 'Super Admin login failed');
      setError(message);
      return { success: false, error: message };
    }
  };

  // Dummy OTP: request an OTP for a mobile number (OTP returned in dev response)
  const sendOtp = async (phone) => {
    try {
      const res = await api.post('/auth/send-otp', { phone });
      return { success: true, data: res.data };
    } catch (err) {
      return { success: false, error: getErrorMessage(err, 'Failed to send OTP') };
    }
  };

  // Verify OTP and receive a short-lived phone verification token
  const verifyOtp = async (phone, otp) => {
    try {
      const res = await api.post('/auth/verify-otp', { phone, otp });
      return { success: true, data: res.data };
    } catch (err) {
      return { success: false, error: getErrorMessage(err, 'OTP verification failed') };
    }
  };

  // Perform immediate logout without confirmation (used after confirmation or on 401 expiry)
  const performLogout = () => {
    setShowLogoutConfirm(false);
    if (sessionStorage.getItem('chatapp_token')) {
      api.post('/auth/logout').catch(() => {});
    }
    sessionStorage.removeItem('chatapp_token');
    sessionStorage.removeItem('chatapp_user');
    delete api.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
    setError(null);
  };

  // Request logout confirmation popup
  const logout = () => {
    setShowLogoutConfirm(true);
  };

  // Verify protected token via /api/auth/me
  const verifyProtectedMe = async () => {
    try {
      const res = await api.get('/auth/me');
      return { success: true, data: res.data };
    } catch (err) {
      return {
        success: false,
        error: getErrorMessage(err, 'Verification failed'),
      };
    }
  };

  // Update user profile
  const updateProfile = async (formDataOrData) => {
    try {
      const res = await api.put('/users/profile', formDataOrData);

      if (res.data.success && res.data.user) {
        const updatedUser = res.data.user;
        setUser(updatedUser);
        sessionStorage.setItem('chatapp_user', JSON.stringify(updatedUser));
        return { success: true, user: updatedUser };
      }
      return { success: false, message: res.data.message || 'Update failed' };
    } catch (err) {
      const message = getErrorMessage(err, 'Profile update failed');
      return { success: false, error: message };
    }
  };

  const updateUser = (updatedUser) => {
    if (updatedUser) {
      setUser(updatedUser);
      sessionStorage.setItem('chatapp_user', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        setError,
        register,
        login,
        loginWithOtp,
        sendHrmsOtp,
        loginWithHrmsOtp,
        superAdminLogin,
        logout,
        sendOtp,
        verifyOtp,
        verifyProtectedMe,
        updateProfile,
        updateUser,
      }}
    >
      {children}
      <LogoutConfirmModal
        isOpen={showLogoutConfirm}
        onConfirm={performLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </AuthContext.Provider>
  );
};

// Custom hook to consume AuthContext conveniently
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
