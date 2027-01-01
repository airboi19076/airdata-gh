
import React, { useEffect, useRef, useState } from 'react';
import InScopeAI from './InScopeAI';
import Admin from './Admin';
import { authClient } from './auth-client';
import AgentShop from './AgentShop';

const WHATSAPP_NUMBER = '233548206175';

const networkBundles = {
  MTN: [
  ['1GB', '4.95'], ['2GB', '9.90'], ['3GB', '14.85'],
  ['4GB', '19.80'], ['5GB', '24.75'], ['6GB', '29.70'],
  ['8GB', '39.60'], ['10GB', '49.50'], ['15GB', '74.25'],
  ['20GB', '99.00'], ['25GB', '123.75'], ['30GB', '148.50'],
  ['40GB', '198.00'], ['50GB', '247.50']
],
  'AirtelTigo iShare': [
    ['1GB', '4.30'], ['2GB', '8.60'], ['3GB', '12.90'],
    ['4GB', '17.20'], ['5GB', '21.50'], ['6GB', '25.80'],
    ['7GB', '30.10'], ['8GB', '34.40'], ['10GB', '43.00'],
    ['15GB', '64.50'], ['20GB', '86.00']
  ],
  'AirtelTigo BigTime': [
    ['20GB', '74.00'], ['25GB', '79.00'], ['30GB', '84.00'],
    ['40GB', '99.00'], ['50GB', '109.00'], ['100GB', '179.00'],
    ['200GB', '323.00'], ['250GB', '416.00']
  ],
  Telecel: [
    ['10GB', '42.00'], ['15GB', '63.00'], ['20GB', '84.00'],
    ['25GB', '105.00'], ['30GB', '126.00'],
    ['40GB', '168.00'], ['50GB', '210.00']
  ]
};

const checkerServices = [
  { name: 'WASSCE Results Checker', price: 19 },
  { name: 'NOV/DEC Results Checker', price: 19 },
  { name: 'BECE Results Checker', price: 19 }
];

const navigation = [
  { page: 'dashboard', icon: '⌂', label: 'Home' },
  { page: 'buy-data', icon: '▤', label: 'Buy Data' },
 { page: 'buy-airtime', icon: '☎', label: 'Buy Airtime' },
  { page: 'digital-services', icon: '✦', label: 'Services' },
  { page: 'settings', icon: '⚙', label: 'Settings' }
];

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [customerUser, setCustomerUser] = useState(null);
  const [profilePhone, setProfilePhone] = useState('');
const [profileMessage, setProfileMessage] = useState('');
const [currentPassword, setCurrentPassword] = useState('');
const [newPassword, setNewPassword] = useState('');
const [confirmNewPassword, setConfirmNewPassword] = useState('');
const [passwordMessage, setPasswordMessage] = useState('');
const [passwordBusy, setPasswordBusy] = useState(false);
const [showNotifications, setShowNotifications] = useState(false);
const [notificationsSeen, setNotificationsSeen] = useState(false);
  const [page, setPage] = useState(
    new URLSearchParams(window.location.search).get('page') || 'dashboard'
  );

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('airdata-theme') === 'dark'
  );

  const [network, setNetwork] = useState('MTN');
  const [networkStock, setNetworkStock] = useState({
  MTN: true,
  'AirtelTigo iShare': false,
  'AirtelTigo BigTime': false,
  Telecel: false
});
  const [selected, setSelected] = useState(networkBundles.MTN[0]);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [phone, setPhone] = useState('');
const [checkoutEmail, setCheckoutEmail] = useState('');
  const [airtimeNetwork, setAirtimeNetwork] = useState('MTN');
const [airtimePhone, setAirtimePhone] = useState('');
const [airtimeAmount, setAirtimeAmount] = useState('1');
const [airtimeEmail, setAirtimeEmail] = useState('');
const [airtimeLoading, setAirtimeLoading] = useState(false);
const [airtimeMessage, setAirtimeMessage] = useState('');
const [airtimeReference, setAirtimeReference] = useState('');
  const [numberVerification, setNumberVerification] = useState('idle');
const [verifiedRecipient, setVerifiedRecipient] = useState('');
const [verifiedNetwork, setVerifiedNetwork] = useState('');
const [verificationMessage, setVerificationMessage] = useState('');
const [verifyingNumber, setVerifyingNumber] = useState(false);
const verificationRequestRef = useRef(0);
  const [agentCode] = useState(
  () => new URLSearchParams(window.location.search).get('agent') || ''
);
const [agentInfo, setAgentInfo] = useState(null);
const [agentLoadError, setAgentLoadError] = useState('');
const [agentLoading, setAgentLoading] = useState(
  Boolean(new URLSearchParams(window.location.search).get('agent'))
);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [reference, setReference] = useState('');
  const [replacementStatus, setReplacementStatus] = useState('');

    const [customerOrders, setCustomerOrders] = useState([]);
  const [totalSpentPesewas, setTotalSpentPesewas] = useState(0);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [ordersFilter, setOrdersFilter] = useState('all');
  const [replacementBusyRef, setReplacementBusyRef] = useState('');
  const [digitalService, setDigitalService] = useState('afa');
    const [afaForm, setAfaForm] = useState({
  fullName: '',
  phone: '',
  email: '',
  occupation: '',
  dateOfBirth: '',
  idNumber: '',
  region: '',
  town: ''
});

  const [afaLoading, setAfaLoading] = useState(false);
  const [afaReference, setAfaReference] = useState('');
  const [afaStatus, setAfaStatus] = useState('');

  const [checkerType, setCheckerType] = useState(checkerServices[0].name);
  const [checkerQuantity, setCheckerQuantity] = useState('1');
  const [checkerPhone, setCheckerPhone] = useState('');
  const [serviceMessage, setServiceMessage] = useState('');

  const bundles = networkBundles[network] || networkBundles.MTN;

const getBundlePrice = (bundle) => {
  const basePrice = Number(bundle[1]);
  const volume = Number.parseInt(bundle[0], 10);
  const marginPesewas = Number(
    agentInfo?.margins_pesewas?.[network] || 0
  );

  const agentProfit = agentInfo
    ? (marginPesewas * volume) / 100
    : 0;

  return (basePrice + agentProfit).toFixed(2);
};

const activeBundle =
  bundles.find(item => item[0] === selected[0]) || bundles[0];

  const selectedChecker =
    checkerServices.find(item => item.name === checkerType) ||
    checkerServices[0];

  const checkerTotal = selectedChecker.price * Number(checkerQuantity);

useEffect(() => {
  let active = true;

  async function loadCustomerAccount() {
    try {
      const result = await authClient.getSession();

      if (!active || result.error) return;

      setCustomerUser(
        result.data?.user ||
        result.data?.session?.user ||
        null
      );
    } catch {
      if (active) setCustomerUser(null);
    }
  }

  loadCustomerAccount();

  return () => {
    active = false;
  };
}, []);
useEffect(() => {
  let active = true;

  const loadNetworkStock = async () => {
    try {
      const response = await fetch('/api/network-stock');

      if (!response.ok) return;

      const result = await response.json();

      if (active && result.settings) {
        setNetworkStock(result.settings);
      }
    } catch (error) {
      console.error('Network stock refresh failed:', error);
    }
  };

  loadNetworkStock();

  const interval = window.setInterval(loadNetworkStock, 15000);

  return () => {
    active = false;
    window.clearInterval(interval);
  };
}, []);
  
useEffect(() => {
  if (phone.length !== 10) return;

  const timer = setTimeout(() => {
    verifyRecipientNumber(phone, network);
  }, 400);

  return () => clearTimeout(timer);
}, [phone, network]);
  
async function getCustomerAccessToken() {
  const response = await fetch(
    'https://ep-crimson-cloud-bfxxocl4.neonauth.c-5.us-west-2.aws.neon.tech/neondb/auth/token',
    {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' }
    }
  );

  const data = await response.json();
  const token = data?.token;

  if (
    !response.ok ||
    typeof token !== 'string' ||
    token.split('.').length !== 3
  ) {
    throw new Error('Please sign in again to view your orders.');
  }

  return token;
}

async function loadCustomerOrders() {
  if (!customerUser) {
    setCustomerOrders([]);
    setOrdersError('Sign in to view your orders.');
    return;
  }

  setOrdersLoading(true);
  setOrdersError('');

  try {
    const token = await getCustomerAccessToken();

    const response = await fetch('/api/checkout/orders', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json'
      }
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Could not load your orders.');
    }

    setCustomerOrders(
      Array.isArray(result.orders) ? result.orders : []
    );
        setTotalSpentPesewas(Number(result.totalSpentPesewas || 0));
  } catch (error) {
    setOrdersError(error.message || 'Could not load your orders.');
  } finally {
    setOrdersLoading(false);
  }
}

useEffect(() => {
  if (!customerUser?.id) {
    setCustomerOrders([]);
    setTotalSpentPesewas(0);
    return;
  }

  if (!['dashboard', 'orders'].includes(page)) return;

  loadCustomerOrders();

  const timer = setInterval(() => {
    loadCustomerOrders();
  }, 30000);

  return () => clearInterval(timer);
}, [page, customerUser?.id]);

useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const reference = params.get('afa_reference');

  if (!reference) return;

  setAfaReference(reference);
  setAfaLoading(true);
  setServiceMessage('Verifying your AFA payment...');

  async function verifyAfaPayment() {
    try {
      const response = await fetch('/api/afa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reference })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Payment verification failed.');
      }

      setAfaStatus(data.status || 'processing');
      setServiceMessage(data.message || 'Payment verification completed.');

    } catch (error) {
      setServiceMessage(error.message || 'Could not verify your payment.');
    } finally {
      setAfaLoading(false);
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname + window.location.hash
      );
    }
  }

  verifyAfaPayment();
}, []);
const visibleOrders = customerOrders.filter(order => {
  const status = String(
    order.supplier_status || order.status || ''
  ).toLowerCase();

  if (ordersFilter === 'processing') {
    return !['completed', 'failed', 'refunded'].includes(status);
  }

  if (ordersFilter === 'delivered') {
    return status === 'completed';
  }

  if (ordersFilter === 'failed') {
    return ['failed', 'refunded'].includes(status);
  }

  return true;
});

function maskRecipient(value) {
  const digits = String(value || '');

  return digits.length >= 10
    ? `${digits.slice(0, 3)}••••${digits.slice(-3)}`
    : 'Not available';
}

async function requestOrderReplacement(orderReference) {
  if (!customerUser || replacementBusyRef) return;

  setReplacementBusyRef(orderReference);
  setOrdersError('');

  try {
    const token = await getCustomerAccessToken();

    const response = await fetch('/api/checkout/replace', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ reference: orderReference })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Replacement request failed.');
    }

    await loadCustomerOrders();
  } catch (error) {
    setOrdersError(
      error.message || 'Unable to request a free replacement.'
    );
  } finally {
    setReplacementBusyRef('');
  }
}

const visibleNavigation = customerUser
  ? [
      navigation[0],
      navigation[1],
      navigation[2],
      { page: 'orders', icon: '▣', label: 'Orders' },
      { page: 'agent-shop', icon: '💼', label: 'Agent Shop' }
    ]
  : navigation;
const customerFirstName =
  String(customerUser?.name || '').trim().split(/\s+/)[0] || 'there';


useEffect(() => {
  if (!customerUser?.id) {
    setProfilePhone('');
    return;
  }

  const savedPhone = localStorage.getItem(
    `airdata-profile-phone-${customerUser.id}`
  );

  setProfilePhone(
    savedPhone || customerUser.phoneNumber || customerUser.phone || ''
  );
}, [customerUser?.id]);

function saveCustomerProfile(event) {
  event.preventDefault();

  if (!customerUser?.id) return;

  const cleanedPhone = profilePhone.replace(/\s+/g, '');

  if (cleanedPhone && !/^0\d{9}$/.test(cleanedPhone)) {
    setProfileMessage('Enter a valid 10-digit Ghana phone number.');
    return;
  }

  localStorage.setItem(
    `airdata-profile-phone-${customerUser.id}`,
    cleanedPhone
  );

  setProfilePhone(cleanedPhone);
  setProfileMessage('Phone number saved on this device.');
}

async function submitPasswordChange(event) {
  event.preventDefault();

  if (passwordBusy) return;

  if (newPassword.length < 8) {
    setPasswordMessage('New password must contain at least 8 characters.');
    return;
  }

  if (newPassword !== confirmNewPassword) {
    setPasswordMessage('The new passwords do not match.');
    return;
  }

  setPasswordBusy(true);
  setPasswordMessage('');

  try {
    const result = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true
    });

    if (result?.error) {
      throw new Error(result.error.message);
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');

    setPasswordMessage('Password changed successfully.');
  } catch (error) {
    setPasswordMessage(error.message || 'Password change failed.');
  } finally {
    setPasswordBusy(false);
  }
}

async function toggleNotifications() {
  const opening = !showNotifications;
  setShowNotifications(opening);

  if (opening && customerUser) {
    await loadCustomerOrders();
    setNotificationsSeen(true);
  }
}

