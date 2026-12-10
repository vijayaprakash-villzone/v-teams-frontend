import { useState, useEffect } from 'react';

const INITIAL_TEST_CASES = [
  { id: 1, name: 'New Organization', status: 'working', category: 'Organization', desc: 'Verify creating a new company organization workspace.' },
  { id: 2, name: 'New Branch, Department, Designation', status: 'working', category: 'Organization', desc: 'Verify adding branches, departments, and employee designations.' },
  { id: 3, name: 'Organization Policy (Shift, Leave, Permission, MFO Policy)', status: 'working', category: 'Policy', desc: 'Verify configuring company shift, leave, and attendance policies.' },
  { id: 4, name: 'Add Employee', status: 'working', category: 'Employee', desc: 'Verify adding new employee accounts manually or via HRMS auto-sync.' },
  { id: 5, name: 'Top to Punch In - Punch Out', status: 'working', category: 'Attendance', desc: 'Verify single daily punch-in and punch-out recording.' },
  { id: 6, name: 'Top to Punch In - Punch Out (Multiple times)', status: 'working', category: 'Attendance', desc: 'Verify multiple punch-in and punch-out events in a single day.' },
  { id: 7, name: 'Scan QR – Check In / Out', status: 'working', category: 'Attendance', desc: 'Verify QR code scanning for physical office attendance check-in/out.' },
  { id: 8, name: 'Multi-Branch – Check In / Out', status: 'working', category: 'Attendance', desc: 'Verify attendance punching across multiple office branch locations.' },
  { id: 9, name: 'Anywhere – Check In / Out', status: 'working', category: 'Attendance', desc: 'Verify remote/GPS location attendance check-in/out.' },
  { id: 10, name: 'Shift Change Request', status: 'working', category: 'Shift', desc: 'Verify employee shift swap and change requests.' },
  { id: 11, name: 'Leave & Permission Request', status: 'working', category: 'Leave', desc: 'Verify submitting and approving leave/permission requests.' },
  { id: 12, name: 'Request Manual Attendance (Full Day, Check In, Check Out)', status: 'working', category: 'Attendance', desc: 'Verify manual attendance regularization for missed punches.' },
  { id: 13, name: 'Request Manual Attendance (OD - Multiple Day)', status: 'working', category: 'Attendance', desc: 'Verify On-Duty (OD) attendance requests spanning multiple days.' },
  { id: 14, name: 'Reimbursement – Submit Claim Apply', status: 'working', category: 'Payroll', desc: 'Verify expense reimbursement claim submission.' },
  { id: 15, name: 'Payslip Download', status: 'not_working', category: 'Payroll', desc: 'Verify downloading PDF payslips from the payroll module.' },
  { id: 16, name: 'OT Request', status: 'working_web', category: 'Overtime', desc: 'Verify Overtime (OT) requests on the web dashboard.' },
  { id: 17, name: 'Holiday (Optional Holiday)', status: 'working_web', category: 'Holiday', desc: 'Verify holiday calendar and optional holiday selection.' },
  { id: 18, name: 'Face Attendance', status: 'working_web', category: 'Attendance', desc: 'Verify facial recognition camera attendance check-in.' },
  { id: 19, name: 'Weekly Off Policy', status: 'working', category: 'Policy', desc: 'Verify weekly off days configuration and weekend calculations.' },
  { id: 20, name: 'Late Coming Policy', status: 'working', category: 'Policy', desc: 'Verify late arrival grace periods and penalty policies.' },
  { id: 21, name: 'Loan & Advance Management (Shown in Payroll)', status: 'working', category: 'Payroll', desc: 'Verify salary advances and loan deductions in payroll.' },
  { id: 22, name: 'Payrun', status: 'not_working', category: 'Payroll', desc: 'Verify executing monthly company salary payruns.' },
  { id: 23, name: 'Manual Request Limit', status: 'working', category: 'Attendance', desc: 'Verify monthly limits on manual attendance requests.' },
  { id: 24, name: 'Attendance Correction (Enable & Disable Toggle State)', status: 'not_working', category: 'Attendance', desc: 'Verify enabling and disabling attendance correction toggle states.' },
  { id: 25, name: 'Work Calendar', status: 'not_working', category: 'Calendar', desc: 'Verify interactive work calendar displaying events and schedules.' },
  { id: 26, name: 'Employee Payslips Page - Enable & Disable', status: 'working', category: 'Payroll', desc: 'Verify enabling/disabling payslip access for employees.' },
];

