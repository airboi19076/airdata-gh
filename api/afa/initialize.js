
import { randomUUID } from 'node:crypto';
import { getDatabase, requireUser } from '../_lib/wallet.js';
import { encryptAfaData } from '../_lib/afa-security.js';

const PRICE = 1900;
const SITE_URL = 'https://airdata-gh.vercel.app';

const REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central',
  'Eastern', 'Greater Accra', 'North East', 'Northern',
  'Oti', 'Savannah', 'Upper East', 'Upper West',
  'Volta', 'Western', 'Western North'
];

function isAdult(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;

  const dob = new Date(`${dateString}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return false;

  const today = new Date();
  let age = today.getUTCFullYear() - dob.getUTCFullYear();

  const beforeBirthday =
    today.getUTCMonth() < dob.getUTCMonth() ||
    (today.getUTCMonth() === dob.getUTCMonth() &&
      today.getUTCDate() < dob.getUTCDate());

  if (beforeBirthday) age--;

  return age >= 18 && dob <= today;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  let customer = null;

  if (req.headers.authorization) {
    customer = await requireUser(req, res);
    if (!customer) return;
  }

  const body = req.body || {};

  const fullName = String(body.full_name || '').trim();
  const phone = String(body.phone || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const occupation = String(body.occupation || '').trim();
  const dateOfBirth = String(body.date_of_birth || '').trim();
  const idNumber = String(body.id_number || '').trim().toUpperCase();
  const region = String(body.region || '').trim();
  const location = String(body.location || '').trim();

  if (!fullName || fullName.length > 120) {
    return res.status(400).json({ error: 'Enter the applicant full name.' });
  }

  if (!/^0\d{9}$/.test(phone)) {
    return res.status(400).json({ error: 'Enter a valid Ghana phone number.' });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  if (!occupation || occupation.length > 100) {
  return res.status(400).json({
    error: 'Enter a valid occupation.'
  });
}
  
  if (!isAdult(dateOfBirth)) {
    return res.status(400).json({
      error: 'The AFA applicant must be at least 18 years old.'
    });
  }

  if (!/^GHA-[A-Z0-9]{9}-[A-Z0-9]$/.test(idNumber)) {
    return res.status(400).json({
      error: 'Enter the Ghana Card number in GHA-XXXXXXXXX-X format.'
    });
  }

  if (!REGIONS.includes(region) || !location || location.length > 120) {
    return res.status(400).json({
      error: 'Enter a valid region and town or location.'
    });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const mode = String(process.env.PAYSTACK_MODE || 'test').toLowerCase();

  if (
    !secretKey ||
    !['test', 'live'].includes(mode) ||
    (mode === 'test' && !secretKey.startsWith('sk_test_')) ||
    (mode === 'live' && !secretKey.startsWith('sk_live_'))
  ) {
    return res.status(500).json({
      error: 'Paystack payment configuration is invalid.'
    });
  }

  let reference;

  try {
    const sql = await getDatabase();

    reference = `ADGH-AFA-${randomUUID()}`;

    const encryptedData = encryptAfaData({
      const encryptedData = encryptAfaData({
  full_name: fullName,
  phone,
  occupation,
  id_type: 'Ghana Card',
  id_number: idNumber,
  date_of_birth: dateOfBirth,
  region,
  location
});

    await sql`
      INSERT INTO public.afa_registration_orders (
        reference,
        customer_user_id,
        customer_email,
        amount_pesewas,
        applicant_data_encrypted,
        payment_status,
        status
      )
      VALUES (
        ${reference},
        ${customer?.id || null},
        ${email},
        ${PRICE},
        ${encryptedData},
        'pending',
        'awaiting_payment'
      )
    `;

    const paymentResponse = await fetch(
      'https://api.paystack.co/transaction/initialize',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          email,
          amount: PRICE,
          currency: 'GHS',
          reference,
          callback_url:
            `${SITE_URL}/?page=digital-services&afa_reference=${encodeURIComponent(reference)}`,
          metadata: {
            purpose: 'AirData GH AFA registration',
            order_reference: reference
          }
        })
      }
    );

    const result = await paymentResponse.json();

    if (
      !paymentResponse.ok ||
      result?.status !== true ||
      !result?.data?.authorization_url
    ) {
      await sql`
        UPDATE public.afa_registration_orders
        SET payment_status = 'failed',
            status = 'payment_failed',
            updated_at = now()
        WHERE reference = ${reference}
      `;

      return res.status(502).json({
        error: result?.message || 'Could not start payment.'
      });
    }

    return res.status(200).json({
      success: true,
      reference,
      amount: '19.00',
      payment_url: result.data.authorization_url
    });

  } catch (error) {
    console.error('AFA initialization error:', error.message);

    return res.status(500).json({
      error: 'Could not initialize AFA registration.'
    });
  }
}
