
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      error: 'Method not allowed.'
    });
  }

  const network = String(req.body?.network || '').trim();
  const recipient = String(req.body?.recipient || '').trim();

  const networkMap = {
    MTN: 'MTN',
    Telecel: 'Telecel',
    'AirtelTigo iShare': 'AT-iShare',
    'AirtelTigo BigTime': 'AT-BigTime'
  };

  if (!networkMap[network]) {
    return res.status(400).json({
      success: false,
      error: 'Please select a valid network.'
    });
  }

  if (!/^0\d{9}$/.test(recipient)) {
    return res.status(400).json({
      success: false,
      error: 'Enter a valid 10-digit Ghana phone number.'
    });
  }

  const apiKey = (process.env.KINGFLEXY_API_KEY || '')
    .replace(/\s+/g, '');

  if (!apiKey) {
    return res.status(503).json({
      success: false,
      error: 'Number verification is temporarily unavailable.'
    });
  }

  try {
    const response = await fetch(
      'https://api.kingflexygh.com/api/v2/data/verify-number',
      {
        method: 'POST',
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          network: networkMap[network],
          recipient
        })
      }
    );

    const result = await response.json();

    if (!response.ok || result?.success !== true) {
      return res.status(response.status === 429 ? 429 : 502).json({
        success: false,
        error: result?.error?.message ||
          'Could not verify this number. Please try again.'
      });
    }

    return res.status(200).json({
      success: true,
      allowed: result.data?.allowed === true,
      network,
      recipient
    });

  } catch (error) {
    console.error('Number verification failed:', error.message);

    return res.status(502).json({
      success: false,
      error: 'Verification service is unavailable. Please try again.'
    });
  }
}
