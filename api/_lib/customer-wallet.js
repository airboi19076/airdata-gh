
import { randomUUID } from 'node:crypto';
import { getDatabase, requireUser } from './wallet.js';

const SITE_URL = 'https://airdata-gh.vercel.app';

export default async function handler(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  try {
    const sql = await getDatabase();

    await sql`
      INSERT INTO public.wallets (user_id, balance_pesewas)
      VALUES (${user.id}::uuid, 0)
      ON CONFLICT (user_id) DO NOTHING
    `;

    if (req.method === 'GET') {
      const [wallet] = await sql`
        SELECT balance_pesewas
        FROM public.wallets
        WHERE user_id = ${user.id}::uuid
      `;

      const transactions = await sql`
        SELECT
          id, amount_pesewas, transaction_type,
          status, provider, reference, description,
          created_at
        FROM public.wallet_transactions
        WHERE user_id = ${user.id}::uuid
        ORDER BY created_at DESC
        LIMIT 30
      `;

      return res.status(200).json({
        balance_pesewas: Number(wallet?.balance_pesewas || 0),
        transactions
      });
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'Method not allowed.' });
    }

    const amount = Number(req.body?.amount);
    const amountPesewas = Math.round(amount * 100);

    if (
      !Number.isFinite(amount) ||
      amountPesewas < 100 ||
      amountPesewas > 100000000
    ) {
      return res.status(400).json({
        error: 'Enter an amount between GH₵1 and GH₵1,000,000.'
      });
    }

    if (!user.email) {
      return res.status(400).json({
        error: 'Your account email is required for wallet funding.'
      });
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    const mode = String(process.env.PAYSTACK_MODE || 'live')
      .trim().toLowerCase();

    if (!secretKey) {
      return res.status(500).json({
        error: 'Paystack is not configured.'
      });
    }

    if (
      !['live', 'test'].includes(mode) ||
      (mode === 'live' && !secretKey.startsWith('sk_live_')) ||
      (mode === 'test' && !secretKey.startsWith('sk_test_'))
    ) {
      return res.status(500).json({
        error: 'Paystack configuration is invalid.'
      });
    }

    const reference = `ADGH-${randomUUID()}`;

    await sql`
      INSERT INTO public.wallet_transactions (
        user_id, amount_pesewas, currency, status,
        provider, reference, description,
        transaction_type, metadata
      )
      VALUES (
        ${user.id}::uuid,
        ${amountPesewas},
        'GHS',
        'pending',
        'paystack',
        ${reference},
        'AirData GH wallet deposit',
        'deposit',
        ${JSON.stringify({ purpose: 'wallet_deposit' })}::jsonb
      )
    `;

    const response = await fetch(
      'https://api.paystack.co/transaction/initialize',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: user.email,
          amount: amountPesewas,
          currency: 'GHS',
          reference,
          callback_url: `${SITE_URL}/?page=wallet`,
          metadata: {
            purpose: 'AirData GH wallet deposit',
            transaction_type: 'deposit'
          }
        })
      }
    );

    const result = await response.json();

    if (
      !response.ok ||
      result?.status !== true ||
      !result?.data?.authorization_url
    ) {
      await sql`
        UPDATE public.wallet_transactions
        SET status = 'failed', updated_at = now()
        WHERE reference = ${reference}
          AND status = 'pending'
      `;

      return res.status(502).json({
        error: result?.message || 'Could not start wallet funding.'
      });
    }

    return res.status(200).json({
      success: true,
      reference,
      payment_url: result.data.authorization_url
    });

  } catch (error) {
    console.error('Customer wallet error:', error.message);
    return res.status(500).json({
      error: 'Could not process your wallet request.'
    });
  }
}
