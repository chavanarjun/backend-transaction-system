import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';

const Transactions = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]); // List will likely be empty
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showNewTxModal, setShowNewTxModal] = useState(false);
  const [txData, setTxData] = useState({
    type: 'add_funds',
    accountId: '',
    targetAccountId: '',
    amount: ''
  });

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchData();
  }, [user, navigate]);

  const fetchData = async () => {
    try {
      const accRes = await api.get('/accounts/');
      setAccounts(accRes.data.accounts);
      // Wait to check if txRes works. Typically not built in this backend.
      try {
         const txRes = await api.get('/transactions/');
         if (txRes && txRes.data && txRes.data.transactions) {
           setTransactions(txRes.data.transactions);
         }
      } catch (err) { }
    } catch (err) {
      if (err.response?.status === 401) {
         logout();
         navigate('/auth');
      } else {
        setError('Failed to fetch accounts data.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTx = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const idempotencyKey = Date.now().toString() + Math.random().toString(36).substring(7);
      
      if (txData.type === 'add_funds') {
        await api.post('/transactions/deposit', {
          toAccount: txData.accountId,
          amount: Number(txData.amount),
          idempotencyKey
        });
      } else {
        await api.post('/transactions/', {
          fromAccount: txData.accountId,
          toAccount: txData.targetAccountId,
          amount: Number(txData.amount),
          idempotencyKey
        });
      }
      setShowNewTxModal(false);
      setTxData({ type: 'add_funds', accountId: '', targetAccountId: '', amount: '' });
      fetchData(); 
      alert("Transaction Successful!");
    } catch (err) {
      setError(err.response?.data?.message || 'Transaction failed');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  if (loading) return <div className="loading-screen">Loading transactions...</div>;

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <nav className="sidebar glass-panel">
        <div className="sidebar-header">
          <h2 className="text-gradient">LedgerApp</h2>
        </div>
        <div className="sidebar-nav">
          <Link to="/" className="nav-item">Dashboard</Link>
          <Link to="/transactions" className="nav-item active">Transactions</Link>
        </div>
        <div className="sidebar-footer mt-auto">
          <div className="user-info mb-4">
            <span className="text-secondary text-sm">Logged in as</span>
            <div className="font-bold">{user?.name || user?.email || 'User'}</div>
          </div>
          <button onClick={handleLogout} className="logout-btn">Log Output</button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <header className="page-header mb-6">
          <h1 className="text-gradient">Transactions</h1>
          <button onClick={() => setShowNewTxModal(true)} className="add-btn">
            + New Transaction
          </button>
        </header>

        {error && <div className="auth-error mb-4">{error}</div>}

        <div className="glass-panel animate-fade-in" style={{ padding: '2rem' }}>
          {transactions.length === 0 ? (
            <div className="text-center empty-state" style={{ margin: '3rem auto' }}>
              <h3 className="mb-2">No transaction history found</h3>
              <p className="text-secondary mb-4">Transactions cannot be fetched directly in this version of the ledger API.</p>
              <button onClick={() => setShowNewTxModal(true)}>Record a Transaction</button>
            </div>
          ) : (
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>ID</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Type</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)', textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '1rem' }}>{tx._id}</td>
                    <td style={{ padding: '1rem' }}>{tx.status}</td>
                    <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 'bold' }}>{tx.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* New Transaction Modal */}
      {showNewTxModal && (
        <div className="modal-overlay animate-fade-in">
          <div className="modal-content glass-panel animate-fade-in">
            <h3 className="mb-4 text-gradient">Record Transaction</h3>
            <form onSubmit={handleCreateTx} className="auth-form">
              
              <div className="form-group">
                <label>Transaction Type</label>
                <select 
                  required 
                  value={txData.type}
                  onChange={(e) => setTxData({...txData, type: e.target.value})}
                >
                  <option value="add_funds">Add Funds (System)</option>
                  <option value="transfer">Transfer to Account</option>
                </select>
              </div>

              <div className="form-group">
                <label>{txData.type === 'add_funds' ? 'To Your Wallet' : 'From Your Wallet'}</label>
                <select 
                  required 
                  value={txData.accountId}
                  onChange={(e) => setTxData({...txData, accountId: e.target.value})}
                >
                  <option value="" disabled>Select your account</option>
                  {accounts.map((acc, index) => (
                    <option key={acc._id} value={acc._id}>{acc.name || `Wallet ${index + 1}`} ({acc.currency})</option>
                  ))}
                </select>
              </div>

              {txData.type === 'transfer' && (
                 <div className="form-group">
                   <label>To Account ID</label>
                   <input 
                     type="text" 
                     required
                     value={txData.targetAccountId}
                     onChange={(e) => setTxData({...txData, targetAccountId: e.target.value})}
                     placeholder="Destination Wallet ID"
                   />
                 </div>
              )}

              <div className="form-group mb-4">
                <label>Amount</label>
                <input 
                  type="number" 
                  required
                  min="0.01"
                  step="0.01"
                  value={txData.amount}
                  onChange={(e) => setTxData({...txData, amount: e.target.value})}
                  placeholder="0.00"
                />
              </div>

              <div className="flex gap-2">
                <button type="submit" className="flex-1">Submit</button>
                <button type="button" className="cancel-btn" onClick={() => setShowNewTxModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;