function TestCasesViewer() {
  const [testCases, setTestCases] = useState(() => {
    try {
      const saved = localStorage.getItem('vteams_live_test_cases');
      return saved ? JSON.parse(saved) : INITIAL_TEST_CASES;
    } catch {
      return INITIAL_TEST_CASES;
    }
  });

  const [filter, setFilter] = useState('all'); // 'all' | 'working' | 'working_web' | 'not_working'
  const [search, setSearch] = useState('');
  const [selectedTestCase, setSelectedTestCase] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('vteams_live_test_cases', JSON.stringify(testCases));
    } catch (e) {
      console.warn('Failed to save test cases state to localStorage:', e);
    }
  }, [testCases]);

  const handleStatusChange = (id, newStatus) => {
    setTestCases((prev) =>
      prev.map((tc) => (tc.id === id ? { ...tc, status: newStatus } : tc))
    );
  };

  const handleReset = () => {
    if (window.confirm('Reset all test case statuses to default?')) {
      setTestCases(INITIAL_TEST_CASES);
      localStorage.removeItem('vteams_live_test_cases');
    }
  };

  const filteredCases = testCases.filter((tc) => {
    const matchesFilter =
      filter === 'all' ? true : tc.status === filter;
    const matchesSearch =
      tc.name.toLowerCase().includes(search.toLowerCase()) ||
      tc.category.toLowerCase().includes(search.toLowerCase()) ||
      tc.desc.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const workingCount = testCases.filter((tc) => tc.status === 'working').length;
  const webCount = testCases.filter((tc) => tc.status === 'working_web').length;
  const notWorkingCount = testCases.filter((tc) => tc.status === 'not_working').length;

  return (
    <div className="test-cases-container" style={{ padding: '8px' }}>
      {/* Header Banner */}
      <div
        className="test-cases-header-card"
        style={{
          background: 'var(--card-bg, #ffffff)',
          border: '1px solid var(--card-border, #e2e8f0)',
          borderRadius: '12px',
          padding: '20px 24px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--text-main, #0f172a)', fontWeight: '700' }}>
              🧪 Live Testing Area (26 Master Test Cases)
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '13.5px', color: 'var(--text-muted, #64748b)' }}>
              Test each feature one by one. Update status live and track feature operational progress.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleReset}
            style={{ fontSize: '12.5px', padding: '6px 14px' }}
          >
            ↻ Reset Matrix
          </button>
        </div>

        {/* Metrics Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
            marginTop: '16px',
            paddingTop: '16px',
            borderTop: '1px solid var(--card-border, #f1f5f9)',
          }}
        >
          <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <span style={{ fontSize: '12px', color: '#047857', fontWeight: '600', textTransform: 'uppercase' }}>Working</span>
            <div style={{ fontSize: '20px', fontWeight: '700', color: '#065f46' }}>{workingCount} / {testCases.length}</div>
          </div>
          <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(2, 132, 199, 0.08)', border: '1px solid rgba(2, 132, 199, 0.2)' }}>
            <span style={{ fontSize: '12px', color: '#0284c7', fontWeight: '600', textTransform: 'uppercase' }}>Working on Web</span>
            <div style={{ fontSize: '20px', fontWeight: '700', color: '#0369a1' }}>{webCount} / {testCases.length}</div>
          </div>
          <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
            <span style={{ fontSize: '12px', color: '#b91c1c', fontWeight: '600', textTransform: 'uppercase' }}>Pending / Not Working</span>
            <div style={{ fontSize: '20px', fontWeight: '700', color: '#991b1b' }}>{notWorkingCount} / {testCases.length}</div>
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Filter Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          flexWrap: 'wrap',
          marginBottom: '16px',
        }}
      >
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search test case or feature..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, minWidth: '220px' }}
        />

        <div style={{ display: 'flex', gap: '6px', background: 'var(--subpanel-bg, #f1f5f9)', padding: '4px', borderRadius: '8px' }}>
          <button
            type="button"
            onClick={() => setFilter('all')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: 'pointer',
              background: filter === 'all' ? 'var(--card-bg, #fff)' : 'transparent',
              color: filter === 'all' ? 'var(--text-main, #0f172a)' : 'var(--text-muted, #64748b)',
              boxShadow: filter === 'all' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            All ({testCases.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('working')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: 'pointer',
              background: filter === 'working' ? '#ecfdf5' : 'transparent',
              color: filter === 'working' ? '#047857' : 'var(--text-muted, #64748b)',
            }}
          >
            Working ({workingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('working_web')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: 'pointer',
              background: filter === 'working_web' ? '#eff6ff' : 'transparent',
              color: filter === 'working_web' ? '#1d4ed8' : 'var(--text-muted, #64748b)',
            }}
          >
            Web ({webCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('not_working')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: 'pointer',
              background: filter === 'not_working' ? '#fef2f2' : 'transparent',
              color: filter === 'not_working' ? '#b91c1c' : 'var(--text-muted, #64748b)',
            }}
          >
            Pending ({notWorkingCount})
          </button>
        </div>
      </div>

      {/* Test Cases Table */}
      <div
        style={{
          background: 'var(--card-bg, #ffffff)',
          border: '1px solid var(--card-border, #e2e8f0)',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
          <thead>
            <tr style={{ background: 'var(--subpanel-bg, #f8fafc)', borderBottom: '1px solid var(--card-border, #e2e8f0)' }}>
              <th style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-muted)', width: '60px' }}>#</th>
              <th style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-muted)' }}>Feature / Test Case</th>
              <th style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-muted)', width: '120px' }}>Category</th>
              <th style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-muted)', width: '160px' }}>Status</th>
              <th style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-muted)', textAlign: 'right', width: '120px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredCases.map((tc) => (
              <tr
                key={tc.id}
                style={{
                  borderBottom: '1px solid var(--card-border, #f1f5f9)',
                  transition: 'background 0.15s ease',
                }}
              >
                <td style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-muted)' }}>
                  {tc.id}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>{tc.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{tc.desc}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: '600',
                      background: 'var(--subpanel-bg, #f1f5f9)',
                      color: 'var(--text-muted, #475569)',
                    }}
                  >
                    {tc.category}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <select
                    value={tc.status}
                    onChange={(e) => handleStatusChange(tc.id, e.target.value)}
                    style={{
                      padding: '5px 8px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      border: '1px solid var(--card-border, #cbd5e1)',
                      background:
                        tc.status === 'working'
                          ? '#ecfdf5'
                          : tc.status === 'working_web'
                          ? '#eff6ff'
                          : '#fef2f2',
                      color:
                        tc.status === 'working'
                          ? '#047857'
                          : tc.status === 'working_web'
                          ? '#1d4ed8'
                          : '#b91c1c',
                    }}
                  >
                    <option value="working">✅ Working</option>
                    <option value="working_web">🌐 Working - Web</option>
                    <option value="not_working">❌ Not Working</option>
                  </select>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setSelectedTestCase(tc)}
                    style={{ fontSize: '12px', padding: '5px 12px' }}
                  >
                    🔍 Test Details
                  </button>
                </td>
              </tr>
            ))}

            {filteredCases.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  No test cases found matching your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Test Case Details Modal */}
      {selectedTestCase && (
        <div className="modal-backdrop" onClick={() => setSelectedTestCase(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--card-bg, #ffffff)',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '500px',
              width: '90%',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text-main)', fontWeight: '700' }}>
                Test Case #{selectedTestCase.id}: {selectedTestCase.name}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedTestCase(null)}
                style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                Category
              </label>
              <span style={{ fontSize: '13.5px', color: 'var(--text-main)', fontWeight: '500' }}>{selectedTestCase.category}</span>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                Feature Description
              </label>
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-main)', lineHeight: '1.5' }}>
                {selectedTestCase.desc}
              </p>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Change Test Status
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    handleStatusChange(selectedTestCase.id, 'working');
                    setSelectedTestCase((prev) => ({ ...prev, status: 'working' }));
                  }}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: selectedTestCase.status === 'working' ? '2px solid #10b981' : '1px solid #e2e8f0',
                    background: '#ecfdf5',
                    color: '#047857',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  ✅ Working
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleStatusChange(selectedTestCase.id, 'working_web');
                    setSelectedTestCase((prev) => ({ ...prev, status: 'working_web' }));
                  }}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: selectedTestCase.status === 'working_web' ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  🌐 Web
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleStatusChange(selectedTestCase.id, 'not_working');
                    setSelectedTestCase((prev) => ({ ...prev, status: 'not_working' }));
                  }}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: selectedTestCase.status === 'not_working' ? '2px solid #ef4444' : '1px solid #e2e8f0',
                    background: '#fef2f2',
                    color: '#b91c1c',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  ❌ Pending
                </button>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setSelectedTestCase(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TestCasesViewer;
