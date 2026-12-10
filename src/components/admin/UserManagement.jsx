import { useState, useEffect, useCallback } from 'react';
import Avatar from '../common/Avatar';
import DeactivateConfirmModal from './DeactivateConfirmModal';
import UserRoleModal from './UserRoleModal';
import { UsersIcon, CheckIcon, CloseIcon } from '../common/Icons';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import {
  getAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
  updateAdminUserPermissions,
  createOrgMember,
  syncHrmsOrganization,
} from '../../services/adminService';

function UserManagement({ currentAdminId }) {
  const { user: authUser } = useAuth();
  const currentOrg = authUser?.currentOrganization;
  const isHrmsOrg = currentOrg?.source === 'hrms' || Boolean(currentOrg?.hrmsOrganizationId);

  // Members State
  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);

  // Add Employee Form State (Inline)
  const [showAddEmployeeForm, setShowAddEmployeeForm] = useState(false);
  const [memberForm, setMemberForm] = useState({ name: '', email: '', phone: '' });
  const [creatingMember, setCreatingMember] = useState(false);
  const [syncingHrms, setSyncingHrms] = useState(false);

  // Alerts
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Modal State for Role or Status changes
  const [permModalUser, setPermModalUser] = useState(null);
  const [savingPerms, setSavingPerms] = useState(false);
  const [modalState, setModalState] = useState({
    isOpen: false,
    type: null, // 'role' | 'status'
    user: null,
    nextValue: null,
    loading: false,
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminUsers({
        page,
        limit: 15,
        search,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      });
      if (data.success) {
        setUsers(data.users || []);
        setTotalCount(data.totalCount || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load users:', err.message);
      setError(err.response?.data?.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  const { socket } = useSocket() || {};

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Real-time membership socket listener in Admin Console
  useEffect(() => {
    if (!socket) return;

    const handleMembershipChange = () => {
      loadUsers();
    };

    socket.on('organization:member_joined', handleMembershipChange);
    socket.on('org:statusChanged', handleMembershipChange);

    return () => {
      socket.off('organization:member_joined', handleMembershipChange);
      socket.off('org:statusChanged', handleMembershipChange);
    };
  }, [socket, loadUsers]);

  const handleSyncHrms = async () => {
    setSyncingHrms(true);
    setError(null);
    try {
      const res = await syncHrmsOrganization();
      if (res.success) {
        setSuccessMessage(res.message || 'Synced organization & employees from Villzone HRMS');
        loadUsers();
        setTimeout(() => setSuccessMessage(null), 5000);
      }
    } catch (err) {
      console.error('HRMS sync failed:', err.message);
      setError(err.response?.data?.message || 'Failed to sync from Villzone HRMS');
    } finally {
      setSyncingHrms(false);
    }
  };

  const handleCreateMember = async (e) => {
    if (e) e.preventDefault();
    const { name, email, phone } = memberForm;
    const cleanDigits = phone.replace(/\D/g, '');

    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError('Please fill in name, email, and mobile number');
      return;
    }
    if (cleanDigits.length < 7 || cleanDigits.length > 15) {
      setError('Please enter a valid mobile number (7-15 digits)');
      return;
    }

    setCreatingMember(true);
    setError(null);
    try {
      const res = await createOrgMember({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: cleanDigits,
      });
      if (res.success) {
        setSuccessMessage(res.message || 'Member created successfully!');
        setMemberForm({ name: '', email: '', phone: '' });
        setShowAddEmployeeForm(false);
        loadUsers();
        setTimeout(() => setSuccessMessage(null), 4000);
      }
    } catch (err) {
      console.error('Create member failed:', err.message);
      setError(err.response?.data?.message || 'Failed to create member');
    } finally {
      setCreatingMember(false);
    }
  };

  const handleRoleChangePrompt = (targetUser, newRole) => {
    if (targetUser.role === 'owner') return;
    if (targetUser._id === currentAdminId && newRole !== 'admin') {
      setError('You cannot demote your own administrator account.');
      return;
    }

    setModalState({
      isOpen: true,
      type: 'role',
      user: targetUser,
      nextValue: newRole || targetUser.role || 'member',
      loading: false,
    });
  };

  const handleRoleConfirm = async (selectedRole) => {
    const targetUser = modalState.user;
    if (!targetUser) return;
    setModalState((prev) => ({ ...prev, loading: true }));
    setError(null);

    try {
      const res = await updateAdminUserRole(targetUser._id, selectedRole);
      if (res.success) {
        setSuccessMessage(`Role for ${targetUser.name} updated to ${selectedRole}`);
        setUsers((prev) =>
          prev.map((u) => (u._id === targetUser._id ? { ...u, role: selectedRole } : u))
        );
        setTimeout(() => setSuccessMessage(null), 3500);
        setModalState({ isOpen: false, type: null, user: null, nextValue: null, loading: false });
      }
    } catch (err) {
      console.error('Role update failed:', err.message);
      setError(err.response?.data?.message || 'Failed to update member role');
      setModalState((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleStatusChangePrompt = (targetUser) => {
    const nextStatus = targetUser.status === 'active' ? 'inactive' : 'active';
    if (targetUser._id === currentAdminId && nextStatus === 'inactive') {
      setError('You cannot deactivate your own administrator account.');
      return;
    }

    setModalState({
      isOpen: true,
      type: 'status',
      user: targetUser,
      nextValue: nextStatus,
      loading: false,
    });
  };

  const handleConfirmAction = async () => {
    const { type, user: targetUser, nextValue } = modalState;
    setModalState((prev) => ({ ...prev, loading: true }));
    setError(null);

    try {
      if (type === 'role') {
        const res = await updateAdminUserRole(targetUser._id, nextValue);
        if (res.success) {
          setSuccessMessage(`Role for ${targetUser.name} updated to ${nextValue}`);
          setUsers((prev) =>
            prev.map((u) => (u._id === targetUser._id ? { ...u, role: nextValue } : u))
          );
        }
      } else if (type === 'status') {
        const res = await updateAdminUserStatus(targetUser._id, nextValue);
        if (res.success) {
          setSuccessMessage(`Status for ${targetUser.name} changed to ${nextValue}`);
          setUsers((prev) =>
            prev.map((u) => (u._id === targetUser._id ? { ...u, status: nextValue } : u))
          );
        }
      }
      setTimeout(() => setSuccessMessage(null), 3500);
      setModalState({ isOpen: false, type: null, user: null, nextValue: null, loading: false });
    } catch (err) {
      console.error('Action failed:', err.message);
      setError(err.response?.data?.message || 'Administrative action failed');
      setModalState((prev) => ({ ...prev, loading: false }));
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const d = new Date(dateString);
    return isNaN(d.getTime()) ? '—' : d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="admin-section-container">
      {/* Alert Notices */}
      {error && (
        <div className="admin-alert-box alert-error">
          <span>⚠️ {error}</span>
          <button type="button" className="btn-dismiss" onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {successMessage && (
        <div className="admin-alert-box alert-success">
          <span>{successMessage}</span>
          <button type="button" className="btn-dismiss" onClick={() => setSuccessMessage(null)}>✕</button>
        </div>
      )}

      {/* Control Bar: Search, Filters & Create Employee */}
      <div className="admin-control-bar" style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <div className="admin-search-input-wrapper" style={{ flex: 1 }}>
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search organization members..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {isHrmsOrg ? (
          <button
            type="button"
            className="btn-primary"
            onClick={handleSyncHrms}
            disabled={syncingHrms}
            style={{ display: 'flex', alignItems: 'center', padding: '8px 20px', whiteSpace: 'nowrap', gap: '6px' }}
          >
            {syncingHrms ? 'Syncing HRMS...' : '↻ Sync HRMS Employees'}
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowAddEmployeeForm((prev) => !prev)}
            style={{ display: 'flex', alignItems: 'center', padding: '8px 20px', whiteSpace: 'nowrap', gap: '6px' }}
          >
            <UsersIcon size={16} /> {showAddEmployeeForm ? '✕ Close Form' : '+ Create Employee'}
          </button>
        )}

        <div className="admin-filter-group" style={{ display: 'flex', gap: '12px' }}>
          <select
            className="admin-select"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            <option value="user">Member / User</option>
            <option value="admin">Administrator</option>
          </select>

          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Inline Add Employee Form (Non-HRMS Organizations) */}
      {!isHrmsOrg && showAddEmployeeForm && (
        <div
          className="admin-invite-box"
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h4 style={{ margin: 0, fontSize: '16px', color: 'var(--text-main)', fontWeight: '600' }}>
              Add an Employee to Your Workspace
            </h4>
            <button
              type="button"
              className="btn-dismiss"
              onClick={() => setShowAddEmployeeForm(false)}
              style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              ✕
            </button>
          </div>
          <p className="text-muted" style={{ margin: '0 0 20px 0', fontSize: '13.5px', lineHeight: '1.5' }}>
            Create the member account with their full name, email address, and mobile number. They can log in immediately using Mobile + OTP.
          </p>
          <form onSubmit={handleCreateMember} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '500', color: 'var(--text-muted)', marginBottom: '6px' }}>Full Name</label>
                <input
                  type="text"
                  style={{
                    background: 'var(--subpanel-bg)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--text-main)',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    width: '100%',
                  }}
                  placeholder="e.g. John Doe"
                  value={memberForm.name}
                  onChange={(e) => setMemberForm((prev) => ({ ...prev, name: e.target.value }))}
                  disabled={creatingMember}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '500', color: 'var(--text-muted)', marginBottom: '6px' }}>Email Address</label>
                <input
                  type="email"
                  style={{
                    background: 'var(--subpanel-bg)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--text-main)',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    width: '100%',
                  }}
                  placeholder="name@example.com"
                  value={memberForm.email}
                  onChange={(e) => setMemberForm((prev) => ({ ...prev, email: e.target.value }))}
                  disabled={creatingMember}
                  required
                />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '500', color: 'var(--text-muted)', marginBottom: '6px' }}>Mobile Number</label>
              <input
                type="tel"
                style={{
                  background: 'var(--subpanel-bg)',
                  border: '1px solid var(--card-border)',
                  color: 'var(--text-main)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  fontSize: '0.9rem',
                  outline: 'none',
                  width: '100%',
                }}
                placeholder="Enter mobile number"
                value={memberForm.phone}
                onChange={(e) => setMemberForm((prev) => ({ ...prev, phone: e.target.value.replace(/[^0-9+\s-]/g, '') }))}
                maxLength={18}
                disabled={creatingMember}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowAddEmployeeForm(false)}
                disabled={creatingMember}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={creatingMember}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px 20px' }}
              >
                <UsersIcon size={15} />
                {creatingMember ? 'Creating...' : 'Create Member'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Members Table */}
      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined Date</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="text-center py-6">
                  <span className="admin-spinner" /> Loading members...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-6 text-muted">
                  No members found matching current filters.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = u._id === currentAdminId;
                return (
                  <tr key={u._id} className={u.status === 'inactive' ? 'row-inactive' : ''}>
                    <td>
                      <div className="user-cell">
                        <Avatar name={u.name} image={u.avatar} size="small" />
                        <span className="font-semibold">{u.name} {isSelf && <span className="badge-you">(You)</span>}</span>
                      </div>
                    </td>
                    <td className="text-muted">{u.email}</td>
                    <td>
                      <button
                        type="button"
                        className={`role-badge-select ${u.role === 'owner' ? 'role-owner' : u.role === 'admin' ? 'role-admin' : 'role-user'}`}
                        onClick={() => handleRoleChangePrompt(u, u.role || 'member')}
                        disabled={isSelf || u.role === 'owner'}
                        title={u.role === 'owner' ? 'Owner role cannot be modified' : isSelf ? 'Cannot modify your own role' : 'Manage member role'}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: (isSelf || u.role === 'owner') ? 'default' : 'pointer',
                          border: 'none',
                          fontFamily: 'inherit',
                        }}
                      >
                        <span>{(u.role || 'member').toUpperCase()}</span>
                        {!isSelf && u.role !== 'owner' && (
                          <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>▾</span>
                        )}
                      </button>
                    </td>
                    <td>
                      <span className={`status-pill status-${u.status || 'active'}`}>
                        <span className="dot" /> {u.status || 'active'}
                      </span>
                    </td>
                    <td className="text-muted">{formatDate(u.createdAt)}</td>
                    <td className="text-right">
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        {u.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => setPermModalUser(u)}
                            style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.2)', color: '#0ea5e9', cursor: 'pointer', fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', fontWeight: '600' }}
                          >
                            Permissions
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStatusChangePrompt(u)}
                          disabled={isSelf || u.role === 'owner'}
                          style={{ background: u.status === 'active' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)', border: u.status === 'active' ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)', color: u.status === 'active' ? '#ef4444' : '#10b981', cursor: (isSelf || u.role === 'owner') ? 'not-allowed' : 'pointer', fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', fontWeight: '600', opacity: (isSelf || u.role === 'owner') ? 0.5 : 1 }}
                        >
                          {u.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="admin-pagination-footer">
        <span className="pagination-count">
          Showing <strong>{users.length}</strong> of <strong>{totalCount}</strong> members
        </span>
        <div className="pagination-controls">
          <button
            type="button"
            className="btn-page"
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page <= 1 || loading}
          >
            ← Previous
          </button>
          <span className="page-indicator">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn-page"
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page >= totalPages || loading}
          >
            Next →
          </button>
        </div>
      </div>

      {/* Granular Permissions Modal for Admin Users */}
      {permModalUser && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-card" style={{ maxWidth: '500px', width: '90%' }}>
            <div className="admin-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>Manage Permissions — {permModalUser.name}</h3>
              <button
                type="button"
                className="btn-dismiss"
                onClick={() => setPermModalUser(null)}
                style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <p className="text-muted" style={{ fontSize: '13px', marginBottom: '16px' }}>
              Configure exact administrative capabilities for <strong>{permModalUser.name}</strong> (ADMIN role).
            </p>

            <div className="permissions-checklist" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              {[
                { key: 'MANAGE_MEMBERS', label: 'Manage Members (Invite, Activate, Deactivate)' },
                { key: 'MANAGE_CHANNELS', label: 'Manage Channels (Create, Edit, Archive, Delete)' },
                { key: 'MANAGE_TODOS', label: 'Manage Todos & Task Governance' },
                { key: 'MANAGE_MESSAGES', label: 'Manage Messages & Content Moderation' },
                { key: 'VIEW_ANALYTICS', label: 'View Organization Analytics & Activity Metrics' },
                { key: 'MANAGE_SETTINGS', label: 'Manage Company Settings & Policies' },
                { key: 'MANAGE_ROLES', label: 'Manage Member Roles & Admin Permissions' },
              ].map(({ key, label }) => {
                const isChecked = Array.isArray(permModalUser.permissions) && permModalUser.permissions.includes(key);
                return (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '14px' }}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        const nextPerms = e.target.checked
                          ? [...(permModalUser.permissions || []), key]
                          : (permModalUser.permissions || []).filter((p) => p !== key);
                        setPermModalUser({ ...permModalUser, permissions: nextPerms });
                      }}
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>

            <div className="admin-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPermModalUser(null)}
                disabled={savingPerms}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={savingPerms}
                onClick={async () => {
                  setSavingPerms(true);
                  try {
                    const res = await updateAdminUserPermissions(permModalUser._id, permModalUser.permissions || []);
                    if (res.success) {
                      setSuccessMessage(`Permissions updated for ${permModalUser.name}`);
                      setUsers((prev) =>
                        prev.map((u) => (u._id === permModalUser._id ? { ...u, permissions: permModalUser.permissions } : u))
                      );
                      setPermModalUser(null);
                    }
                  } catch (err) {
                    setError(err.response?.data?.message || 'Failed to update permissions');
                  } finally {
                    setSavingPerms(false);
                  }
                }}
              >
                {savingPerms ? 'Saving:' : 'Save Permissions'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Redesigned Members & Roles Modal (Flock UI) */}
      <UserRoleModal
        isOpen={modalState.isOpen && modalState.type === 'role'}
        user={modalState.user}
        currentAdminId={currentAdminId}
        loading={modalState.loading}
        initialRole={modalState.nextValue}
        onClose={() =>
          setModalState({ isOpen: false, type: null, user: null, nextValue: null, loading: false })
        }
        onConfirmRole={handleRoleConfirm}
      />

      {/* Professional Flock Confirmation Modal for Deactivate / Reactivate */}
      {modalState.isOpen && modalState.type === 'status' && (
        <DeactivateConfirmModal
          isOpen={modalState.isOpen}
          user={modalState.user}
          nextStatus={modalState.nextValue}
          loading={modalState.loading}
          onClose={() =>
            setModalState({ isOpen: false, type: null, user: null, nextValue: null, loading: false })
          }
          onConfirm={handleConfirmAction}
        />
      )}
    </div>
  );
}

export default UserManagement;
