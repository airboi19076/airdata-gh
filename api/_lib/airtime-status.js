import { getDatabase } from './wallet.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({
      error: 'Method not allowed.'
    });
  }

  try {
    const reference = String(req.query.reference || '').trim();

    if (!/^ADGH-[a-f0-9-]{20,50}$/i.test(reference)) {
      return res.status(400).json({
        error: 'Invalid airtime reference.'
      });
    }

    const sql = await getDatabase();

    const rows = await sql`
      SELECT reference, network, beneficiary_phone,
             airtime_amount, payment_status, status,
             supplier_status, created_at
      FROM public.airtime_orders
      WHERE reference = ${reference}
      LIMIT 1
    `;

    if (!rows.length) {
      return res.status(404).json({
        error: 'Airtime order not found.'
      });
    }

    const order = rows[0];

    return res.status(200).json({
      success: true,
      reference: order.reference,
      network: order.network,
      phone: order.beneficiary_phone,
      amount: Number(order.airtime_amount),
      payment_status: order.payment_status,
      status: order.supplier_status || order.status,
      created_at: order.created_at
    });

  } catch (error) {
    console.error('Airtime status error:', error);

    return res.status(500).json({
      error: 'Could not check airtime order.'
    });
  }
}
