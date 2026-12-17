# College accounts and SMTP

Copy `.env.example` to `.env.local`. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM using a sender authorized by your mail provider. Use port 587 with STARTTLS or 465 with implicit TLS. Restart the server. Keep these values out of source control. Never use VITE_ prefixes for secrets.

The allowed email domain defaults to rajagiritech.edu.in. Set COLLEGE_DOMAIN before registration if the institution uses a different student domain. Domain membership verifies mailbox access only. Student status, department and year are self-reported. No student directory is connected.

Select Sign up, enter your college email and use the emailed code within ten minutes. Codes expire after five wrong attempts. Resend is limited to once per minute. Forgot password uses the same email challenge. Successful password reset invalidates existing sessions. Without a configured sender the server refuses to issue codes. Tests intercept the mail transport and use an isolated in-memory database.

Campus accounts and rides persist in ~/.hoppr/accounts.sqlite, separate from demo data. A new campus starts empty. Use the profile menu to log out. The application is configured for local development. Before hosting, use a production server with HTTPS, set HOPPR_SECURE=true, disable the shared demo API and review access controls, data retention and rate limits.
