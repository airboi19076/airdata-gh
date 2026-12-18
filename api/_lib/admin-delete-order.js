
import { getDatabase } from './wallet.js';
import { requireAdmin } from './admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Method not allowed.'
    });
  }

  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const reference = String(req.body?.reference || '').trim();
  const category = String(req.body?.category || '').trim();

  if (!reference || reference.length > 150) {
    return res.status(400).json({
      error: 'Invalid order reference.'
    });
  }

  const allowedCategories = [
    'Data Bundle',
    'Registered Data',
    'AFA Registration',
    'Results Checker'
  ];

  if (!allowedCategories.includes(category)) {
    return res.status(400).json({
      error: 'Invalid order category.'
    });
  }

  try {
    const sql = await getDatabase();
    let deleted = [];

    if (category === 'Data Bundle') {
      const existing = await sql`
        SELECT reference
        FROM public.guest_data_orders
        WHERE reference = ${reference}
        LIMIT 1
      `;

      if (!existing.length) {
        return res.status(404).json({
          error: 'Order not found.'
        });
      }

      // Remove any associated agent commission record first.
      await sql`
        DELETE FROM public.airdata_agent_commissions
        WHERE order_reference = ${reference}
      `;

      deleted = await sql`
        DELETE FROM public.guest_data_orders
        WHERE reference = ${reference}
        RETURNING reference
      `;
    }

    if (category === 'Registered Data') {
      deleted = await sql`
        DELETE FROM public.data_orders
        WHERE reference = ${reference}
        RETURNING reference
      `;
    }

    if (category === 'AFA Registration') {
      deleted = await sql`
        DELETE FROM public.afa_registration_orders
        WHERE reference = ${reference}
        RETURNING reference
      `;
    }

    if (category === 'Results Checker') {
      deleted = await sql`
        DELETE FROM public.results_checker_orders
        WHERE reference = ${reference}
        RETURNING reference
      `;
    }

    if (!deleted.length) {
      return res.status(404).json({
        error: 'Order not found.'
      });
    }

    return res.status(200).json({
      success: true,
      reference,
      message: 'Order deleted successfully.'
    });

  } catch (error) {
    console.error('Admin order deletion failed:', error);

    return res.status(500).json({
      error: 'Could not delete this order.'
    });
  }
}
