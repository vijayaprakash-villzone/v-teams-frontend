import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LogoutIcon } from './Icons';

function LogoutConfirmModal({ isOpen, onConfirm, onCancel }) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="modal-backdrop"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
      style={{ zIndex: 1100 }}
    >
      <div
        className="modal-container admin-confirm-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '420px',
          width: '90%',
          height: 'auto',
          minHeight: 'fit-content',
          borderRadius: '12px',
          overflow: 'hidden',
          animation: 'modalFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          background: 'var(--card-bg, #ffffff)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          className="modal-header"
          style={{ padding: '18px 24px', borderBottom: '1px solid var(--card-border)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'rgba(220, 38, 38, 0.1)',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <LogoutIcon size={20} color="#dc2626" />
            </div>
            <h3
              id="logout-confirm-title"
              className="modal-title"
              style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0 }}
            >
              Confirm Logout
            </h3>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            onClick={onCancel}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="modal-body" style={{ padding: '20px 24px' }}>
          <p
            className="confirm-modal-message"
            style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: '1.5' }}
          >
            Are you sure you want to log out of your account?
          </p>
        </div>

        <div
          className="modal-footer"
          style={{
            padding: '14px 24px',
            background: 'var(--bg-color)',
            borderTop: '1px solid var(--card-border)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
          }}
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={onCancel}
            style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '0.88rem', fontWeight: 600 }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={onConfirm}
            style={{ padding: '8px 20px', borderRadius: '8px', fontSize: '0.88rem', fontWeight: 600 }}
          >
            Logout
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default LogoutConfirmModal;
