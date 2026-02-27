import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import './Dashboard.css';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showNewAccountModal, setShowNewAccountModal] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchAccounts();
  }, [user, navigate]);

  const fetchAccounts = async () => {
    try {
      const res = await api.get('/accounts/');
      
      const accountsWithBalances = await Promise.all(
        res.data.accounts.map(async (acc) => {
          try {
            const balanceRes = await api.get(`/accounts/balance/${acc._id}`);
            return { ...acc, balance: balanceRes.data.balance };
          } catch (err) {
            return { ...acc, balance: null };
          }
        })
      );
      
      setAccounts(accountsWithBalances);
    } catch (err) {
      setError('Failed to fetch accounts.');
      if (err.response?.status === 401) {
         logout();
         navigate('/auth');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    try {
      await api.post('/accounts/', { name: newAccountName });
      setShowNewAccountModal(false);
      setNewAccountName('');
      fetchAccounts(); 
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create account');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  if (loading) return <div className="loading-screen">Loading your ledger...</div>;

  return (
    <div className="dashboard-layout">
      {/* Sidebar / Navbar */}
      <nav className="sidebar glass-panel">
        <div className="sidebar-header">
          <h2 className="text-gradient">LedgerApp</h2>
        </div>
        <div className="sidebar-nav">
          <Link to="/" className="nav-item active">Dashboard</Link>
          <Link to="/transactions" className="nav-item">Transactions</Link>
        </div>
        <div className="sidebar-footer mt-auto">
          <div className="user-info mb-4">
            <span className="text-secondary text-sm">Logged in as</span>
            <div className="font-bold">{user?.name || user?.email || 'User'}</div>
          </div>
          <button onClick={handleLogout} className="logout-btn">Log Output</button>
        </div>
      </nav>

      <main className="main-content">
        <header className="page-header mb-6">
          <h1 className="text-gradient">Accounts Dashboard</h1>
          <button onClick={() => setShowNewAccountModal(true)} className="add-btn">
            + New Account
          </button>
        </header>

        {error && <div className="auth-error mb-4">{error}</div>}

        <div className="accounts-grid">
          {accounts.length === 0 ? (
            <div className="glass-panel text-center p-8 empty-state">
              <h3 className="mb-2">No accounts found</h3>
              <p className="text-secondary mb-4">Create your first account to start tracking your finances.</p>
              <button onClick={() => setShowNewAccountModal(true)}>Quick Create</button>
            </div>
          ) : (
            accounts.map((acc, index) => (
              <div key={acc._id} className="account-card glass-panel animate-fade-in">
                <div className="account-header">
                  <h3>{acc.name || `Wallet ${index + 1}`}</h3>
                  <span className="account-currency">{acc.currency || 'INR'}</span>
                </div>
                <div className="account-balance text-gradient">
                  {acc.balance !== null ? Number(acc.balance).toFixed(2) : '---'}
                </div>
                <div className="mt-4 pt-4 border-t text-sm text-secondary">
                  Account ID: {acc._id}
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* New Account Modal */}
      {showNewAccountModal && (
        <div className="modal-overlay animate-fade-in">
          <div className="modal-content glass-panel animate-fade-in">
            <h3 className="mb-4 text-gradient">Create New Wallet</h3>
            <p className="mb-4">A new INR wallet will be generated on your account.</p>
            <form onSubmit={handleCreateAccount} className="auth-form">
              <div className="form-group mb-4">
                <label>Wallet Name</label>
                <input 
                  type="text" 
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                  placeholder="e.g. Main Wallet"
                  required
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1">Create</button>
                <button type="button" className="cancel-btn" onClick={() => setShowNewAccountModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
