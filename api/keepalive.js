const { createClient } = require('@supabase/supabase-js');

// Daily ping so the free Supabase database never counts as "inactive" and gets paused
// (a paused database stops everyone signing in). Run by Vercel Cron, see vercel.json.
module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    res.status(401).json({ ok: false });
    return;
  }
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const { error } = await supabase.from('app_state').select('user_id').limit(1);
    if (error) throw error;
    res.status(200).json({ ok: true, at: new Date().toISOString() });
  } catch (err) {
    console.error('Keep-alive failed:', err.message);
    res.status(500).json({ ok: false });
  }
};
