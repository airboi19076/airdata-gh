import React, { useState, useEffect, useCallback, useRef } from 'react';
import { authClient } from './auth-client';
import './Admin.css';

const ADMIN_EMAIL = 'samasumadu33@gmail.com';
const AUTH_BASE_URL =
  'https://ep-crimson-cloud-bfxxocl4.neonauth.c-5.us-west-2.aws.neon.tech/neondb/auth';

const pageStyle = {
  minHeight: '100vh',
  padding: '20px',
  background: '#071426',
  color: '#fff',
  boxSizing: 'border-box'
};

const panelStyle = {
  background: '#10243b',
  border: '1px solid #24496b',
  borderRadius: 14,
  padding: 18,
  marginBottom: 18
};

const buttonStyle = {
  background: '#087eac',
  color: '#fff',
  border: 0,
  borderRadius: 9,
  padding: '11px 15px',
  cursor: 'pointer',
  fontWeight: 700
};

async function getAdminAccessToken() {
  const response = await fetch(`${AUTH_BASE_URL}/token`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' }
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Authentication response was invalid (${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(data?.message || data?.error || 'Could not obtain admin token.');
  }

  const token = data?.token;
  if (typeof token !== 'string' || token.split('.').length !== 3) {
    throw new Error('A valid administrator token was not returned. Sign in again.');
  }

  return token;
}

async function adminRequest(path, options = {}) {
  const token = await getAdminAccessToken();

  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    }
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Server returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(data?.error || data?.message || 'Request failed.');
  }

  return data;
}

function money(pesewas) {
  return `GH₵${(Number(pesewas || 0) / 100).toFixed(2)}`;
}