const notificationItems = customerOrders.slice(0, 8).map(order => ({
  id: order.reference || order.id,
  title: `${order.network || 'Data'} ${
    order.volume_gb ? `${order.volume_gb}GB` : 'bundle'
  } order`,
  status: String(
    order.supplier_status || order.status || 'processing'
  ).replace(/_/g, ' '),
  reference: order.reference || 'Reference unavailable'
}));

  
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem('airdata-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const syncPage = () => {
      const params = new URLSearchParams(window.location.search);
      const nextPage = params.get('page') || 'dashboard';
      const returnedReference = params.get('reference');

      setPage(nextPage);

      if (returnedReference) {
        setReference(returnedReference);
        setOrderStatus('processing');
        setMessage('Payment return received. Checking your order...');
      }
    };

    syncPage();
    window.addEventListener('popstate', syncPage);
    return () => window.removeEventListener('popstate', syncPage);
  }, []);

  useEffect(() => {
    if (
      !reference ||
     !['pending', 'queued', 'blacklisted', 'processing', 'awaiting_payment', 'submitting'].includes(orderStatus)
    ) return;

    checkOrderStatus(true);
    const timer = setInterval(() => checkOrderStatus(true), 15000);
    return () => clearInterval(timer);
  }, [reference, orderStatus]);
  useEffect(() => {
  if (!agentCode) return;

  let active = true;

  async function loadAgentShop() {
    setAgentLoading(true);
    setAgentLoadError('');

    try {
      const response = await fetch(
        `/api/agent/shop?code=${encodeURIComponent(agentCode)}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || 'This agent shop is unavailable.'
        );
      }

      if (active) {
        setAgentInfo(result.agent);
      }
    } catch (error) {
      if (active) {
        setAgentLoadError(
          error.message || 'Could not load agent pricing.'
        );
      }
    } finally {
      if (active) {
        setAgentLoading(false);
      }
    }
  }

  loadAgentShop();

  return () => {
    active = false;
  };
}, [agentCode]);
  function navigate(nextPage) {
  const params = new URLSearchParams(window.location.search);

  if (nextPage === 'dashboard') {
    params.delete('page');
  } else {
    params.set('page', nextPage);
  }

  const query = params.toString();

  window.history.pushState(
    {},
    '',
    query ? `/?${query}` : '/'
  );

  setPage(nextPage);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

  function changeNetwork(value) {
  verificationRequestRef.current += 1;

  setNetwork(value);
  setSelected(networkBundles[value][0]);
  setPhone('');
  setNumberVerification('idle');
  setVerifiedRecipient('');
  setVerifiedNetwork('');
  setVerificationMessage('');
  setVerifyingNumber(false);
  setMessage('');
  setReference('');
  setOrderStatus('');
}

async function verifyRecipientNumber(
  recipient = phone,
  selectedNetwork = network
) {
  if (!/^0\d{9}$/.test(recipient)) return;

  const requestId = ++verificationRequestRef.current;

  setNumberVerification('checking');
  setVerifyingNumber(true);
  setVerifiedRecipient('');
  setVerifiedNetwork('');
  setVerificationMessage('Checking number with King Flexy...');

  try {
    const response = await fetch('/api/checkout/verify-number', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        network: selectedNetwork,
        recipient
      })
    });

    const result = await response.json();

    if (requestId !== verificationRequestRef.current) return;

    if (!response.ok || result.success !== true) {
      throw new Error(
        result.error || 'Number verification failed.'
      );
    }

    if (result.allowed === true) {
      setNumberVerification('verified');
      setVerifiedRecipient(recipient);
      setVerifiedNetwork(selectedNetwork);

      setVerificationMessage(
        selectedNetwork === 'MTN'
          ? 'Number verified and accepted for MTN data delivery.'
          : 'Network accepted. Subscriber registration is not checked for this network.'
      );
    } else {
      setNumberVerification('unverified');
      setVerificationMessage(
        'This number is not registered yet. King Flexy has automatically submitted it for registration. Tap Verify Now to check again.'
      );
    }

  } catch (error) {
    if (requestId === verificationRequestRef.current) {
      setNumberVerification('error');
      setVerificationMessage(
        error.message || 'Verification failed. Please try again.'
      );
    }
  } finally {
    if (requestId === verificationRequestRef.current) {
      setVerifyingNumber(false);
    }
  }
}
  
async function buyAirtimeNow() {
  if (airtimeLoading) return;

  if (!/^0\d{9}$/.test(airtimePhone)) {
    setAirtimeMessage('Enter a valid 10-digit Ghana phone number.');
    return;
  }

  const amount = Number(airtimeAmount);
  if (!Number.isInteger(amount) || amount < 1 || amount > 500) {
    setAirtimeMessage('Enter an amount between GH₵1 and GH₵500.');
    return;
  }

  setAirtimeLoading(true);
  setAirtimeMessage('Preparing secure payment...');

  try {
    const headers = { 'Content-Type': 'application/json' };

    if (customerUser) {
      headers.Authorization = `Bearer ${await getCustomerAccessToken()}`;
    }

    const response = await fetch('/api/checkout/airtime-initialize', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        network: airtimeNetwork,
        beneficiary_phone: airtimePhone,
        amount,
        email: customerUser?.email || airtimeEmail
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Could not start airtime payment.');
    }

    if (!result.payment_url) {
      throw new Error('Paystack did not return a payment link.');
    }

    setAirtimeReference(result.reference);
    window.location.href = result.payment_url;
  } catch (error) {
    setAirtimeMessage(error.message || 'Airtime checkout failed.');
  } finally {
    setAirtimeLoading(false);
  }
}

  async function orderNow() {
    if (loading) return;

    if (networkStock[network]) {
  setMessage(`${network} data is currently out of stock. Please check back soon.`);
  setOrderStatus('error');
  return;
}
    if (!/^0\d{9}$/.test(phone)) {
      setMessage('Enter a valid 10-digit Ghana phone number.');
      setOrderStatus('error');
      return;
    }
if (
  numberVerification !== 'verified' ||
  verifiedRecipient !== phone ||
  verifiedNetwork !== network
) {
  setMessage('Please verify the recipient number before making payment.');
  setOrderStatus('error');
  return;
}
    
    const paymentEmail = String(
      customerUser?.email || checkoutEmail
    ).trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(paymentEmail)) {
      setMessage('Enter a valid email address for your payment.');
      setOrderStatus('error');
      return;
    }

    setLoading(true);
    setMessage('Preparing your secure payment...');
    setOrderStatus('pending');

    try {
      const checkoutHeaders = {
        'Content-Type': 'application/json'
      };

      if (customerUser) {
        checkoutHeaders.Authorization =
          `Bearer ${await getCustomerAccessToken()}`;
      }

      const response = await fetch('/api/checkout/initialize', {
        method: 'POST',
        headers: checkoutHeaders,
        body: JSON.stringify({
          network,
          volume_gb: Number.parseInt(selected[0], 10),
          recipient: phone,
          email: paymentEmail,
          agent_code: agentCode || null
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Unable to initialize payment.');
      }

      if (!result.payment_url || !result.reference) {
        throw new Error('Payment provider did not return a valid payment link.');
      }

      setReference(result.reference);
      setOrderStatus('awaiting_payment');
      setMessage('Your order has been created. Redirecting to payment...');
      setShowOrderModal(false);
      window.location.href = result.payment_url;
    } catch (error) {
      setOrderStatus('error');
      setMessage(error.message || 'Payment could not be initialized.');
    } finally {
      setLoading(false);
    }
  }


  async function checkOrderStatus(silent = false) {
    if (!reference) return;

    if (!silent) {
      setLoading(true);
      setMessage('Checking your order status...');
    }

    try {
      const response = await fetch(
        `/api/checkout/status?reference=${encodeURIComponent(reference)}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Unable to check order status.');
      }

      const status = String(result.status || 'pending').toLowerCase();
      setOrderStatus(status);
      setReplacementStatus(result.replacement_status || '');

      setMessage(
        result.message ||
        (status === 'completed'
          ? 'Your data bundle has been delivered successfully.'
          : status === 'failed'
            ? 'Your order could not be completed. Please contact support.'
            : 'Your order is being processed. Please wait.')
      );
    } catch (error) {
      if (!silent) {
        setMessage(error.message || 'Unable to check your order status.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }

    
    async function requestReplacement() {
      if (!reference || loading) return;

      if (!customerUser) {
        setMessage('Please sign in to request a free replacement.');
        setOrderStatus('error');
        return;
      }

      setLoading(true);
      setMessage('Submitting your free replacement request...');

      try {
        const token = await getCustomerAccessToken();

        if (!token) {
          throw new Error('Please sign in again to continue.');
        }

        const response = await fetch('/api/checkout/replace', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ reference })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || data.error || 'Replacement request failed.');
        }

        setMessage(data.message || 'Your replacement request was submitted successfully.');
        setOrderStatus('success');
      } catch (error) {
        setMessage(error.message || 'Unable to submit replacement request.');
        setOrderStatus('error');
      } finally {
        setLoading(false);
      }
    }


    function updateAfa(field, value) {
    setAfaForm(previous => ({ ...previous, [field]: value }));
    setServiceMessage('');
  }

  async function submitAfaRequest(event) {
    event.preventDefault();

    const {
      fullName,
      phone,
      email,
      occupation,
      dateOfBirth,
      idNumber,
      region,
      town
    } = afaForm;

    if (
      !fullName.trim() ||
      !/^0\d{9}$/.test(phone) ||
      !email.trim() ||
      !occupation.trim() ||
      !dateOfBirth ||
      !/^GHA-[A-Z0-9]{9}-[A-Z0-9]$/i.test(idNumber.trim()) ||
      !region ||
      !town.trim()
    ) {
      setServiceMessage('Please complete all fields correctly.');
      return;
    }

    setAfaLoading(true);
    setServiceMessage('');
    setAfaStatus('');

    try {
      const response = await fetch('/api/afa/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone,
          email: email.trim(),
          occupation: occupation.trim(),
          date_of_birth: dateOfBirth,
          id_number: idNumber.trim().toUpperCase(),
          region,
          location: town.trim()
        })
      });

      const data = await response.json();

      if (!response.ok || !data.payment_url) {
        throw new Error(data.error || 'Could not initialize payment.');
      }

      setAfaReference(data.reference);
      window.location.href = data.payment_url;

    } catch (error) {
      setServiceMessage(error.message || 'AFA payment could not be started.');
      setAfaLoading(false);
    }
  }

  async function checkAfaStatus(reference = afaReference) {
    if (!reference) return;

    setAfaLoading(true);

    try {
      const response = await fetch(
        `/api/afa/status?reference=${encodeURIComponent(reference)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not check registration status.');
      }

      setAfaReference(data.reference || reference);
      setAfaStatus(data.status || 'pending');
      setServiceMessage(data.message || 'Registration status updated.');

    } catch (error) {
      setServiceMessage(error.message || 'Could not check registration status.');
    } finally {
      setAfaLoading(false);
    }
  }
  function submitCheckerRequest(event) {
    event.preventDefault();

    const quantity = Number(checkerQuantity);

    if (!/^0\d{9}$/.test(checkerPhone)) {
      setServiceMessage('Enter a valid 10-digit Ghana phone number.');
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      setServiceMessage('Choose a quantity between 1 and 20.');
      return;
    }

    const text = [
      'EXAMINATION RESULTS CHECKER ORDER',
      `Checker: ${checkerType}`,
      `Quantity: ${quantity}`,
      `Unit price: GH₵${selectedChecker.price.toFixed(2)}`,
      `Total: GH₵${checkerTotal.toFixed(2)}`,
      `Customer phone: ${checkerPhone}`
    ].join('\n');

    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
      '_blank'
    );

    setServiceMessage(
      'Your request is ready. Availability and payment will be confirmed on WhatsApp.'
    );
  }

  if (window.location.pathname === '/admin') {
    return <Admin />;
  }

  return (
    <main className={darkMode ? 'dark-mode' : 'light-mode'}>
      <style>{`
        * { box-sizing: border-box; }

        :root {
          font-family: Inter, Arial, sans-serif;
          color-scheme: light;
        }

        body {
          margin: 0;
          font-family: Inter, Arial, sans-serif;
          background: #f3f7fc;
        }

        main {
          min-height: 100vh;
          padding-bottom: 105px;
          background: #f4f7fc;
          color: #10213b;
          transition: background .3s, color .3s;
        }

        .dark-mode {
          background: #071426;
          color: #edf5ff;
        }

        .topbar {
          position: relative;
          z-index: 10;
          min-height: 72px;
          padding: 17px 6%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          color: white;
          background: rgba(5, 20, 43, .97);
          border-bottom: 1px solid #ffffff15;
          box-shadow: 0 8px 30px #06152b20;
        }

        .brand {
          font-size: 23px;
          font-weight: 950;
          letter-spacing: -1px;
        }

        .brand span { color: #38c7ff; }

        .theme-button {
          width: 42px;
          height: 42px;
          border: 1px solid #ffffff24;
          border-radius: 13px;
          color: white;
          background: #ffffff10;
          font-size: 18px;
          cursor: pointer;
        }
        .menu-button {
  width: 43px;
  height: 43px;
  border: 1px solid #ffffff30;
  border-radius: 12px;
  color: white;
  background: #ffffff12;
  font-size: 24px;
  cursor: pointer;
}

.air-sidebar-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(0, 0, 0, .65);
}

.air-sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 1201;
  width: min(340px, 86vw);
  overflow-y: auto;
  padding: 25px 18px 100px;
  background: linear-gradient(160deg, #071a35, #0b3157);
  color: white;
  box-shadow: 15px 0 45px #0008;
  animation: airMenuSlide .25s ease-out;
}

@keyframes airMenuSlide {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}

.air-sidebar-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  font-size: 20px;
}

.air-sidebar-head span {
  color: #38c7ff;
}

.air-sidebar-head button {
  border: 0;
  background: transparent;
  color: white;
  font-size: 28px;
}

.air-sidebar-profile {
  padding: 17px;
  margin-bottom: 25px;
  border: 1px solid #ffffff25;
  border-radius: 17px;
  background: #ffffff10;
}

.air-sidebar-profile strong,
.air-sidebar-profile small {
  display: block;
  overflow-wrap: anywhere;
}

.air-sidebar-profile small {
  margin-top: 7px;
  color: #aac5e3;
  font-size: 11px;
}

.air-sidebar-avatar {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  margin-bottom: 12px;
  border-radius: 50%;
  background: #087cff;
  font-size: 20px;
  font-weight: 900;
}

.air-sidebar-label {
  margin: 22px 0 8px;
  color: #8eb6dc;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 1.4px;
}

.air-sidebar > button {
  display: block;
  width: 100%;
  padding: 14px 12px;
  margin: 4px 0;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: white;
  text-align: left;
  font-size: 14px;
  cursor: pointer;
}

.air-sidebar > button:hover {
  background: #ffffff18;
}

        .content {
          width: min(1100px, 100%);
          margin: 42px auto;
          padding: 0 22px;
        }

        .panel {
          position: relative;
          padding: 30px;
          margin-bottom: 24px;
          border: 1px solid #e2eaf5;
          border-radius: 23px;
          color: #14243d;
          background: white;
          box-shadow: 0 15px 45px rgba(18, 49, 88, .065);
        }

        .panel h2 {
          margin: 0 0 12px;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: -.8px;
        }

        .panel h3 { margin-top: 0; }

        label {
          display: block;
          margin: 19px 0 9px;
          font-size: 13px;
          font-weight: 800;
        }

        input, select, textarea {
          width: 100%;
          padding: 15px;
          border: 1px solid #d8e2ef;
          border-radius: 13px;
          outline: none;
          background: #f9fbff;
          color: #172b4d;
          font: inherit;
          transition: .2s;
        }

        input:focus, select:focus, textarea:focus {
          border-color: #168bff;
          box-shadow: 0 0 0 4px #168bff17;
          background: white;
        }

        .network-grid, .bundle-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
          gap: 13px;
          margin: 19px 0;
        }

        .network-button, .bundle-button {
          min-height: 60px;
          padding: 15px 12px;
          border: 1px solid #dce6f2;
          border-radius: 15px;
          color: #18304f;
          background: #f8faff;
          font-weight: 850;
          cursor: pointer;
          transition: .23s;
        }

        .network-button:hover, .bundle-button:hover {
          border-color: #168bff;
          transform: translateY(-3px);
          box-shadow: 0 9px 23px #087cff17;
        }

        .network-button.active, .bundle-button.active {
          border: 2px solid #087cff;
          color: #0757bd;
          background: linear-gradient(140deg, #e9f4ff, #f5fbff);
          box-shadow: 0 7px 22px #087cff1c;
        }

        .bundle-button span {
          display: block;
          margin-top: 8px;
          color: #087cff;
          font-size: 13px;
          font-weight: 850;
        }

        .bundle-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
          gap: 13px;
          margin: 18px 0;
        }

        .bundle-card {
          padding: 17px 13px;
          border: 1px solid #dce6f2;
          border-radius: 17px;
          text-align: center;
          background: #f8faff;
        }

        .bundle-card strong {
          display: block;
          font-size: 22px;
          color: #14243d;
        }

        .bundle-card-price {
          display: block;
          margin: 8px 0 13px;
          color: #087cff;
          font-weight: 900;
        }

        .bundle-card button {
          width: 100%;
          padding: 11px 8px;
          border: 0;
          border-radius: 11px;
          color: white;
          background: linear-gradient(110deg, #087cff, #0754c7);
          font-weight: 850;
          cursor: pointer;
        }

        .network-mark {
          display: inline-grid;
          place-items: center;
          min-width: 34px;
          height: 27px;
          padding: 0 7px;
          margin-right: 8px;
          border-radius: 7px;
          color: #10213b;
          background: #ffd500;
          font-size: 11px;
          font-weight: 950;
        }

        .network-logo {
  width: 75px;
  height: 42px;
  object-fit: contain;
  display: block;
  margin: 0 auto 8px;
}

        .order-overlay {
          position: fixed;
          inset: 0;
          z-index: 1200;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
          background: #031126c9;
        }

        .order-modal {
          width: min(470px, 100%);
          max-height: 90vh;
          overflow: auto;
          padding: 25px;
          border-radius: 22px;
          background: white;
          color: #14243d;
          box-shadow: 0 25px 80px #0005;
        }

        .order-modal-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .order-close {
          border: 0;
          background: #edf3fa;
          border-radius: 10px;
          padding: 9px 13px;
          font-size: 18px;
        }

        .dark-mode .bundle-card {
          background: #10233b;
          border-color: #294766;
        }

        .dark-mode .bundle-card strong {
          color: #edf5ff;
        }

        .primary {
          width: 100%;
          padding: 16px 20px;
          margin-top: 17px;
          border: 0;
          border-radius: 14px;
          color: white;
          background: linear-gradient(110deg, #087cff, #0754c7);
          font-size: 15px;
          font-weight: 900;
          cursor: pointer;
          box-shadow: 0 9px 24px #087cff35;
          transition: .25s;
        }

        .primary:hover:not(:disabled) {
          transform: translateY(-3px);
          box-shadow: 0 14px 30px #087cff45;
        }

        .primary:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .status {
          padding: 17px;
          margin-top: 18px;
          border: 1px solid #cfe4ff;
          border-radius: 14px;
          color: #174b86;
          background: #edf6ff;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .muted {
          color: #71839b;
          line-height: 1.8;
        }


        .orders-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 14px;
        }

        .orders-eyebrow {
          margin: 0 0 7px;
          color: #168bff;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .orders-refresh {
          border: 1px solid #cbd9eb;
          border-radius: 11px;
          padding: 10px 13px;
          color: #1269c8;
          background: #f4f8ff;
          font-weight: 800;
        }

        .orders-summary {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          margin: 22px 0;
        }

        .orders-summary div {
          padding: 15px 10px;
          border: 1px solid #dce6f2;
          border-radius: 14px;
          background: #f7faff;
          text-align: center;
        }

        .orders-summary strong,
        .orders-summary span {
          display: block;
        }

        .orders-summary strong {
          font-size: 23px;
          color: #087cff;
        }

        .orders-summary span {
          margin-top: 4px;
          color: #71839b;
          font-size: 11px;
          font-weight: 750;
        }

        .orders-filters {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding: 3px 0 13px;
        }

        .orders-filters button {
          flex: 0 0 auto;
          border: 1px solid #dce6f2;
          border-radius: 20px;
          padding: 9px 14px;
          background: #f8faff;
          color: #526780;
          font-weight: 800;
        }

        .orders-filters button.active {
          background: #087cff;
          border-color: #087cff;
          color: white;
        }

        .orders-empty {
          padding: 28px 12px;
          text-align: center;
          color: #71839b;
        }

        .orders-list {
          display: grid;
          gap: 13px;
        }

        .customer-order-card {
          padding: 18px;
          border: 1px solid #dce6f2;
          border-radius: 17px;
          background: #fbfdff;
        }

        .customer-order-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }

        .customer-order-top strong,
        .customer-order-top span {
          display: block;
        }

        .customer-order-top strong {
          color: #14243d;
          font-size: 16px;
        }

        .customer-order-top div span {
          margin-top: 5px;
          color: #71839b;
          font-size: 13px;
        }

        .order-status-pill {
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 900;
          text-transform: capitalize;
          white-space: nowrap;
        }

        .order-status-pill.delivered {
          background: #e3f8ed;
          color: #167346;
        }

        .order-status-pill.failed {
          background: #ffeded;
          color: #b42318;
        }

        .order-status-pill.processing {
          background: #eaf3ff;
          color: #1765b7;
        }

        .customer-order-amount {
          margin: 15px 0;
          color: #087cff;
          font-size: 22px;
          font-weight: 950;
        }

        .customer-order-details {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .customer-order-details span {
          color: #71839b;
          font-size: 11px;
        }

        .customer-order-details strong {
          display: block;
          margin-top: 4px;
          color: #263c58;
          font-size: 12px;
          overflow-wrap: anywhere;
          text-transform: capitalize;
        }

        .replacement-note {
          color: #167346;
          font-size: 12px;
          font-weight: 800;
        }

        .replacement-button {
          width: 100%;
          margin-top: 15px;
          padding: 13px;
          border: 0;
          border-radius: 12px;
          color: white;
          background: linear-gradient(110deg, #087cff, #0754c7);
          font-weight: 900;
        }

        .replacement-button:disabled,
        .orders-refresh:disabled {
          opacity: .6;
        }

        .orders-footnote {
          margin-top: 18px;
          color: #8392a6;
          font-size: 11px;
          line-height: 1.6;
        }

        .dark-mode .orders-summary div,
        .dark-mode .customer-order-card {
          background: #10233b;
          border-color: #294766;
        }

        .dark-mode .customer-order-top strong,
        .dark-mode .customer-order-details strong {
          color: #edf5ff;
        }

        .dark-mode .orders-filters button {
          background: #10233b;
          border-color: #294766;
          color: #b9cce2;
        }

        .dark-mode .orders-filters button.active {
          background: #087cff;
          color: white;
        }

        .digital-tabs {
          display: flex;
          gap: 12px;
          margin: 20px 0;
        }

        .digital-tabs button {
          flex: 1;
          padding: 14px;
          border: 1px solid #dce6f2;
          border-radius: 13px;
          color: #18304f;
          background: #f8faff;
          font-weight: 850;
          cursor: pointer;
        }

        .digital-tabs button.active {
          color: white;
          background: #087cff;
          border-color: #087cff;
        }

        .price {
          padding: 18px;
          margin: 18px 0;
          border: 1px solid #cfe4ff;
          border-radius: 15px;
          color: #174b86;
          background: linear-gradient(135deg, #edf6ff, #f7fbff);
          line-height: 2;
        }

        footer {
          padding: 45px 20px;
          margin-top: 65px;
          text-align: center;
          color: white;
          background:
            radial-gradient(circle at 50% 0%, #10569a, transparent 55%),
            #041329;
        }

        footer h2 {
          font-size: 27px;
          font-weight: 950;
        }

        footer p { color: #c1d8f1; }

        .splash {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          color: white;
          background:
            radial-gradient(circle at 50% 40%, #14569a, transparent 48%),
            linear-gradient(145deg, #020817, #061a36);
        }

        .splash-logo {
          width: 108px;
          height: 108px;
          display: grid;
          place-items: center;
          border: 2px solid #38baff;
          border-radius: 30px;
          font-size: 45px;
          font-weight: 950;
          margin-bottom: 23px;
          box-shadow: 0 0 35px #1689e5, inset 0 0 25px #1689e555;
          animation: logoPulse 2s infinite alternate;
        }

        .splash h1 {
          letter-spacing: 5px;
          font-weight: 950;
        }

        .splash p {
          color: #9edcff;
          letter-spacing: 2px;
          font-size: 11px;
        }

        @keyframes logoPulse {
          from { transform: scale(.97); box-shadow: 0 0 20px #1689e5; }
          to { transform: scale(1.04); box-shadow: 0 0 45px #1689e5; }
        }

        .dashboard {
          width: min(1180px, 100%);
          margin: 0 auto;
          padding: 34px 24px 60px;
        }

        .dash-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
          margin-bottom: 28px;
        }

        .dash-eyebrow {
          color: #168bff;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        .dash-heading h1 {
          margin: 8px 0;
          font-size: clamp(27px, 4vw, 39px);
          letter-spacing: -1.5px;
          font-weight: 950;
        }

        .dash-heading p {
          margin: 0;
          color: #8292a8;
          font-size: 14px;
        }

       
        .dash-hero {
  position: relative;
  display: grid;
  grid-template-columns: 1.2fr .8fr;
  align-items: center;
  gap: 28px;
  min-height: 340px;
  padding: 42px;
  border: 1px solid #238bdb55;
  border-radius: 30px;
  color: white;
  background:
    radial-gradient(circle at 80% 30%, #22c5ff45, transparent 35%),
    radial-gradient(circle at 10% 100%, #0878d955, transparent 40%),
    linear-gradient(125deg, #041126, #073d79 65%, #087fc5);
  box-shadow: 0 24px 65px #0755a533;
  overflow: hidden;
}

.dash-hero-copy {
  position: relative;
  z-index: 2;
}

.dash-hero-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 13px;
  border: 1px solid #8edcff45;
  border-radius: 30px;
  color: #a9e7ff;
  background: #ffffff12;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 1.5px;
}

.dash-hero h2 {
  max-width: 520px;
  margin: 20px 0 13px;
  font-size: clamp(32px, 4.5vw, 49px);
  line-height: 1.08;
  letter-spacing: -2px;
  font-weight: 950;
}

.dash-hero p {
  max-width: 440px;
  color: #d5eaff;
  line-height: 1.8;
  font-size: 14px;
}

.dash-hero .primary {
  width: auto;
  min-width: 185px;
  margin-top: 12px;
  padding: 16px 24px;
  border: 0;
  border-radius: 14px;
  background: linear-gradient(110deg, #ffffff, #c9efff);
  color: #0755a5;
  font-weight: 900;
  box-shadow: 0 10px 30px #00152d55;
}

.dash-hero-visual {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 245px;
}

.dash-visual-orbit {
  position: absolute;
  width: 230px;
  height: 230px;
  border: 1px solid #8edcff55;
  border-radius: 50%;
  box-shadow: 0 0 45px #20bfff22;
}

.dash-visual-orbit::before,
.dash-visual-orbit::after {
  content: "";
  position: absolute;
  border: 1px solid #8edcff35;
  border-radius: 50%;
}

.dash-visual-orbit::before {
  inset: 20px;
}

.dash-visual-orbit::after {
  inset: 42px;
}

.dash-visual-card {
  position: relative;
  z-index: 1;
  width: min(245px, 100%);
  padding: 23px;
  border: 1px solid #ffffff45;
  border-radius: 23px;
  background: linear-gradient(145deg, #ffffff2b, #ffffff0c);
  box-shadow: 0 20px 50px #00152d66;
  backdrop-filter: blur(15px);
  transform: rotate(-5deg);
}

.dash-visual-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #bceaff;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 1.5px;
}

.dash-visual-icon {
  display: grid;
  place-items: center;
  width: 43px;
  height: 43px;
  margin: 22px 0 13px;
  border-radius: 14px;
  color: white;
  background: linear-gradient(135deg, #18bfff, #0873db);
  font-size: 23px;
  box-shadow: 0 8px 25px #00aaff55;
}

.dash-visual-number {
  color: white;
  font-size: 32px;
  font-weight: 950;
  letter-spacing: -1px;
}

.dash-visual-caption {
  margin-top: 4px;
  color: #c9eaff;
  font-size: 12px;
}

.dash-visual-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 22px;
  padding-top: 14px;
  border-top: 1px solid #ffffff35;
  color: #bceaff;
  font-size: 11px;
  font-weight: 800;
}

        .dash-highlight strong {
          display: block;
          margin-bottom: 5px;
          font-size: 14px;
        }

        .dash-highlight span {
          color: #d1e8ff;
          font-size: 12px;
        }

        .dash-section { margin-top: 35px; }

        .dash-section-head {
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 12px;
          margin-bottom: 17px;
        }

        .dash-section-head h2 {
          margin: 0 0 6px;
          font-size: 22px;
          font-weight: 950;
          letter-spacing: -.7px;
        }

        .dash-section-head p {
          margin: 0;
          color: #8292a8;
          font-size: 13px;
        }

        .dash-networks {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
        }

               .dash-network {
          position: relative;
          min-height: 165px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          text-align: left;
          border: 1px solid #e3ebf6;
          border-radius: 22px;
          background: linear-gradient(145deg, #ffffff, #f4f8ff);
          color: #14243d;
          cursor: pointer;
          overflow: hidden;
          transition: all .28s ease;
          box-shadow: 0 8px 24px rgba(20, 50, 90, .07);
        }

        .dash-network::after {
          content: '';
          position: absolute;
          width: 110px;
          height: 110px;
          right: -45px;
          top: -45px;
          border-radius: 50%;
          background: rgba(22, 139, 255, .06);
        }

        .dash-network:hover {
          transform: translateY(-6px);
          border-color: #168bff;
          box-shadow: 0 16px 34px rgba(22, 139, 255, .15);
        }

        .dash-network-logo-wrap {
          width: 112px;
          height: 55px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 15px;
          padding: 7px 12px;
          border-radius: 13px;
          background: #ffffff;
          box-shadow: 0 4px 12px rgba(20, 50, 90, .07);
          z-index: 1;
        }

        .dash-network-logo-wrap.mtn-logo-bg {
          background: #ffcc00;
        }

        .dash-network-logo {
          display: block;
          max-width: 100%;
          max-height: 42px;
          width: auto;
          height: auto;
          object-fit: contain;
        }

        .dash-network strong,
        .dash-network span {
          display: block;
          z-index: 1;
        }

        .dash-network strong {
          font-size: 15px;
          font-weight: 800;
          letter-spacing: -.3px;
        }

        .dash-network span {
          margin-top: 6px;
          color: #8292a8;
          font-size: 12px;
        }

        .dash-shortcuts {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }

        .dash-shortcut {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 19px;
          text-align: left;
          border: 1px solid #e1eaf5;
          border-radius: 18px;
          background: white;
          color: #14243d;
          cursor: pointer;
        }

        .dash-shortcut-icon {
          flex-shrink: 0;
          margin: 0;
        }

        .dash-shortcut strong, .dash-shortcut span {
          display: block;
        }

        .dash-shortcut span {
          margin-top: 6px;
          color: #8292a8;
          font-size: 12px;
          line-height: 1.5;
        }

        .bottom-nav {
          position: fixed;
          z-index: 100;
          left: 50%;
          bottom: 14px;
          transform: translateX(-50%);
          width: min(570px, calc(100% - 28px));
          min-height: 70px;
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 5px;
          padding: 8px 7px;
          border: 1px solid #dce7f5;
          border-radius: 22px;
          background: rgba(255, 255, 255, .96);
          box-shadow: 0 12px 40px rgba(4, 25, 55, .19);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }

        .bottom-nav button {
          min-width: 0;
          min-height: 55px;
          padding: 5px 2px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border: 0;
          border-radius: 14px;
          color: #71839b;
          background: transparent;
          font-family: inherit;
          cursor: pointer;
          transition: .2s;
        }

        .bottom-nav button.active {
          color: #087cff;
          background: #eaf4ff;
        }

        .bottom-nav button:active { transform: scale(.94); }

        .bottom-nav .nav-icon {
          font-size: 21px;
          line-height: 1;
          font-weight: 900;
        }

        .bottom-nav .nav-label {
          font-size: 10px;
          line-height: 1.2;
          font-weight: 800;
          white-space: nowrap;
        }

        .dark-mode .bottom-nav {
          background: rgba(10, 29, 51, .97);
          border-color: #294766;
          box-shadow: 0 12px 40px #0007;
        }

        .dark-mode .bottom-nav button { color: #9eb1c8; }

        .dark-mode .bottom-nav button.active {
          color: #58baff;
          background: #17395c;
        }

        .dark-mode .panel {
          color: #edf5ff;
          background: #10233b;
          border-color: #294766;
        }

        .dark-mode .panel input,
        .dark-mode .panel select {
          color: #edf5ff;
          background: #0a1b30;
          border-color: #294766;
        }

        .dark-mode .dash-network,
        .dark-mode .dash-shortcut {
          color: #edf5ff;
          background: #10233b;
          border-color: #294766;
        }

        .dark-mode .price,
        .dark-mode .status {
          color: #d7eaff;
          background: #102d4b;
          border-color: #294766;
        }

        @media (max-width: 750px) {
          .dashboard { padding: 25px 15px 45px; }

          .dash-heading {
            align-items: flex-start;
            flex-direction: column;
          }

         .dash-hero {
  grid-template-columns: 1fr;
  padding: 29px 21px;
  gap: 10px;
  border-radius: 23px;
}

.dash-hero-visual {
  min-height: 245px;
  margin-top: 5px;
}

.dash-visual-orbit {
  width: 210px;
  height: 210px;
}

.dash-visual-card {
  width: 225px;
}

          .dash-networks {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 11px;
          }

          .dash-network {
            min-height: 130px;
            padding: 15px;
          }

          .dash-shortcuts { grid-template-columns: 1fr; }
        }

        @media (max-width: 700px) {
          .topbar { padding: 15px 18px; }
          .brand { font-size: 21px; }

          .content {
            margin: 25px auto;
            padding: 0 14px;
          }

          .panel {
            padding: 21px 17px;
            border-radius: 19px;
          }

          .panel h2 { font-size: 22px; }

          .network-grid, .bundle-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .network-button, .bundle-button {
            min-height: 65px;
            padding: 12px 7px;
          }

          .digital-tabs { flex-direction: column; }

          .bottom-nav {
            bottom: max(10px, env(safe-area-inset-bottom));
            width: calc(100% - 20px);
            min-height: 68px;
            border-radius: 19px;
          }

          .bottom-nav button { min-height: 51px; }
          .bottom-nav .nav-icon { font-size: 20px; }
          .bottom-nav .nav-label { font-size: 9px; }

          main { padding-bottom: 100px; }
        }



/* AIRDATA GH — FULL CHRISTMAS EXPERIENCE */
.topbar {
  border-top: 4px solid #e6bd58;
  background: linear-gradient(110deg, #06172e, #0b3151 58%, #123d36);
}

.topbar .brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  color: #ffffff;
  font-size: 19px;
  font-weight: 800;
  white-space: nowrap;
  line-height: 1;
}

.topbar .brand-logo {
  display: block;
  width: 42px;
  height: 42px;
  object-fit: contain;
  flex-shrink: 0;
}

.christmas-greeting {
  position: relative;
  z-index: 9;
  padding: 13px 8px;
  color: #fff8df;
  background: linear-gradient(90deg, #8d1725, #17613e, #8d1725);
  text-align: center;
  font-size: 13px;
  font-weight: 900;
}


.christmas-snow {
  position: fixed;
  inset: 0;
  z-index: 100;
  pointer-events: none;
  overflow: hidden;
  opacity: .85;
  background-image:
    radial-gradient(4px 4px at 5% 10%, white 98%, transparent),
    radial-gradient(3px 3px at 15% 35%, white 98%, transparent),
    radial-gradient(5px 5px at 25% 70%, white 98%, transparent),
    radial-gradient(3px 3px at 35% 20%, white 98%, transparent),
    radial-gradient(4px 4px at 45% 55%, white 98%, transparent),
    radial-gradient(3px 3px at 55% 85%, white 98%, transparent),
    radial-gradient(5px 5px at 65% 15%, white 98%, transparent),
    radial-gradient(3px 3px at 75% 45%, white 98%, transparent),
    radial-gradient(4px 4px at 85% 75%, white 98%, transparent),
    radial-gradient(3px 3px at 95% 25%, white 98%, transparent);
  background-size: 100% 240px;
  animation: christmasSnowFall 5s linear infinite;
}

.christmas-snow::before,
.christmas-snow::after {
  content: "❄";
  position: absolute;
  top: -15%;
  left: 2%;
  width: 1px;
  height: 1px;
  color: #fff;
  font-size: 22px;
  text-shadow:
    8vw 12vh #fff,
    16vw 35vh #fff,
    24vw 65vh #fff,
    32vw 20vh #fff,
    40vw 80vh #fff,
    48vw 42vh #fff,
    56vw 15vh #fff,
    64vw 60vh #fff,
    72vw 30vh #fff,
    80vw 75vh #fff,
    88vw 10vh #fff,
    96vw 50vh #fff,
    12vw 90vh #fff,
    28vw 48vh #fff,
    44vw 8vh #fff,
    60vw 92vh #fff,
    76vw 55vh #fff,
    92vw 85vh #fff;
  animation: christmasFlakesFall 8s linear infinite;
}

.christmas-snow::after {
  left: 4%;
  font-size: 15px;
  opacity: .8;
  text-shadow:
    5vw 25vh #fff,
    18vw 5vh #fff,
    30vw 55vh #fff,
    42vw 15vh #fff,
    54vw 75vh #fff,
    66vw 35vh #fff,
    78vw 90vh #fff,
    90vw 45vh #fff,
    14vw 65vh #fff,
    36vw 85vh #fff,
    58vw 20vh #fff,
    82vw 12vh #fff;
  animation-duration: 12s;
  animation-delay: -4s;
}

@keyframes christmasSnowFall {
  from { background-position: 0 -240px; }
  to { background-position: 0 240px; }
}

@keyframes christmasFlakesFall {
  from { transform: translate3d(0, -10vh, 0); }
  to { transform: translate3d(3vw, 110vh, 0); }
}


@keyframes christmasSnowFall {
  from { background-position: 0 -180px; }
  to { background-position: 0 180px; }
}

.christmas-corner {
  position: fixed;
  z-index: 99;
  pointer-events: none;
  font-size: 30px;
  filter: drop-shadow(0 3px 5px #0004);
}

.christmas-corner.left {
  left: 8px;
  bottom: 95px;
}

.christmas-corner.right {
  right: 8px;
  bottom: 95px;
}

.christmas-lights {
  position: fixed;
  z-index: 98;
  top: 0;
  left: 0;
  right: 0;
  height: 9px;
  pointer-events: none;
  background: repeating-linear-gradient(
    90deg,
    #e53b43 0 9px,
    #e9c34c 9px 18px,
    #32a56b 18px 27px,
    transparent 27px 36px
  );
  box-shadow: 0 2px 12px #e5bd4b88;
}

.christmas-hero {
  position: relative;
  overflow: hidden;
  padding: 25px 15px;
  margin: 0 0 18px;
  border: 1px solid #d8b75b88;
  border-radius: 20px;
  background: linear-gradient(135deg, #781c2b, #0c563c);
  color: white;
  text-align: center;
  box-shadow: 0 12px 30px #102c2440;
}

.christmas-hero .christmas-art {
  font-size: 36px;
  line-height: 1.5;
}

.christmas-hero h2 {
  margin: 8px 0;
  color: #ffe7a0;
  font-size: 22px;
  font-weight: 950;
}

.christmas-hero p {
  margin: 0;
  color: #fff5dc;
  font-size: 13px;
}



/* AIRDATA GH - CLEAN CHRISTMAS ORBIT INTRO */


.splash {
  position: fixed;
  inset: 0;
  z-index: 1000;
  min-height: 100vh;
  min-height: 100dvh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px;
  overflow: hidden;
  text-align: center;
  color-scheme: dark;
  background:
    radial-gradient(circle at 50% 42%, #102b50 0%, transparent 48%),
    linear-gradient(160deg, #030914, #071426 65%, #020711);
}


/* Central logo and orbit stage */

/* Circular AirData logo platform */
.splash-logo.christmas-logo {
  position: relative;
  isolation: isolate;
  width: 260px;
  height: 255px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 5px;
  padding: 0;
  overflow: visible;
  border: none;
  border-radius: 50%;
  background: transparent;
  box-shadow: none;
}

/* AirData logo fitted into the circular platform */
.christmas-logo-image {
  position: relative;
  z-index: 2;
  display: block;
  width: 220px;
  height: 220px;
  object-fit: cover;
  object-position: center top;
  border-radius: 50%;
  clip-path: circle(49% at 50% 50%);
  filter: drop-shadow(0 5px 13px #087dff55);
  animation: airdataLogoEntrance 1.2s ease-out both;
}


/* Soft orbit glow */

/* Circular platform with a soft blue glow */
.splash-logo.christmas-logo::before {
  content: "";
  position: absolute;
  z-index: 0;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  border: 2px solid #168dff;
  background: radial-gradient(circle, #102b50 0%, #071426 75%);
  box-shadow:
    0 0 18px #087dff66,
    inset 0 0 18px #087dff33;
}


/* Revolving blue and gold orbit */
.splash-logo.christmas-logo::after {
  content: "";
  position: absolute;
  z-index: 3;
  width: 315px;
  max-width: 94vw;
  height: 155px;
  border: 4px solid transparent;
  border-top-color: #00aaff;
  border-bottom-color: #e7a900;
  border-radius: 50%;
  transform: rotate(-23deg) rotateX(62deg);
  box-shadow: 0 0 10px #00aaff55;
  animation: airdataOrbit 4s linear infinite;
  pointer-events: none;
}

/* Fitted Santa hat */

/* Christmas hat - 2.5 times original size */


/* Santa hat fitted to the top-right edge of the logo circle */

.christmas-hat {
  position: absolute;
  z-index: 5;
  top: 18px;
  left: calc(50% + 25px);
  width: 90px;
  height: 76px;
  font-size: 0;
  transform: rotate(17deg);
  transform-origin: center;
}

.christmas-hat::before {
  content: "";
  position: absolute;
  left: 14px;
  top: 3px;
  width: 68px;
  height: 62px;
  background: linear-gradient(145deg, #ff6262, #c90020);
  clip-path: polygon(0 100%, 22% 48%, 60% 8%, 100% 0, 82% 100%);
  filter: drop-shadow(0 3px 3px #0004);
}

.christmas-hat::after {
  content: "";
  position: absolute;
  left: 8px;
  top: 50px;
  width: 78px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 56px -47px 0 -5px #fff;
}



  from {
    transform: rotate(-23deg) rotateX(62deg);
  }
  to {
    transform: rotate(337deg) rotateX(62deg);
  }
}

@keyframes airdataLogoEntrance {
  from {
    opacity: 0;
    transform: scale(.82);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* Brand name */

/* Dark-mode brand name */
.splash h1 {
  margin: 0;
  color: #ffffff;
  font-size: 32px;
  font-weight: 900;
  letter-spacing: 3px;
  text-align: center;
}

/* Dark-mode Christmas greeting */
.splash .christmas-intro-message {
  margin: 8px 0;
  padding: 11px 17px;
  border: 2px solid #d8a52d;
  border-radius: 35px;
  color: #ffffff;
  background: #101e32;
  font-size: 13px;
  font-weight: 850;
  text-align: center;
  box-shadow: 0 0 18px #d8a52d22;
}


/* Tagline */

/* Dark-mode tagline */
.splash .christmas-tagline {
  margin: 5px 0 0;
  color: #b9d8ff;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 2px;
  text-align: center;
}


@media (max-width: 520px) {
  .splash-logo.christmas-logo {
    width: 94vw;
    height: 235px;
  }


  .christmas-logo-image {
    width: 220px;
    height: 220px;
  }


  .splash-logo.christmas-logo::after {
    width: 290px;
    height: 140px;
  }

  
  
.christmas-hat {
  left: calc(50% + 25px);
  right: auto;
  top: 18px;
}


  .splash h1 {
    font-size: 29px;
  }

  .splash .christmas-intro-message {
    font-size: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .splash-logo.christmas-logo::after,
  .christmas-logo-image {
    animation: none !important;
  }
}



@keyframes christmasGlow {
  from { opacity: .65; transform: scale(.96); }
  to { opacity: 1; transform: scale(1.04); }
}

@media (max-width: 520px) {
  .christmas-greeting { font-size: 11px; }
  .christmas-hero { padding: 21px 12px; }
  .christmas-hero h2 { font-size: 19px; }
}

@media (prefers-reduced-motion: reduce) {
  .christmas-snow,
  .splash::before {
    animation: none !important;
  }
}


        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
        
.mtn-out-of-stock {
  grid-column: 1 / -1;
  width: 100%;
  padding: 28px 18px;
  margin: 12px 0;
  text-align: center;
  background: linear-gradient(145deg, #fff8e9, #fff);
  border: 1px solid #f1d49b;
  border-radius: 20px;
  box-shadow: 0 8px 22px rgba(120, 80, 15, .08);
}

.mtn-stock-icon {
  font-size: 38px;
  margin-bottom: 8px;
}

.mtn-out-of-stock h3 {
  color: #b45309;
  font-size: 19px;
  font-weight: 900;
  margin: 5px 0 10px;
}

.mtn-out-of-stock p {
  color: #59677b;
  font-size: 13px;
  line-height: 1.6;
}

.mtn-out-of-stock span {
  display: inline-block;
  margin-top: 10px;
  padding: 8px 13px;
  border-radius: 20px;
  background: #fff0c9;
  color: #995900;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: .6px;
}

      `}</style>

      
<>
  <div className="christmas-snow" aria-hidden="true" />
  <div className="christmas-lights" aria-hidden="true" />

  {!showSplash && (
    <>
      <div className="christmas-corner left" aria-hidden="true">
        🎄
      </div>
      <div className="christmas-corner right" aria-hidden="true">
        🎁
      </div>
    </>
  )}


  {showSplash && (
    <div className="splash">

      <div className="splash-logo christmas-logo">
        <img
          src="/compressed-0-b4-c95-b8-c62-b-495-d-b767-8318-b2-bcd-35-b.jpg"
          alt="Official AirData GH AD Emblem"
          className="christmas-logo-image"
        />

        <span
          className="christmas-hat"
          aria-hidden="true"
        ></span>
      </div>

      <h1>AIRDATA GH</h1>

      <p className="christmas-intro-message">
        MERRY CHRISTMAS FROM AIRDATA GH
      </p>

      <p className="christmas-tagline">
        YOUR CONNECTION. OUR PRIORITY.
      </p>

    </div>
  )}

</>
      {!showSplash && (
      
        <>
          <header className="topbar">
            <button
              className="menu-button"
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setIsMenuOpen(true)}
            >
              ☰
            </button>

          <div className="brand">
  <img
    src="/compressed-0-b4-c95-b8-c62-b-495-d-b767-8318-b2-bcd-35-b.jpg"
    alt="AirData GH Logo"
    className="brand-logo"
  />
  <span>
    AIRDATA <span style={{ color: '#e6bd58' }}>GH</span>
  </span>
</div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                className="theme-button"
                type="button"
                aria-label="Notifications"
                onClick={toggleNotifications}
                style={{ position: 'relative' }}
              >
                🔔
                {customerOrders.length > 0 && !notificationsSeen && (
                  <span style={{
                    position: 'absolute',
                    top: -5,
                    right: -5,
                    background: '#ff4757',
                    color: 'white',
                    borderRadius: 20,
                    padding: '2px 6px',
                    fontSize: 10
                  }}>
                    {Math.min(customerOrders.length, 99)}
                  </span>
                )}
              </button>

              <button
                className="theme-button"
                type="button"
                aria-label="Toggle theme"
                onClick={() => setDarkMode(value => !value)}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
            </div>
          </header>
          


          {showNotifications && (
            <div style={{
              position: 'absolute',
              zIndex: 1500,
              top: 66,
              right: '5%',
              width: 'min(360px, 90vw)',
              maxHeight: 420,
              overflowY: 'auto',
              padding: 16,
              borderRadius: 16,
              background: darkMode ? '#10243b' : '#fff',
              color: darkMode ? '#edf5ff' : '#10213b',
              boxShadow: '0 16px 45px #0004'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between'
              }}>
                <strong>Notifications</strong>
                <button
                  onClick={() => setShowNotifications(false)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    color: 'inherit'
                  }}
                >
                  ×
                </button>
              </div>

              {!customerUser ? (
                <p>Sign in to view notifications.</p>
              ) : ordersLoading ? (
                <p>Loading notifications...</p>
              ) : ordersError ? (
                <p>{ordersError}</p>
              ) : notificationItems.length === 0 ? (
                <p>You have no order notifications yet.</p>
              ) : (
                notificationItems.map(item => (
                  <div
                    key={item.id}
                    style={{
                      padding: '12px 0',
                      borderBottom: '1px solid #8aa6c333'
                    }}
                  >
                    <strong>{item.title}</strong>
                    <p>Status: {item.status}</p>
                    <small>Reference: {item.reference}</small>
                  </div>
                ))
              )}
            </div>
          )}


          {isMenuOpen && (
  <>
    <div
      className="air-sidebar-overlay"
      onClick={() => setIsMenuOpen(false)}
    />

    <aside className="air-sidebar">
      <div className="air-sidebar-head">
        <strong>AIRDATA <span>GH</span></strong>
        <button onClick={() => setIsMenuOpen(false)}>×</button>
      </div>

      <div className="air-sidebar-profile">
        <div className="air-sidebar-avatar">
          {String(customerUser?.name || 'A').charAt(0).toUpperCase()}
        </div>
        <strong>{customerUser?.name || 'Welcome to AirData GH'}</strong>
        <small>{customerUser?.email || 'Guest account'}</small>
      </div>

      <p className="air-sidebar-label">HOME</p>
      <button onClick={() => { navigate('dashboard'); setIsMenuOpen(false); }}>
        ▦ &nbsp; Dashboard
      </button>

    <p className="air-sidebar-label">BUY SERVICES</p>

<button onClick={() => { navigate('buy-data'); setIsMenuOpen(false); }}>
  ◉ &nbsp; Buy Data Bundles
</button>

<button onClick={() => { navigate('buy-airtime'); setIsMenuOpen(false); }}>
  ☎ &nbsp; Buy Airtime
</button>

      <button onClick={() => {
        setDigitalService('afa');
        navigate('digital-services');
        setIsMenuOpen(false);
      }}>
        📡 &nbsp; MTN AFA Registration
      </button>

      <button onClick={() => {
        setDigitalService('checkers');
        navigate('digital-services');
        setIsMenuOpen(false);
      }}>
        🎓 &nbsp; Results Checkers
      </button>

      <p className="air-sidebar-label">ORDERS & ACCOUNT</p>
      <button onClick={() => { navigate('orders'); setIsMenuOpen(false); }}>
        ▣ &nbsp; My Orders
      </button>

      <button onClick={() => { navigate('settings'); setIsMenuOpen(false); }}>
        ⚙ &nbsp; Settings
      </button>

      <button onClick={() => { navigate('support'); setIsMenuOpen(false); }}>
        ☎ &nbsp; Customer Support
      </button>
    </aside>
  </>
)}
        
{page === 'dashboard' && (
  <div className="dashboard">
    <style>{`
      .dashboard {
        width: min(1100px, 100%);
        margin: 0 auto;
        padding: 18px 15px 45px;
        font-size: 15px;
      }

      .dashboard * { box-sizing: border-box; }

      .home-welcome {
        padding: 22px 20px;
        margin-bottom: 22px;
        border: 1px solid #e5ebf5;
        border-radius: 23px;
        background: #fff;
        color: #111c32;
        box-shadow: 0 5px 22px #142b4b0d;
      }

      .home-date {
        margin-bottom: 12px;
        color: #8793a6;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 1px;
      }

      .home-greeting-row {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .home-avatar {
        width: 68px;
        height: 68px;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        border: 1px solid #dce8ff;
        border-radius: 19px;
        background: #edf4ff;
        color: #1855d9;
        font-size: 27px;
        font-weight: 900;
      }

      .home-greeting h1 {
        margin: 0;
        font-size: 23px;
        line-height: 1.25;
        font-weight: 900;
        letter-spacing: -.8px;
      }

      .home-greeting p {
        margin: 8px 0 0;
        color: #778397;
        font-size: 14px;
      }

      .home-user-tag {
        display: inline-block;
        padding: 5px 11px;
        margin-right: 8px;
        border-radius: 20px;
        background: #edf4ff;
        color: #1855d9;
        font-size: 11px;
        font-weight: 900;
      }

      .home-buy-button {
        margin-top: 22px;
        padding: 14px 22px;
        border: 0;
        border-radius: 15px;
        background: linear-gradient(120deg, #1761f5, #1744c6);
        color: #fff;
        font-size: 16px;
        font-weight: 850;
        box-shadow: 0 7px 17px #1556dc35;
      }

      .home-stats {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 13px;
        margin: 22px 0;
      }

      .home-stat {
        position: relative;
        min-height: 190px;
        overflow: hidden;
        padding: 20px 17px;
        border-radius: 24px;
        background: linear-gradient(135deg, #1760f5, #1942b5);
        color: #fff;
        box-shadow: 0 10px 25px #174bd52b;
      }

      .home-stat::after {
        content: "";
        position: absolute;
        width: 130px;
        height: 130px;
        right: -55px;
        bottom: -65px;
        border: 1px solid #ffffff22;
        border-radius: 50%;
        box-shadow: 0 0 0 22px #ffffff08;
      }

      .home-stat-icon {
        width: 48px;
        height: 48px;
        display: grid;
        place-items: center;
        margin-bottom: 17px;
        border-radius: 14px;
        background: #ffffff24;
        font-size: 23px;
      }

      .home-stat-label {
        display: block;
        margin-bottom: 10px;
        color: #e2edff;
        font-size: 14px;
        font-weight: 750;
      }

      .home-stat strong {
        display: block;
        font-size: 27px;
        line-height: 1.2;
        font-weight: 950;
        letter-spacing: -.7px;
      }

      .home-stat small {
        display: block;
        margin-top: 8px;
        color: #c4d8ff;
        font-size: 12px;
      }

      .home-links {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin: 20px 0 28px;
      }

      .home-link {
        min-height: 64px;
        padding: 12px;
        border: 1px solid #dce8f7;
        border-radius: 17px;
        background: #fff;
        color: #1760c5;
        font-size: 14px;
        font-weight: 850;
        cursor: pointer;
      }

      .home-link.primary-link {
        border-color: transparent;
        background: linear-gradient(120deg, #12a9ed, #1760f5);
        color: #fff;
        box-shadow: 0 7px 18px #1689e52b;
      }

      .home-section {
        padding: 21px 17px;
        margin: 20px 0;
        border: 1px solid #e7edf5;
        border-radius: 23px;
        background: #fff;
        color: #14243d;
        box-shadow: 0 5px 22px #142b4b0a;
      }

      .home-section h2 {
        margin: 0 0 5px;
        font-size: 20px;
        font-weight: 900;
      }

      .home-section > p {
        margin: 0 0 17px;
        color: #8a95a6;
        font-size: 13px;
      }

      .home-actions {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 11px;
      }

      .home-action {
        min-height: 75px;
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 12px;
        border: 1px solid #e6ebf3;
        border-radius: 16px;
        background: #fff;
        color: #14243d;
        text-align: left;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
      }

      .home-action-icon {
        width: 42px;
        height: 42px;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        border-radius: 50%;
        background: #edf4ff;
        color: #1855d9;
        font-size: 19px;
      }

      .home-network-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 11px;
      }

      .home-network {
        min-height: 105px;
        padding: 15px;
        border: 1px solid #e4ebf5;
        border-radius: 17px;
        background: #f9fbff;
        color: #172945;
        text-align: left;
        font-size: 14px;
        font-weight: 850;
        cursor: pointer;
      }

      .home-network span {
        display: block;
        margin-top: 7px;
        color: #8290a4;
        font-size: 12px;
        font-weight: 500;
      }

      .dark-mode .home-welcome,
      .dark-mode .home-section,
      .dark-mode .home-link:not(.primary-link),
      .dark-mode .home-action,
      .dark-mode .home-network {
        background: #10233b;
        border-color: #294766;
        color: #edf5ff;
      }

      .dark-mode .home-greeting h1,
      .dark-mode .home-section h2 {
        color: #edf5ff;
      }

      @media (min-width: 800px) {
        .dashboard { padding: 30px 24px 60px; }
        .home-stats { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        .home-stat { min-height: 190px; }
        .home-network-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      }

      @media (max-width: 380px) {
        .home-greeting h1 { font-size: 20px; }
        .home-stat { padding: 16px 13px; min-height: 175px; }
        .home-stat strong { font-size: 23px; }
        .home-stat-label { font-size: 12px; }
      }
      
      /* Compact typography — Databoss-style sizing */
      .dashboard {
        font-size: 13px;
      }

      .home-greeting h1 {
        font-size: 19px !important;
        letter-spacing: -0.4px;
      }

      .home-greeting p {
        font-size: 12px !important;
      }

      .home-buy-button {
        font-size: 14px !important;
        padding: 12px 19px;
      }

      .home-stat-label {
        font-size: 12px !important;
      }

      .home-stat strong {
        font-size: 22px !important;
        letter-spacing: -0.4px;
      }

      .home-stat small {
        font-size: 11px !important;
      }

      .home-stat-icon {
        font-size: 20px;
      }

      .home-link {
        font-size: 12px !important;
      }

      .home-section h2 {
        font-size: 17px !important;
      }

      .home-section > p {
        font-size: 12px !important;
      }

      .home-action {
        font-size: 12px !important;
      }

      .home-action-icon {
        font-size: 17px;
      }

      .home-network {
        font-size: 12px !important;
      }

      .home-network span {
        font-size: 11px !important;
      }

      .home-date {
        font-size: 10px;
      }

      .home-user-tag {
        font-size: 10px;
      }

/* AIRDATA GH CHRISTMAS DASHBOARD */

.topbar {
  background: #fff !important;
  border-top: 0 !important;
  border-bottom: 1px solid #e6edf5;
  box-shadow: 0 4px 18px rgba(14,42,78,.07);
}

.topbar .brand {
  color: #102b50 !important;
}

.topbar .brand > span > span {
  color: #087cff !important;
}

.dashboard {
  max-width: 1120px;
}

.christmas-home-hero {
  position: relative;
  min-height: 260px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  overflow: hidden;
  padding: 28px;
  margin-bottom: 18px;
  border-radius: 24px;
  color: white;
  background:
    radial-gradient(circle at 85% 15%, #ffd65b55, transparent 30%),
    linear-gradient(115deg, #063c25, #08713b 60%, #124b2d);
  box-shadow: 0 18px 38px #054a2738;
}

.christmas-hero-copy {
  position: relative;
  z-index: 2;
}

.christmas-kicker {
  color: #ffe6a1;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 2px;
}

.christmas-script {
  margin: 10px 0;
  color: #ffd65b;
  font-family: Georgia, serif;
  font-style: italic;
  font-size: clamp(35px, 6vw, 58px);
}

.christmas-welcome-title {
  font-size: 19px;
  font-weight: 800;
}

.christmas-home-hero h1 {
  margin: 9px 0;
  color: white;
  font-size: clamp(21px, 4vw, 30px);
  font-weight: 900;
}

.christmas-home-hero p {
  color: #effff4;
  font-size: 13px;
}

.christmas-home-hero .home-user-tag {
  background: #fff1bd;
  color: #87510b;
}

.christmas-date {
  margin-top: 15px;
  color: #d4f3df;
  font-size: 11px;
}

.christmas-tree-art {
  position: relative;
  flex: 0 0 190px;
  height: 210px;
}

.tree-star {
  position: absolute;
  top: 0;
  left: 78px;
  color: #ffe27b;
  font-size: 35px;
}

.tree-shape {
  position: absolute;
  left: 28px;
  width: 0;
  height: 0;
  border-left: 68px solid transparent;
  border-right: 68px solid transparent;
}

.tree-one {
  top: 35px;
  border-bottom: 75px solid #0b8c48;
}

.tree-two {
  top: 75px;
  border-left-width: 82px;
  border-right-width: 82px;
  border-bottom: 85px solid #08753c;
}

.tree-three {
  top: 120px;
  left: 13px;
  border-left-width: 97px;
  border-right-width: 97px;
  border-bottom: 82px solid #075e32;
}

.tree-trunk {
  position: absolute;
  top: 185px;
  left: 105px;
  width: 24px;
  height: 23px;
  background: #80502c;
}

.tree-baubles {
  position: absolute;
  top: 60px;
  left: 50px;
  color: #ffcf4d;
  font-size: 17px;
  line-height: 2.4;
  text-align: center;
}

.tree-gifts {
  position: absolute;
  bottom: 0;
  left: 39px;
  font-size: 30px;
}

.christmas-quick-actions {
  display: grid;
  grid-template-columns: repeat(4, minmax(0,1fr));
  gap: 12px;
  margin: 18px 0;
}

.christmas-action {
  min-height: 100px;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 8px;
  padding: 14px;
  border: 0;
  border-radius: 18px;
  color: white;
  cursor: pointer;
  box-shadow: 0 9px 20px #143c6e25;
}

.christmas-action:active {
  transform: scale(.97);
}

.action-data {
  background: linear-gradient(145deg,#168bff,#064cc5);
}

.action-airtime {
  background: linear-gradient(145deg,#22c65a,#078337);
}

.action-orders {
  background: linear-gradient(145deg,#ffb51b,#ed7b00);
}

.action-support {
  background: linear-gradient(145deg,#bd45f3,#7020bd);
}

.action-symbol {
  font-size: 24px;
}

.christmas-action strong {
  font-size: 14px;
  font-weight: 900;
}

.action-arrow {
  position: absolute;
  right: 12px;
  bottom: 10px;
  font-size: 22px;
}

.christmas-network-strip {
  display: grid;
  grid-template-columns: repeat(3,1fr);
  margin: 20px 0;
  padding: 12px 8px;
  border: 1px solid #e1eaf6;
  border-radius: 18px;
  background: white;
  box-shadow: 0 7px 20px #18417810;
}

.christmas-network-strip button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 10px 5px;
  border: 0;
  border-right: 1px solid #e3ebf5;
  background: transparent;
  color: #132e55;
  font-weight: 900;
  cursor: pointer;
}

.christmas-network-strip button:last-child {
  border-right: 0;
}

.network-mtn-mark {
  padding: 7px;
  border-radius: 50%;
  background: #ffdf00;
  color: #111;
}

.network-telecel-mark {
  padding: 5px 10px;
  border-radius: 50%;
  background: #e31d2b;
  color: white;
}

.network-at-mark {
  color: #ed1c24;
  font-size: 22px;
}

.christmas-popular {
  margin: 25px 0;
}

.christmas-popular-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.christmas-popular-heading h2 {
  color: #102e61;
  font-size: 21px;
}

.christmas-popular-heading button {
  border: 0;
  background: transparent;
  color: #087cff;
  font-weight: 900;
  cursor: pointer;
}

.christmas-bundle-grid {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  gap: 12px;
}

.christmas-bundle-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  padding: 17px 12px;
  border: 1px solid #e0e9f6;
  border-radius: 19px;
  background: linear-gradient(150deg,#fff,#f2f7ff);
  box-shadow: 0 8px 20px #18417812;
}

.christmas-bundle-card strong {
  color: #102f63;
  font-size: 32px;
  font-weight: 950;
}

.christmas-bundle-card span {
  color: #657995;
  font-size: 11px;
  text-align: center;
}

.christmas-bundle-card b {
  width: 100%;
  padding: 9px;
  border-radius: 12px;
  background: #ffcf16;
  color: #132b4e;
  text-align: center;
}

.christmas-bundle-card button {
  width: 100%;
  padding: 10px;
  border: 0;
  border-radius: 13px;
  background: #073d91;
  color: white;
  font-weight: 900;
  cursor: pointer;
}

@media(max-width:620px) {
  .christmas-home-hero {
    min-height: 220px;
    padding: 22px 15px;
  }

  .christmas-tree-art {
    flex-basis: 110px;
    transform: scale(.7);
    transform-origin: center right;
    margin-left: -15px;
  }

  .christmas-quick-actions {
    grid-template-columns: repeat(2,minmax(0,1fr));
  }

  .christmas-network-strip button {
    flex-direction: column;
    gap: 5px;
    font-size: 11px;
  }

  .christmas-bundle-grid {
    gap: 8px;
  }

  .christmas-bundle-card {
    padding: 13px 7px;
  }

  .christmas-bundle-card strong {
    font-size: 25px;
  }
}

    `}</style>

    {(() => {
      const today = new Date().toDateString();

      const todayOrders = customerOrders.filter(order =>
        order.created_at &&
        new Date(order.created_at).toDateString() === today
      );

      const validTodayOrders = todayOrders.filter(order =>
        String(order.payment_status || '').toLowerCase() === 'paid' &&
        !['failed', 'refunded'].includes(
          String(order.supplier_status || order.status || '').toLowerCase()
        )
      );

      const spentToday = validTodayOrders.reduce(
        (sum, order) => sum + Number(order.retail_price_pesewas || 0),
        0
      );

      const money = amount =>
        `GH₵${(Number(amount || 0) / 100).toLocaleString('en-GH', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })}`;

      
const firstName =
  String(customerUser?.name || customerUser?.email || 'Guest')
    .split(/[\s@]/)[0];

return (
  <>
    <section className="home-welcome christmas-home-hero">
      <div className="christmas-hero-copy">
        <div className="christmas-kicker">AIRDATA GH • SEASON'S GREETINGS</div>
        <div className="christmas-script">Merry Christmas!</div>
        <div className="christmas-welcome-title">Welcome to AirData GH</div>

        <h1>
          {new Date().getHours() < 12
            ? 'Good morning'
            : new Date().getHours() < 17
              ? 'Good afternoon'
              : 'Good evening'}, {firstName} 👋
        </h1>

        <p>
          <span className="home-user-tag">
            {customerUser ? 'CUSTOMER' : 'GUEST'}
          </span>
          Your data, your way — easy bundles, anytime.
        </p>

        <div className="christmas-date">
          {new Date().toLocaleDateString('en-GH', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric'
          })}
        </div>
      </div>

      <div className="christmas-tree-art" aria-hidden="true">
        <span className="tree-star">★</span>
        <span className="tree-shape tree-one"></span>
        <span className="tree-shape tree-two"></span>
        <span className="tree-shape tree-three"></span>
        <span className="tree-trunk"></span>
        <span className="tree-baubles">● ✦ ●<br />✦ ● ✦<br />● ✦ ●</span>
        <span className="tree-gifts">🎁 🎁</span>
      </div>
    </section>

    <section className="christmas-quick-actions">
      <button className="christmas-action action-data"
        onClick={() => navigate('buy-data')}>
        <span className="action-symbol">◎</span>
        <strong>Buy Data</strong>
        <span className="action-arrow">›</span>
      </button>

      <button className="christmas-action action-airtime"
        onClick={() => navigate('buy-airtime')}>
        <span className="action-symbol">☎</span>
        <strong>Buy Airtime</strong>
        <span className="action-arrow">›</span>
      </button>

      <button className="christmas-action action-orders"
        onClick={() => navigate('orders')}>
        <span className="action-symbol">▤</span>
        <strong>My Orders</strong>
        <span className="action-arrow">›</span>
      </button>

      <button className="christmas-action action-support"
        onClick={() => navigate('support')}>
        <span className="action-symbol">◉</span>
        <strong>Support</strong>
        <span className="action-arrow">›</span>
      </button>
    </section>

    <section className="christmas-network-strip">
      <button onClick={() => {
        changeNetwork('MTN');
        navigate('buy-data');
      }}>
        <b className="network-mtn-mark">MTN</b>
        <span>MTN</span>
      </button>

      <button onClick={() => {
        changeNetwork('Telecel');
        navigate('buy-data');
      }}>
        <b className="network-telecel-mark">t</b>
        <span>Telecel</span>
      </button>

      <button onClick={() => {
        changeNetwork('AirtelTigo iShare');
        navigate('buy-data');
      }}>
        <b className="network-at-mark">A</b>
        <span>AirtelTigo</span>
      </button>
    </section>

    <section className="christmas-popular">
      <div className="christmas-popular-heading">
        <h2>⭐ Popular Bundles</h2>
        <button onClick={() => navigate('buy-data')}>View All ›</button>
      </div>

      
<div className="christmas-bundle-grid">
 {networkStock[network] ? (
    <div className="mtn-out-of-stock" role="status">
      <div className="mtn-stock-icon">📦</div>
      <h3>MTN DATA OUT OF STOCK</h3>
      <p>MTN deliveries are temporarily unavailable.</p>
      <span>EXPECTED RESUMPTION: 1 JANUARY</span>
    </div>
  ) : (
    bundles.slice(0, 3).map(bundle => (
      <article
        className="christmas-bundle-card"
        key={`featured-${network}-${bundle[0]}`}
      >
        <strong>{bundle[0]}</strong>
        <span>{network} Data Bundle</span>
        <b>GH₵{getBundlePrice(bundle)}</b>
        <button onClick={() => {
          setSelected(bundle);
          setMessage('');
          setOrderStatus('');
          navigate('buy-data');
          setShowOrderModal(true);
        }}>
          Buy Now →
        </button>
      </article>
    ))
  )}
</div>
      </section>



          <section className="home-stats">
            <div className="home-stat">
              <div className="home-stat-icon">↗</div>
              <span className="home-stat-label">Spent Today</span>
              <strong>{money(spentToday)}</strong>
              <small>Paid data orders today</small>
            </div>

            <div className="home-stat">
              <div className="home-stat-icon">▣</div>
              <span className="home-stat-label">Data Purchased</span>
              <strong>{todayOrders.length} orders</strong>
              <small>Orders placed today</small>
            </div>

            <div className="home-stat">
              <div className="home-stat-icon">♙</div>
              <span className="home-stat-label">Agent Shop</span>
              <strong>Explore</strong>
              <small>Start selling data bundles</small>
            </div>

            <div className="home-stat">
              <div className="home-stat-icon">▤</div>
              <span className="home-stat-label">Total Spent</span>
              <strong>{money(totalSpentPesewas)}</strong>
              <small>Verified live purchases</small>
            </div>
          </section>

          <section className="home-links">
            <button
              className="home-link primary-link"
              onClick={() => navigate('buy-data')}
            >
              ◉ &nbsp; Buy Data Bundles
            </button>

            <button
              className="home-link"
              onClick={() => navigate('support')}
            >
              ☏ &nbsp; Contact Support
            </button>
          </section>

          <section className="home-section">
            <h2>Quick Actions</h2>
            <p>Your account shortcuts</p>

            <div className="home-actions">
              <button
                className="home-action"
                onClick={() => navigate('orders')}
              >
                <span className="home-action-icon">◷</span>
                <span>My Orders</span>
              </button>

              <button
                className="home-action"
                onClick={() => navigate('agent-shop')}
              >
                <span className="home-action-icon">♙</span>
                <span>Agent Shop</span>
              </button>

              <button
                className="home-action"
                onClick={() => navigate('settings')}
              >
                <span className="home-action-icon">⚙</span>
                <span>Settings</span>
              </button>

              <button
  className="home-action"
  onClick={() => {
    setDigitalService('afa');
    navigate('digital-services');
  }}
>
  <span className="home-action-icon">📡</span>
  <span>MTN AFA Registration</span>
</button>

<button
  className="home-action"
  onClick={() => {
    setDigitalService('checkers');
    navigate('digital-services');
  }}
>
  <span className="home-action-icon">🎓</span>
  <span>WASSCE Results Checker</span>
</button>
            </div>
          </section>

          <section className="home-section">
            <h2>Choose Your Network</h2>
            <p>Select your preferred network to buy a bundle.</p>

            <div className="home-network-grid">
              {[
                ['MTN', 'MTN data bundles'],
                ['AirtelTigo iShare', 'iShare bundles'],
                ['AirtelTigo BigTime', 'BigTime bundles'],
                ['Telecel', 'Telecel data bundles']
              ].map(([name, description]) => (
                <button
                  className="home-network"
                  key={name}
                  onClick={() => {
                    changeNetwork(name);
                    navigate('buy-data');
                  }}
                >
                  {name}
                  <span>{description} →</span>
                </button>
              ))}
            </div>
          </section>

          <section className="home-section">
            <h2>Buy Affordable Data Bundles Online in Ghana</h2>
            <p>
              AirData GH makes it easy to buy affordable internet data
              bundles online in Ghana. Choose your preferred network,
              enter your phone number and complete your secure payment.
            </p>

            <h3>MTN Data Bundles in Ghana</h3>
            <p>
              Get affordable MTN data bundles on AirData GH.
              Our MTN 1GB bundle costs just GH₵4.95.
              Choose from different bundle sizes to suit your
              internet needs.
            </p>

            <h3>AirtelTigo and Telecel Data Bundles</h3>
            <p>
              Buy AirtelTigo iShare, AirtelTigo BigTime and
              Telecel data bundles online. Select your network
              and preferred data volume to get started.
            </p>

            <h3>How to Buy Data on AirData GH</h3>
            <p>
              Select a network, choose a data bundle, enter and
              verify the recipient's phone number, then pay securely.
              Your order can be tracked through your AirData GH account.
            </p>

            <h3>Frequently Asked Questions</h3>

            <p><strong>How much is 1GB MTN data on AirData GH?</strong></p>
            <p>MTN 1GB data costs GH₵4.95.</p>

            <p><strong>Can I buy data online in Ghana?</strong></p>
            <p>Yes. AirData GH allows customers to purchase supported data bundles online.</p>

            <p><strong>Which networks are supported?</strong></p>
            <p>MTN, AirtelTigo and Telecel bundles are available.</p>
          </section>

          
          <section className="home-section">
            <h2>Need assistance?</h2>
            <p>Our support team is available to help with your orders.</p>
            <button
              className="home-buy-button"
              onClick={() => navigate('support')}
            >
              Contact Customer Support
            </button>
          </section>
        </>
      );
    })()}
  </div>
)}

          
{page === 'buy-airtime' && (
  <div className="content">
    <section className="panel">
      <h2>Buy Airtime</h2>
      <p className="muted">
        Purchase MTN, Telecel or AirtelTigo airtime securely.
      </p>

      <label>Select Network</label>
      <div className="network-grid">
        {['MTN', 'Telecel', 'AirtelTigo'].map(item => (
          <button
            type="button"
            key={item}
            className={`network-button ${airtimeNetwork === item ? 'active' : ''}`}
            onClick={() => setAirtimeNetwork(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <label>Recipient Phone Number</label>
      <input
        type="tel"
        inputMode="numeric"
        maxLength={10}
        placeholder="0241234567"
        value={airtimePhone}
        onChange={e => setAirtimePhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
      />

      <label>Airtime Amount (GH₵)</label>
      <input
        type="number"
        min="1"
        max="500"
        step="1"
        value={airtimeAmount}
        onChange={e => setAirtimeAmount(e.target.value)}
      />

      {!customerUser && (
        <>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={airtimeEmail}
            onChange={e => setAirtimeEmail(e.target.value)}
          />
        </>
      )}

      <p className="muted">
        Airtime amount: GH₵{Number(airtimeAmount || 0).toFixed(2)}
      </p>

      <button
        className="primary"
        disabled={airtimeLoading}
        onClick={buyAirtimeNow}
      >
        {airtimeLoading ? 'Please wait...' : 'Pay and Buy Airtime'}
      </button>

      {airtimeMessage && (
        <div className="status" role="status">
          {airtimeMessage}
        </div>
      )}
    </section>
  </div>
)}

          {page === 'buy-data' && (
            <div className="content">
              <section className="panel">
                <h2>Buy Data Bundles</h2>

<p className="muted">
  Choose your network and tap Buy Now on your preferred bundle.
</p>

{agentCode && (
  <div className="status" role="status">
    {agentLoading ? (
      <p>Loading agent shop and prices...</p>
    ) : agentLoadError ? (
      <p>{agentLoadError}</p>
    ) : agentInfo ? (
      <p>
        Shopping through:
        <strong> {agentInfo.display_name}</strong>
      </p>
    ) : null}
  </div>
)}

                <label>Select Network</label>
                <div className="network-grid">
                  {Object.keys(networkBundles).map(item => (
                    <button
                      key={item}
                      className={`network-button ${network === item ? 'active' : ''}`}
                      onClick={() => changeNetwork(item)}
                    >
                      <img
  className="network-logo"
  src={
    item === 'MTN'
      ? 'https://cdn.brandfetch.io/id-4xm-GCy/theme/dark/logo.svg'
      : item === 'Telecel'
        ? 'https://www.telecel.com.gh/img/Telecel-Icon-Red.png'
        : 'https://static.africa-press.net/ghana/sites/18/2023/06/sm_1687706784.824922.jpg'
  }
  alt={`${item} logo`}
/>
                      {item}
                    </button>
                  ))}
                </div>

                <label>Available Bundles</label>
                <div className="bundle-cards">
                

{networkStock[network] ? (
  <div className="mtn-out-of-stock" role="status">
    <div className="mtn-stock-icon">📦</div>
    <h3>{network.toUpperCase()} DATA OUT OF STOCK</h3>
    <p>
      {network} data bundles are temporarily unavailable.
      Please check back soon.
    </p>
    <span>PLEASE CHECK BACK SOON</span>
  </div>
) : (
  bundles.map(bundle => (
    <div className="bundle-card" key={`${network}-${bundle[0]}`}>
      <strong>{bundle[0]}</strong>
      <span className="bundle-card-price">
        GH₵{getBundlePrice(bundle)}
      </span>
      <button
        type="button"
        disabled={agentLoading || Boolean(agentLoadError)}
        onClick={() => {
          setSelected(bundle);
          setMessage('');
          setOrderStatus('');
          setShowOrderModal(true);
        }}
      >
        Buy Now
      </button>
    </div>
  ))
)}


                </div>

                {message && !showOrderModal && (
                  <div className="status" role="status">
                    <strong>
                      {orderStatus === 'completed'
                        ? 'Order Delivered'
                        : orderStatus === 'failed'
                          ? 'Order Failed'
                          : orderStatus === 'error'
                            ? 'Unable to Continue'
                            : 'Order Update'}
                    </strong>
                    <p>{message}</p>
                    {reference && (
                      <>
                        <small>Order reference: {reference}</small>
                        <button
                          className="primary"
                          onClick={() => checkOrderStatus(false)}
                          disabled={loading}
                        >
                          Check Order Status
                        </button>
                                             {(orderStatus === 'failed' ||
                          orderStatus === 'refunded') &&
                          !replacementStatus && (
                            <button
                              className="primary"
                              onClick={requestReplacement}
                              disabled={loading}
                            >
                              {loading ? 'Please wait...' : 'Replace Order — FREE'}
                            </button>
                          )}

                        {replacementStatus && (
                          <p>
                            Replacement status: {replacementStatus}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}

                <p className="muted">
                  Secure payment is handled by Paystack. Your order is processed
                  after payment confirmation.
                </p>
              </section>
            </div>
          )}

          {showOrderModal && (
            <div
              className="order-overlay"
              onClick={event => {
                if (event.target === event.currentTarget && !loading) {
                  setShowOrderModal(false);
                }
              }}
            >
              <section
                className="order-modal"
                role="dialog"
                aria-modal="true"
                aria-label="Confirm data bundle"
              >
                <div className="order-modal-head">
                  <h2>Confirm Your Order</h2>
                  <button
                    className="order-close"
                    type="button"
                    onClick={() => setShowOrderModal(false)}
                    disabled={loading}
                  >
                    ×
                  </button>
                </div>

                <div className="price">
                  Network: <strong>{network}</strong><br />
                  Bundle: <strong>{selected[0]}</strong><br />
                  Total: <strong>GH₵{getBundlePrice(selected)}</strong>
                </div>

               {!customerUser && (
  <>
    <label htmlFor="checkout-email">Your Email Address</label>
    <input
      id="checkout-email"
      type="email"
      inputMode="email"
      autoComplete="email"
      placeholder="Enter your email address"
      value={checkoutEmail}
      onChange={event => {
        setCheckoutEmail(event.target.value);
        setMessage('');
      }}
      required
    />
  </>
)}

{customerUser?.email && (
  <p className="muted">
    Payment email: {customerUser.email}
  </p>
)}

<label htmlFor="recipient-phone">
  Recipient Phone Number
</label>

<input
  id="recipient-phone"
  type="tel"
  inputMode="numeric"
  placeholder="e.g. 0241234567"
  value={phone}
  maxLength={10}
  onChange={event => {
    verificationRequestRef.current += 1;
    setPhone(
      event.target.value.replace(/\D/g, '').slice(0, 10)
    );
    setNumberVerification('idle');
    setVerifiedRecipient('');
    setVerifiedNetwork('');
    setVerificationMessage('');
    setVerifyingNumber(false);
    setMessage('');
  }}
/>

{phone.length === 10 && (
  <div className="status" role="status">
    {numberVerification === 'checking' && (
      <p>Checking number with King Flexy...</p>
    )}

    {numberVerification === 'verified' && (
      <p>✅ {verificationMessage}</p>
    )}

    {numberVerification === 'unverified' && (
      <p>❌ {verificationMessage}</p>
    )}

    {numberVerification === 'error' && (
      <p>⚠️ {verificationMessage}</p>
    )}

    {(numberVerification === 'unverified' ||
      numberVerification === 'error') && (
      <button
        type="button"
        className="primary"
        onClick={() => verifyRecipientNumber()}
        disabled={verifyingNumber}
      >
        {verifyingNumber ? 'Verifying...' : 'Verify Now'}
      </button>
    )}
  </div>
)}

                <button
                  className="primary"
                  onClick={orderNow}
                  disabled={
  loading ||
  numberVerification !== 'verified' ||
  verifiedRecipient !== phone ||
  verifiedNetwork !== network
}
                >
                  {loading ? 'Please wait...' : `Pay GH₵${selected[1]} and Buy Data`}
                </button>

                {message && (
                  <div className="status" role="status">
                    <strong>
                      {orderStatus === 'error' ? 'Unable to Continue' : 'Order Update'}
                    </strong>
                    <p>{message}</p>
                  </div>
                )}
              </section>
            </div>
          )}


          {page === 'orders' && (
            <div className="content">
              <section className="panel orders-panel">
                <div className="orders-heading">
                  <div>
                    <p className="orders-eyebrow">YOUR ACCOUNT</p>
                    <h2>My Orders</h2>
                    <p className="muted">
                      Track your data bundle purchases and delivery updates.
                    </p>
                  </div>

                  <button
                    className="orders-refresh"
                    onClick={loadCustomerOrders}
                    disabled={ordersLoading}
                  >
                    {ordersLoading ? 'Loading…' : '↻ Refresh'}
                  </button>
                </div>

                {!customerUser ? (
                  <div className="orders-empty">
                    <h3>Sign in to view your orders</h3>
                    <p>
                      Your order history is private and only available
                      to the account used at checkout.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="orders-summary">
                      <div>
                        <strong>{customerOrders.length}</strong>
                        <span>Total orders</span>
                      </div>

                      <div>
                        <strong>
                          {customerOrders.filter(o =>
                            String(o.supplier_status || o.status)
                              .toLowerCase() === 'completed'
                          ).length}
                        </strong>
                        <span>Delivered</span>
                      </div>

                      <div>
                        <strong>
                          {customerOrders.filter(o =>
                            ['failed', 'refunded'].includes(
                              String(o.supplier_status || o.status)
                                .toLowerCase()
                            )
                          ).length}
                        </strong>
                        <span>Failed</span>
                      </div>
                    </div>

                    <div className="orders-filters">
                      {[
                        ['all', 'All'],
                        ['processing', 'Processing'],
                        ['delivered', 'Delivered'],
                        ['failed', 'Failed']
                      ].map(([value, label]) => (
                        <button
                          key={value}
                          className={ordersFilter === value ? 'active' : ''}
                          onClick={() => setOrdersFilter(value)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {ordersError && (
                      <div className="status" role="alert">
                        {ordersError}
                      </div>
                    )}

                    {ordersLoading && customerOrders.length === 0 ? (
                      <div className="orders-empty">
                        Loading your orders…
                      </div>
                    ) : visibleOrders.length === 0 ? (
                      <div className="orders-empty">
                        <h3>No orders to show</h3>
                        <p>
                          {customerOrders.length
                            ? 'There are no orders in this filter.'
                            : 'Your new purchases will appear here after checkout.'}
                        </p>
                        <button
                          className="primary"
                          onClick={() => navigate('buy-data')}
                        >
                          Buy Data
                        </button>
                      </div>
                    ) : (
                      <div className="orders-list">
                        {visibleOrders.map(order => {
                          const status = String(
                            order.supplier_status || order.status || 'processing'
                          ).toLowerCase();

                          const failed = ['failed', 'refunded'].includes(status);
                          const delivered = status === 'completed';

                          return (
                            <article
                              className="customer-order-card"
                              key={order.reference}
                            >
                              <div className="customer-order-top">
                                <div>
                                  <strong>{order.network}</strong>
                                  <span>
                                    {Number(order.volume_gb)}GB Data Bundle
                                  </span>
                                </div>

                                <span className={`order-status-pill ${
                                  delivered ? 'delivered' :
                                  failed ? 'failed' : 'processing'
                                }`}>
                                  {delivered
                                    ? 'Delivered'
                                    : failed
                                      ? status
                                      : 'Processing'}
                                </span>
                              </div>

                              <div className="customer-order-amount">
                                GH₵{(
                                  Number(order.retail_price_pesewas || 0) / 100
                                ).toFixed(2)}
                              </div>

                              <div className="customer-order-details">
                                <span>
                                  Recipient
                                  <strong>{maskRecipient(order.recipient)}</strong>
                                </span>

                                <span>
                                  Payment
                                  <strong>
                                    {String(order.payment_status || 'pending')
                                      .replace(/_/g, ' ')}
                                  </strong>
                                </span>

                                <span>
                                  Reference
                                  <strong>{order.reference}</strong>
                                </span>

                                <span>
                                  Date
                                  <strong>
                                    {order.created_at
                                      ? new Date(order.created_at).toLocaleString()
                                      : '—'}
                                  </strong>
                                </span>
                              </div>

                              {order.replacement_reference && (
                                <p className="replacement-note">
                                  Free replacement: {String(
                                    order.replacement_status || 'submitted'
                                  )}
                                </p>
                              )}

                              {failed && !order.replacement_reference && (
                                <button
                                  className="replacement-button"
                                  disabled={
                                    replacementBusyRef === order.reference
                                  }
                                  onClick={() =>
                                    requestOrderReplacement(order.reference)
                                  }
                                >
                                  {replacementBusyRef === order.reference
                                    ? 'Submitting…'
                                    : 'Replace Order — FREE'}
                                </button>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}

                    <p className="orders-footnote">
                      Only purchases made while signed in appear here.
                      Earlier guest orders cannot be assigned automatically.
                    </p>
                  </>
                )}
              </section>
            </div>
          )}

          
          {page === 'digital-services' && (
            <div className="content">
              <section className="panel">
                <h2>Digital Services</h2>
                <p className="muted">
                  Request MTN AFA registration and examination results checkers.
                </p>

                <div className="digital-tabs">
                  <button
                    className={digitalService === 'afa' ? 'active' : ''}
                    onClick={() => {
                      setDigitalService('afa');
                      setServiceMessage('');
                    }}
                  >
                    MTN AFA
                  </button>

                  <button
                    className={digitalService === 'checkers' ? 'active' : ''}
                    onClick={() => {
                      setDigitalService('checkers');
                      setServiceMessage('');
                    }}
                  >
                    Results Checkers
                  </button>
                </div>

                             {digitalService === 'afa' && (
                  <form onSubmit={submitAfaRequest}>
                    <h3>MTN AFA Registration</h3>

                    <div className="price">
                      AFA Registration Fee: <strong>GH₵19.00</strong>
                    </div>

                    <label>Applicant Full Name</label>
                    <input
                      value={afaForm.fullName}
                      onChange={event => updateAfa('fullName', event.target.value)}
                      placeholder="Enter full name as on Ghana Card"
                      required
                    />

                    <label>Phone Number</label>
                    <input
                      type="tel"
                      value={afaForm.phone}
                      maxLength={10}
                      onChange={event => updateAfa(
                        'phone',
                        event.target.value.replace(/\D/g, '').slice(0, 10)
                      )}
                      placeholder="024XXXXXXX"
                      required
                    />

                    <label>Email Address</label>
                    <input
                      type="email"
                      value={afaForm.email}
                      onChange={event => updateAfa('email', event.target.value)}
                      placeholder="Enter your email address"
                      required
                    />

                    <label>Occupation</label>
<input
  type="text"
  value={afaForm.occupation}
  onChange={event => updateAfa('occupation', event.target.value)}
  placeholder="Enter your occupation"
  required
/>

                    <label>Date of Birth</label>
                    <input
                      type="date"
                      value={afaForm.dateOfBirth}
                      onChange={event => updateAfa('dateOfBirth', event.target.value)}
                      required
                    />

                    <label>Ghana Card Number</label>
                    <input
                      value={afaForm.idNumber}
                      onChange={event => updateAfa(
                        'idNumber',
                        event.target.value.toUpperCase()
                      )}
                      placeholder="GHA-XXXXXXXXX-X"
                      required
                    />

                    <label>Region</label>
                    <select
                      value={afaForm.region}
                      onChange={event => updateAfa('region', event.target.value)}
                      required
                    >
                      <option value="">Select region</option>
                      {[
                        'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central',
                        'Eastern', 'Greater Accra', 'North East', 'Northern',
                        'Oti', 'Savannah', 'Upper East', 'Upper West',
                        'Volta', 'Western', 'Western North'
                      ].map(region => (
                        <option key={region} value={region}>{region}</option>
                      ))}
                    </select>

                    <label>Town / District</label>
                    <input
                      value={afaForm.town}
                      onChange={event => updateAfa('town', event.target.value)}
                      placeholder="Enter your town or district"
                      required
                    />

                    <button
                      className="primary"
                      type="submit"
                      disabled={afaLoading}
                    >
                      {afaLoading ? 'Please wait...' : 'Pay GH₵19.00'}
                    </button>

                    {afaReference && (
                      <div className="status">
                        <p>
                          <strong>AFA Reference:</strong> {afaReference}
                        </p>
                        <p>
                          <strong>Status:</strong> {afaStatus || 'Checking'}
                        </p>
                        <button
                          type="button"
                          className="primary"
                          onClick={() => checkAfaStatus()}
                          disabled={afaLoading}
                        >
                          {afaLoading ? 'Checking...' : 'Check Registration Status'}
                        </button>
                      </div>
                    )}
                  </form>
                )}

                {digitalService === 'checkers' && (
                  <form onSubmit={submitCheckerRequest}>
                    <h3>Results Checkers</h3>

                    <label>Checker Type</label>
                    <select
                      value={checkerType}
                      onChange={event => setCheckerType(event.target.value)}
                    >
                      {checkerServices.map(item => (
                        <option key={item.name}>{item.name}</option>
                      ))}
                    </select>

                    <label>Quantity</label>
                    <select
                      value={checkerQuantity}
                      onChange={event => setCheckerQuantity(event.target.value)}
                    >
                      {Array.from({ length: 20 }, (_, index) => index + 1).map(number => (
                        <option key={number} value={number}>{number}</option>
                      ))}
                    </select>

                    <label>Your Phone Number</label>
                    <input
                      value={checkerPhone}
                      maxLength={10}
                      onChange={event => setCheckerPhone(
                        event.target.value.replace(/\D/g, '').slice(0, 10)
                      )}
                      required
                    />

                    <div className="price">
                      Unit price: GH₵{selectedChecker.price.toFixed(2)}<br />
                      Total: <strong>GH₵{checkerTotal.toFixed(2)}</strong>
                    </div>

                    <button className="primary" type="submit">
                      Request via WhatsApp
                    </button>
                  </form>
                )}

                {serviceMessage && (
                  <div className="status">{serviceMessage}</div>
                )}
              </section>
            </div>
          )}

          {page === 'agent-shop' && customerUser && (
  <AgentShop />
)}
          {page === 'support' && (
            <div className="content">
              <section className="panel">
                <h2>Customer Support</h2>
                <p>Need help with an order or payment? Contact AirData GH.</p>

                <a
                  className="primary"
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    textDecoration: 'none'
                  }}
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello AirData GH, I need assistance.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Chat with Support on WhatsApp
                </a>
              </section>
            </div>
          )}

     
{page === 'settings' && (
  <div className="content">

    <section className="panel">
      <h2>Account Profile</h2>

      {!customerUser ? (
        <p>Please sign in to manage your account.</p>
      ) : (
        <>
          <p>
            <strong>Full name</strong><br />
            {customerUser.name || 'Not provided'}
          </p>

          <p>
            <strong>Email address</strong><br />
            {customerUser.email || 'Not provided'}
          </p>

          <form onSubmit={saveCustomerProfile}>
            <label htmlFor="account-phone">
              Phone number
            </label>

            <input
              id="account-phone"
              type="tel"
              inputMode="numeric"
              placeholder="0241234567"
              value={profilePhone}
              onChange={event => {
                setProfilePhone(event.target.value);
                setProfileMessage('');
              }}
              maxLength={10}
              style={{
                width: '100%',
                padding: 13,
                margin: '8px 0 12px',
                borderRadius: 10
              }}
            />

            <button className="primary" type="submit">
              Save Phone Number
            </button>

            {profileMessage && <p>{profileMessage}</p>}
          </form>
        </>
      )}
    </section>

    {customerUser && (
      <section className="panel" style={{ marginTop: 16 }}>
        <h2>Change Password</h2>

        <form onSubmit={submitPasswordChange}>
          <label>Current password</label>
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
            required
          />

          <label>New password</label>
          <input
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            required
          />

          <label>Confirm new password</label>
          <input
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={confirmNewPassword}
            onChange={e => setConfirmNewPassword(e.target.value)}
            required
          />

          <button
            className="primary"
            type="submit"
            disabled={passwordBusy}
          >
            {passwordBusy ? 'Updating...' : 'Update Password'}
          </button>

          {passwordMessage && <p>{passwordMessage}</p>}
        </form>
      </section>
    )}

    <section className="panel" style={{ marginTop: 16 }}>
      <h2>Appearance</h2>

      <button
        className="primary"
        onClick={() => setDarkMode(value => !value)}
      >
        {darkMode ? 'Switch to Day Mode' : 'Switch to Night Mode'}
      </button>
    </section>

  </div>
)}


          <footer>
            <h2>AirData GH</h2>
            <p>Affordable data. Reliable service.</p>
            <p>WhatsApp: 0548 206 175</p>
            <small>© 2026 AirData GH. All rights reserved.</small>
          </footer>

          <nav className="bottom-nav" aria-label="Main navigation">
         {visibleNavigation.map(item => (
              <button
                key={item.page}
                className={page === item.page ? 'active' : ''}
                onClick={() => navigate(item.page)}
                aria-label={item.label}
                aria-current={page === item.page ? 'page' : undefined}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </nav>
        </>
      )}

      {!showSplash && <InScopeAI />}
    </main>
  );
}
