import adminDeleteUser from './_lib/admin-delete-user.js';
import adminDeleteOrder from './_lib/admin-delete-order.js';
import adminUsers from './_lib/admin-users.js';
import adminVerify from './_lib/admin-verify.js';
import adminData from './_lib/admin-data.js';
import networkStock from './_lib/network-stock.js';

import agentShop from './_lib/agent-shop.js';
import agentWithdrawals from './_lib/agent-withdrawals.js';

import kingflexyPackages from './_lib/kingflexy-packages.js';
import kingflexyPurchase from './_lib/kingflexy-purchase.js';
import kingflexyStatus from './_lib/kingflexy-status.js';

import airtimeInitialize from './_lib/airtime-initialize.js';
import airtimeStatus from './_lib/airtime-status.js';

const handlers = {
  'admin/delete-user': adminDeleteUser,
  'admin/delete-order': adminDeleteOrder,
  'admin/users': adminUsers,
  'admin/verify': adminVerify,
  'admin/data': adminData,
  'network-stock': networkStock,

  'agent/shop': agentShop,
  'agent/withdrawals': agentWithdrawals,

  'kingflexy/packages': kingflexyPackages,
  'kingflexy/purchase': kingflexyPurchase,
  'kingflexy/status': kingflexyStatus,

  'checkout/airtime-initialize': airtimeInitialize,
  'checkout/airtime-status': airtimeStatus
};

export default function handler(req, res) {
  const path = String(req.query?.path || '')
    .replace(/^\/+|\/+$/g, '');

  const selected = handlers[path];

  if (!selected) {
    return res.status(404).json({
      error: 'API endpoint not found.'
    });
  }

  return selected(req, res);
}