function dateText(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

function DataTable({ columns, rows, emptyText = 'No records found.' }) {
  return (
    <div style={{ overflowX: 'auto', borderRadius: 10 }}>
      <table style={{
        width: '100%',
        minWidth: 760,
        borderCollapse: 'collapse',
        textAlign: 'left'
      }}>
        <thead>
          <tr>
            {columns.map(column => (
              <th key={column.key} style={{
                padding: 13,
                color: '#27d9ff',
                borderBottom: '1px solid #24496b',
                whiteSpace: 'nowrap',
                fontSize: 12
              }}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{
                padding: 25,
                color: '#91a9c3',
                textAlign: 'center'
              }}>
                {emptyText}
              </td>
            </tr>
          ) : rows.map((row, index) => (
            <tr key={row.id || row.reference || row.user_id || index}>
              {columns.map(column => (
                <td key={column.key} style={{
                  padding: 13,
                  color: '#e2edf8',
                  borderBottom: '1px solid #203a55',
                  fontSize: 12,
                  verticalAlign: 'top'
                }}>
                  {column.render
                    ? column.render(row)
                    : (row[column.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Admin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginMessage, setLoginMessage] = useState('');

  const [activeSection, setActiveSection] = useState('Dashboard');
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [overview, setOverview] = useState({});
 const [networkStock, setNetworkStock] = useState({
  MTN: true,
  'AirtelTigo iShare': false,
  'AirtelTigo BigTime': false,
  Telecel: false
});

const [stockSaving, setStockSaving] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [search, setSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('all');
  const [deletingUserId, setDeletingUserId] = useState('');
const [deletingOrderReference, setDeletingOrderReference] = useState('');
  
  const refreshInFlight = useRef(false);

  const loadAdminData = useCallback(async ({ silent = false } = {}) => {
    if (refreshInFlight.current) return;

    refreshInFlight.current = true;

    if (!silent) {
      setLoading(true);
      setPageError('');
      setSuccessMessage('');
    }

    try {
      const [userData, adminData] = await Promise.all([
        adminRequest('/api/admin/users'),
        adminRequest('/api/admin/data')
      ]);

      setUsers(Array.isArray(userData.users) ? userData.users : []);
      setOrders(Array.isArray(adminData.orders) ? adminData.orders : []);
      setWallets(Array.isArray(adminData.wallets) ? adminData.wallets : []);
      setDeposits(Array.isArray(adminData.deposits) ? adminData.deposits : []);
      setOverview(adminData.overview || {});
    } catch (error) {
      setPageError(error.message || 'Could not load administrator data.');
    } finally {
      refreshInFlight.current = false;

      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  const loadNetworkStock = useCallback(async () => {
  try {
    const result = await adminRequest('/api/network-stock');

    if (result.settings) {
      setNetworkStock(result.settings);
    }
  } catch (error) {
    setPageError(
      error.message || 'Could not load network stock settings.'
    );
  }
}, []);

const updateNetworkStock = async (network, isOutOfStock) => {
  if (stockSaving) return;

  setStockSaving(network);
  setPageError('');
  setSuccessMessage('');

  try {
    const result = await adminRequest('/api/network-stock', {
      method: 'POST',
      body: JSON.stringify({
        network,
        is_out_of_stock: isOutOfStock
      })
    });

    setNetworkStock(current => ({
      ...current,
      [network]: result.is_out_of_stock
    }));

    setSuccessMessage(
      `${network} is now ${
        result.is_out_of_stock ? 'OUT OF STOCK' : 'AVAILABLE'
      }.`
    );
  } catch (error) {
    setPageError(
      error.message || 'Could not save network stock setting.'
    );
  } finally {
    setStockSaving('');
  }
};

  useEffect(() => {
  if (loggedIn) {
    loadAdminData();
    loadNetworkStock();
  }
}, [loggedIn, loadAdminData, loadNetworkStock]);
  useEffect(() => {
    if (!loggedIn) return undefined;

    const refreshInterval = window.setInterval(() => {
      loadAdminData({ silent: true });
    }, 15000);

    return () => window.clearInterval(refreshInterval);
  }, [loggedIn, loadAdminData]);
  const handleLogin = async event => {
    event.preventDefault();
    setLoginLoading(true);
    setLoginMessage('');

    try {
      const cleanEmail = email.trim().toLowerCase();

      if (cleanEmail !== ADMIN_EMAIL) {
        throw new Error('Administrator email required.');
      }

      const result = await authClient.signIn.email({
        email: cleanEmail,
        password
      });

      if (result?.error) {
        throw new Error(result.error.message || 'Sign-in failed.');
      }

      const verification = await adminRequest('/api/admin/verify', {
        method: 'POST'
      });

      if (!verification.authorised) {
        throw new Error('This account is not authorised as an administrator.');
      }

      setLoggedIn(true);
      setActiveSection('Dashboard');
      setPassword('');
    } catch (error) {
      setLoginMessage(error.message || 'Administrator login failed.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authClient.signOut();
    } catch (error) {
      console.error('Admin logout error:', error);
    }

    setLoggedIn(false);
    setUsers([]);
    setOrders([]);
    setWallets([]);
    setDeposits([]);
    setOverview({});
    setPassword('');
    setActiveSection('Dashboard');
    setPageError('');
    setSuccessMessage('');
  };

  const deleteUser = async user => {
    if (!user?.id) {
      setPageError('Customer ID is missing.');
      return;
    }

    if (String(user.email || '').toLowerCase() === ADMIN_EMAIL) {
      setPageError('The administrator account is protected.');
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete ${user.name || user.email}'s account? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingUserId(user.id);
    setPageError('');
    setSuccessMessage('');

    try {
      await adminRequest('/api/admin/delete-user', {
        method: 'POST',
        body: JSON.stringify({ userId: user.id })
      });

      setUsers(current => current.filter(item => item.id !== user.id));
      setSuccessMessage('Customer account deleted successfully.');
      await loadAdminData();
    } catch (error) {
      setPageError(error.message || 'Could not delete customer.');
    } finally {
      setDeletingUserId('');
    }
  };

    const deleteOrder = async order => {
    if (!order?.reference || !order?.category) {
      setPageError('Order reference or category is missing.');
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete order ${order.reference}? This removes the order record only. It will NOT refund the customer or reverse an already delivered bundle. This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingOrderReference(order.reference);
    setPageError('');
    setSuccessMessage('');

    try {
      await adminRequest('/api/admin/delete-order', {
        method: 'POST',
        body: JSON.stringify({
          reference: order.reference,
          category: order.category
        })
      });

      await loadAdminData();

      setSuccessMessage(
        `Order ${order.reference} deleted successfully.`
      );
    } catch (error) {
      setPageError(error.message || 'Could not delete order.');
    } finally {
      setDeletingOrderReference('');
    }
  };
  const menuItems = [
    'Dashboard',
    'Users',
    'Orders',
    'Wallets',
    'Deposits',
    'Settings'
  ];

  const filteredUsers = users.filter(user => {
    const term = search.toLowerCase();
    return [
      user.name,
      user.email,
      user.phone,
      user.id
    ].some(value => String(value || '').toLowerCase().includes(term));
  });

  const filteredOrders = orders.filter(order => {
    const status = String(order.status || '').toLowerCase();
    const payment = String(order.payment_status || '').toLowerCase();

    const matchesFilter =
      orderFilter === 'all' ||
      (orderFilter === 'pending' &&
        (status.includes('pending') || status.includes('awaiting') ||
         payment.includes('pending'))) ||
      (orderFilter === 'processing' &&
        (status.includes('processing') || status.includes('queued') ||
         status.includes('submitting'))) ||
      (orderFilter === 'completed' &&
        (status === 'completed' || status === 'delivered')) ||
      (orderFilter === 'failed' &&
        (status.includes('failed') || status.includes('refunded')));

    const term = search.toLowerCase();
    const matchesSearch = [
      order.reference,
      order.customer_email,
      order.item,
      order.recipient,
      order.category,
      order.status
    ].some(value => String(value || '').toLowerCase().includes(term));

    return matchesFilter && matchesSearch;
  });

  if (!loggedIn) {
    return (
      <main className="admin-login-page">
        <div className="admin-background-glow glow-left" />
        <div className="admin-background-glow glow-right" />

        <div className="admin-container">
          <header className="admin-header">
            <div className="admin-brand">
              <div className="admin-logo">AD</div>
              <div className="admin-brand-text">
                AIRDATA <span>GH</span>
              </div>
            </div>
            <div className="admin-header-status">
              <span className="admin-status-dot" />
              ADMINISTRATOR PORTAL
            </div>
          </header>

          <section className="admin-intro">
            <div className="admin-label">
              <span className="admin-label-line" />
              MANAGEMENT ACCESS
            </div>
            <h1>
              Control your
              <br />
              <span>business smarter.</span>
            </h1>
            <p>
              Welcome to the AirData GH command center.
              Manage your platform through secure administrator access.
            </p>
          </section>

          <section className="admin-login-card">
            <div className="admin-card-header">
              <div className="admin-card-logo">AD</div>
              <div className="admin-secure-status">
                <span />
                SECURE CONNECTION
              </div>
            </div>

            <div className="admin-card-heading">
              <span className="admin-eyebrow">WELCOME BACK</span>
              <h2>Admin <span>Login</span></h2>
              <p>Sign in to access your management dashboard.</p>
            </div>

            <form onSubmit={handleLogin}>
              <label htmlFor="admin-email">Administrator Email</label>
              <div className="admin-input-box">
                <span className="admin-input-icon">✉</span>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="Enter your admin email"
                  autoComplete="username"
                  required
                />
              </div>

              <label htmlFor="admin-password">Password</label>
              <div className="admin-input-box">
                <span className="admin-input-icon">◆</span>
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="admin-password-toggle"
                  onClick={() => setShowPassword(value => !value)}
                >
                  {showPassword ? 'HIDE' : 'SHOW'}
                </button>
              </div>

              {loginMessage && (
                <div className="admin-error">
                  <span>!</span>
                  {loginMessage}
                </div>
              )}

              <button
                type="submit"
                className="admin-submit-button"
                disabled={loginLoading}
              >
                <span>
                  {loginLoading ? 'VERIFYING ACCESS...' : 'SIGN IN TO ADMIN PORTAL'}
                </span>
                <span className="admin-arrow">→</span>
              </button>
            </form>

            <div className="admin-divider">
              <span />
              AUTHORIZED PERSONNEL ONLY
              <span />
            </div>

            <div className="admin-security-note">
              ◇ Your administrator account is protected.
            </div>
          </section>

          <footer className="admin-footer">
            © {new Date().getFullYear()} AIRDATA GH
          </footer>
        </div>
      </main>
    );
  }

  return (
    <main style={pageStyle}>
      <div style={{ maxWidth: 1250, margin: '0 auto' }}>
        <header style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 15,
          marginBottom: 22
        }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 27, fontWeight: 900 }}>
              AIRDATA <span style={{ color: '#27d9ff' }}>GH</span>
            </h1>
            <p style={{ color: '#91a9c3', margin: '7px 0' }}>
              Administrator Control Center
            </p>
          </div>

          <div style={{ display: 'flex', gap: 9 }}>
            <button
              style={buttonStyle}
              onClick={loadAdminData}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : '↻ Refresh'}
            </button>
            <button
              style={{ ...buttonStyle, background: '#a92f42' }}
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <nav style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 22,
          paddingBottom: 16,
          borderBottom: '1px solid #203a55'
        }}>
          {menuItems.map(item => (
            <button
              key={item}
              onClick={() => {
                setActiveSection(item);
                setSearch('');
                setPageError('');
                setSuccessMessage('');
              }}
              style={{
                ...buttonStyle,
                background: activeSection === item ? '#087eac' : '#10243b',
                border: activeSection === item
                  ? '1px solid #27d9ff'
                  : '1px solid #24496b'
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        {pageError && (
          <div role="alert" style={{
            ...panelStyle,
            color: '#ff9999',
            background: '#3d2029'
          }}>
            {pageError}
          </div>
        )}

        {successMessage && (
          <div role="status" style={{
            ...panelStyle,
            color: '#64e6ac',
            background: '#123f32'
          }}>
            {successMessage}
          </div>
        )}

        {loading && (
          <p style={{ color: '#91a9c3' }}>Loading live AirData GH records...</p>
        )}

        {activeSection === 'Dashboard' && (
          <section>
            <h2>Dashboard Overview</h2>
            <p style={{ color: '#91a9c3' }}>
              Live information retrieved from the AirData GH database.
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))',
              gap: 14,
              margin: '22px 0'
            }}>
              {[
                ['REGISTERED USERS', overview.users],
                ['TOTAL ORDERS', overview.orders],
                ['CUSTOMER WALLETS', overview.wallets],
                ['WALLET DEPOSITS', overview.deposits],
                ['AFA REGISTRATIONS', overview.afa],
                ['RESULTS CHECKERS', overview.checkers]
              ].map(([label, value]) => (
                <div key={label} style={panelStyle}>
                  <span style={{
                    color: '#92b4d2',
                    fontSize: 11,
                    letterSpacing: 1
                  }}>
                    {label}
                  </span>
                  <h2 style={{
                    color: '#27d9ff',
                    fontSize: 34,
                    margin: '13px 0 0'
                  }}>
                    {Number(value || 0).toLocaleString()}
                  </h2>
                </div>
              ))}
            </div>

            <div style={panelStyle}>
              <h3 style={{ marginTop: 0 }}>Recent Orders</h3>
              <DataTable
                columns={[
                  { key: 'reference', label: 'REFERENCE' },
                  { key: 'category', label: 'TYPE' },
                  { key: 'item', label: 'ITEM' },
                  { key: 'amount_pesewas', label: 'AMOUNT', render: row => money(row.amount_pesewas) },
                  { key: 'status', label: 'STATUS' },
                  { key: 'created_at', label: 'DATE', render: row => dateText(row.created_at) }
                ]}
                rows={orders.slice(0, 8)}
                emptyText="No orders have been recorded."
              />
              <button
                style={{ ...buttonStyle, marginTop: 15 }}
                onClick={() => setActiveSection('Orders')}
              >
                Open Orders
              </button>
            </div>
          </section>
        )}

        {activeSection === 'Users' && (
          <section style={panelStyle}>
            <h2>Registered Customers</h2>
            <p style={{ color: '#91a9c3' }}>
              {users.length} customer accounts loaded.
            </p>

            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search name, email or phone..."
              style={{
                width: '100%',
                maxWidth: 420,
                padding: 12,
                margin: '8px 0 18px',
                borderRadius: 8,
                border: '1px solid #31516e',
                background: '#071426',
                color: '#fff'
              }}
            />

            <DataTable
              columns={[
                { key: 'name', label: 'CUSTOMER' },
                { key: 'email', label: 'EMAIL' },
                { key: 'phone', label: 'PHONE' },
                {
                  key: 'emailVerified',
                  label: 'VERIFICATION',
                  render: row => row.emailVerified ? 'Verified' : 'Not verified'
                },
                {
                  key: 'createdAt',
                  label: 'REGISTERED',
                  render: row => dateText(row.createdAt)
                },
                {
                  key: 'action',
                  label: 'ACTION',
                  render: row => {
                    const isAdmin =
                      String(row.email || '').toLowerCase() === ADMIN_EMAIL;

                    return isAdmin ? (
                      <strong style={{ color: '#64e6ac' }}>Protected</strong>
                    ) : (
                      <button
                        style={{ ...buttonStyle, background: '#a92f42' }}
                        disabled={Boolean(deletingUserId)}
                        onClick={() => deleteUser(row)}
                      >
                        {deletingUserId === row.id ? 'Deleting...' : 'Delete'}
                      </button>
                    );
                  }
                }
              ]}
              rows={filteredUsers}
              emptyText="No matching customer accounts."
            />
          </section>
        )}

        {activeSection === 'Orders' && (
          <section style={panelStyle}>
            <h2>All Orders</h2>
            <p style={{ color: '#91a9c3' }}>
              Data bundles, AFA registrations and results checker orders.
            </p>

            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search reference, customer, network or recipient..."
              style={{
                width: '100%',
                padding: 12,
                margin: '8px 0 14px',
                borderRadius: 8,
                border: '1px solid #31516e',
                background: '#071426',
                color: '#fff'
              }}
            />

            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 17
            }}>
              {['all', 'pending', 'processing', 'completed', 'failed'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setOrderFilter(filter)}
                  style={{
                    ...buttonStyle,
                    background: orderFilter === filter ? '#087eac' : '#203a55'
                  }}
                >
                  {filter.toUpperCase()}
                </button>
              ))}
            </div>

            <DataTable
              columns={[
                { key: 'reference', label: 'REFERENCE' },
                { key: 'category', label: 'TYPE' },
                { key: 'item', label: 'ITEM' },
                { key: 'recipient', label: 'RECIPIENT' },
                { key: 'customer_email', label: 'CUSTOMER EMAIL' },
                { key: 'amount_pesewas', label: 'AMOUNT', render: row => money(row.amount_pesewas) },
                { key: 'payment_status', label: 'PAYMENT' },
                { key: 'status', label: 'ORDER STATUS' },
                { key: 'created_at', label: 'DATE', render: row => dateText(row.created_at) },
                {
  key: 'action',
  label: 'ACTION',
  render: row => (
    <button
      style={{ ...buttonStyle, background: '#a92f42' }}
      disabled={Boolean(deletingOrderReference)}
      onClick={() => deleteOrder(row)}
    >
      {deletingOrderReference === row.reference
        ? 'Deleting...'
        : 'Delete'}
    </button>
  )
}
              ]}
              rows={filteredOrders}
              emptyText="No orders match this filter."
            />
          </section>
        )}

        {activeSection === 'Wallets' && (
          <section style={panelStyle}>
            <h2>Customer Wallets</h2>
            <p style={{ color: '#91a9c3' }}>
              Live customer wallet balances from the database.
            </p>
            <DataTable
              columns={[
                { key: 'name', label: 'CUSTOMER' },
                { key: 'email', label: 'EMAIL' },
                { key: 'balance_pesewas', label: 'BALANCE', render: row => money(row.balance_pesewas) },
                { key: 'updated_at', label: 'LAST UPDATED', render: row => dateText(row.updated_at) }
              ]}
              rows={wallets}
              emptyText="No customer wallets have been created."
            />
          </section>
        )}

        {activeSection === 'Deposits' && (
          <section style={panelStyle}>
            <h2>Wallet Deposits & Transactions</h2>
            <p style={{ color: '#91a9c3' }}>
              Review wallet transaction references, providers, amounts and statuses.
            </p>
            <DataTable
              columns={[
                { key: 'reference', label: 'REFERENCE' },
                { key: 'name', label: 'CUSTOMER' },
                { key: 'email', label: 'EMAIL' },
                { key: 'amount_pesewas', label: 'AMOUNT', render: row => money(row.amount_pesewas) },
                { key: 'provider', label: 'PROVIDER' },
                { key: 'status', label: 'STATUS' },
                { key: 'description', label: 'DESCRIPTION' },
                { key: 'created_at', label: 'DATE', render: row => dateText(row.created_at) }
              ]}
              rows={deposits}
              emptyText="No wallet deposit transactions have been recorded."
            />
          </section>
        )}
<div style={panelStyle}>
  <h2>Network Stock Control</h2>

  <p style={{ color: '#91a9c3' }}>
    Control which data networks customers can purchase.
    Switch ON to mark a network out of stock.
  </p>

  {[
    'MTN',
    'AirtelTigo iShare',
    'AirtelTigo BigTime',
    'Telecel'
  ].map(network => {
    const outOfStock = Boolean(networkStock[network]);
    const saving = stockSaving === network;

    return (
      <div
        key={network}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          padding: 15,
          marginBottom: 12,
          borderRadius: 12,
          background: '#071426',
          border: '1px solid #24496b'
        }}
      >
        <div>
          <strong style={{ fontSize: 15 }}>
            {network}
          </strong>

          <p style={{
            margin: '6px 0 0',
            color: outOfStock ? '#ff8585' : '#64e6ac',
            fontSize: 12,
            fontWeight: 700
          }}>
            {outOfStock ? 'OUT OF STOCK' : 'AVAILABLE'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={outOfStock}
          disabled={Boolean(stockSaving)}
          onClick={() =>
            updateNetworkStock(network, !outOfStock)
          }
          style={{
            minWidth: 125,
            padding: '12px 15px',
            border: 0,
            borderRadius: 25,
            color: '#fff',
            fontWeight: 800,
            cursor: stockSaving ? 'wait' : 'pointer',
            background: outOfStock ? '#b52d42' : '#087eac',
            opacity: stockSaving && !saving ? 0.5 : 1
          }}
        >
          {saving
            ? 'SAVING...'
            : outOfStock
              ? 'ON · OUT OF STOCK'
              : 'OFF · AVAILABLE'}
        </button>
      </div>
    );
  })}

  <p style={{
    color: '#91a9c3',
    fontSize: 12,
    marginBottom: 0
  }}>
    Changes are saved to the database and applied to the
    customer website and checkout.
  </p>
</div>
        
        {activeSection === 'Settings' && (
          <section>
            <div style={panelStyle}>
              <h2>Administrator Settings</h2>
              <p style={{ color: '#91a9c3' }}>
                Administrator account and system connection information.
              </p>

              <div style={{
                padding: 15,
                borderRadius: 10,
                background: '#071426',
                marginBottom: 12
              }}>
                <strong>Administrator account</strong>
                <p style={{ color: '#27d9ff', marginBottom: 0 }}>
                  {ADMIN_EMAIL}
                </p>
              </div>

              <div style={{
                padding: 15,
                borderRadius: 10,
                background: '#071426',
                marginBottom: 12
              }}>
                <strong>Database connection</strong>
                <p style={{ color: '#64e6ac', marginBottom: 0 }}>
                  Connected — live records loaded from Neon.
                </p>
              </div>

              <div style={{
                padding: 15,
                borderRadius: 10,
                background: '#071426',
                marginBottom: 12
              }}>
                <strong>Payment provider</strong>
                <p style={{ color: '#91a9c3', marginBottom: 0 }}>
                  Paystack — existing checkout configuration preserved.
                </p>
              </div>

              <div style={{
                padding: 15,
                borderRadius: 10,
                background: '#071426',
                marginBottom: 12
              }}>
                <strong>Data supplier</strong>
                <p style={{ color: '#91a9c3', marginBottom: 0 }}>
                  King Flexy — existing automatic delivery configuration preserved.
                </p>
              </div>

              <button
                style={buttonStyle}
                onClick={loadAdminData}
                disabled={loading}
              >
                {loading ? 'Checking...' : 'Refresh System Information'}
              </button>
            </div>

            <div style={panelStyle}>
              <h3>Security</h3>
              <p style={{ color: '#91a9c3' }}>
                Only the authorised administrator email can access this control center.
                Payment secret keys and supplier credentials are kept on the server
                and are never displayed here.
              </p>
              <button
                style={{ ...buttonStyle, background: '#a92f42' }}
                onClick={handleLogout}
              >
                Sign Out of Administrator Account
              </button>
            </div>
          </section>
        )}

        <footer style={{
          marginTop: 35,
          paddingTop: 18,
          borderTop: '1px solid #203a55',
          color: '#66819e',
          textAlign: 'center',
          fontSize: 11
        }}>
          AIRDATA GH ADMINISTRATION
        </footer>
      </div>
    </main>
  );
}
