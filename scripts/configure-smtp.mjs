// Usage: SUPABASE_ACCESS_TOKEN=... node --env-file=.env.smtp scripts/configure-smtp.mjs <project-ref>
// Points Supabase Auth at your own SMTP (the built-in sender only reaches team members, 2 e-mails/hour).
// .env.smtp (gitignored, never pasted in chat): SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_FROM_NAME
const ref = process.argv[2];
const e = process.env;
const token = e.SUPABASE_ACCESS_TOKEN;
if (!ref || !token) throw new Error('project ref and SUPABASE_ACCESS_TOKEN required');
for (const k of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']) if (!e[k]) throw new Error(`${k} missing`);

const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
  method: 'PATCH',
  headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify({
    smtp_host: e.SMTP_HOST,
    smtp_port: e.SMTP_PORT,
    smtp_user: e.SMTP_USER,
    smtp_pass: e.SMTP_PASS,
    smtp_admin_email: e.SMTP_FROM,
    smtp_sender_name: e.SMTP_FROM_NAME ?? 'Knust Labs',
    rate_limit_email_sent: 30,
  }),
});
console.error(res.ok ? 'SMTP configured (rate limit 30 e-mails/hour)' : `failed: ${res.status}`);
