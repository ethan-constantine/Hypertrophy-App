const Stripe = require('stripe');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Lifetime access price. The live (real money) price is used automatically when
// STRIPE_SECRET_KEY is a live key (sk_live_ / rk_live_); otherwise the test-mode price.
const IS_LIVE = /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY || '');
const PRICE_ID = process.env.STRIPE_PRICE_ID ||
  (IS_LIVE ? 'price_1UmyEfIwUjKHUN19vaI9dEja' /* £29.99 live */ : 'price_1UM4qJIwUjKHUN198Jyb1WNs' /* test */);

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const origin = `https://${req.headers.host}`;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{ price: PRICE_ID, quantity: 1 }],
      allow_promotion_codes: true,
      ...(email && email.includes('@') ? { customer_email: email } : {}),
      success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?checkout=cancelled`,
    });

    res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Failed to create checkout session:', err.message);
    res.status(500).json({ error: 'Could not start checkout' });
  }
};
