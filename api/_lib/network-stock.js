import { getDatabase } from './wallet.js';
import { requireAdmin } from './admin.js';

const NETWORKS = [
  'MTN',
  'AirtelTigo iShare',
  'AirtelTigo BigTime',
  'Telecel'
];

const DEFAULT_SETTINGS = {
  MTN: true,
  'AirtelTigo iShare': false,
  'AirtelTigo BigTime': false,
  Telecel: false
};

export default async function handler(req, res) {
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({
      error: 'Method not allowed.'
    });
  }

  try {
    const sql = await getDatabase();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT network, is_out_of_stock
        FROM public.network_stock_settings
      `;

      const settings = { ...DEFAULT_SETTINGS };

      for (const row of rows) {
        if (NETWORKS.includes(row.network)) {
          settings[row.network] = row.is_out_of_stock === true;
        }
      }

      return res.status(200).json({
        success: true,
        settings
      });
    }

    const admin = await requireAdmin(req, res);
    if (!admin) return;

    const network = String(req.body?.network || '').trim();
    const isOutOfStock = req.body?.is_out_of_stock;

    if (!NETWORKS.includes(network)) {
      return res.status(400).json({
        error: 'Invalid network selected.'
      });
    }

    if (typeof isOutOfStock !== 'boolean') {
      return res.status(400).json({
        error: 'A valid stock switch value is required.'
      });
    }

    await sql`
      INSERT INTO public.network_stock_settings (
        network,
        is_out_of_stock,
        updated_at
      )
      VALUES (
        ${network},
        ${isOutOfStock},
        NOW()
      )
      ON CONFLICT (network)
      DO UPDATE SET
        is_out_of_stock = EXCLUDED.is_out_of_stock,
        updated_at = NOW()
    `;

    return res.status(200).json({
      success: true,
      network,
      is_out_of_stock: isOutOfStock
    });

  } catch (error) {
    console.error('Network stock settings error:', error);

    return res.status(500).json({
      error: 'Could not update network stock settings.'
    });
  }
}
