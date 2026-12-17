# College accounts and SMTP

## Gmail on a local computer

1. Enable two-step verification on the Gmail sender account and [create an app password](https://myaccount.google.com/apppasswords) for Hoppr. Some managed accounts restrict this option. See [Google’s app password guide](https://support.google.com/accounts/answer/185833).
2. After `npm ci`, run `npm run smtp:setup` in a private Terminal window. On macOS you can also open **Set up Gmail.command**. Enter the sender email and the app password at the hidden prompt.
3. The setup checks Gmail authentication over TLS on port 465 before saving credentials in `~/.hoppr/gmail.json`. This is a local plaintext file with owner-only permissions. Keep it private. Revoke the app password in your Google account and remove this file when retiring the setup.
4. Select **Sign up** in Hoppr and enter a college mailbox you control. Check the inbox and spam folder for a six-digit code. Successful SMTP authentication alone does not confirm inbox delivery.

## Other SMTP providers

Explicit SMTP host and sender settings take precedence over the Gmail setup. Copy `.env.example` to `.env.local`. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM using a sender authorized by your mail provider. Use port 587 with STARTTLS or 465 with implicit TLS. Restart the server. Keep these values out of source control. Never use VITE_ prefixes for secrets.

The allowed email domain defaults to rajagiri.edu.in. Set COLLEGE_DOMAIN before registration if the institution uses a different student domain. Domain membership verifies mailbox access only. Student status, department and year are self-reported. No student directory is connected.

Select Sign up, enter your college email and use the emailed code within ten minutes. Codes expire after five wrong attempts. Resend is limited to once per minute. Forgot password uses the same email challenge. Successful password reset invalidates existing sessions. Without a configured sender the server refuses to issue codes. Tests intercept the mail transport and use an isolated in-memory database.

Campus accounts and rides persist in ~/.hoppr/accounts.sqlite, separate from demo data. A new campus starts empty. Use the profile menu to log out. The application is configured for local development. Before hosting, use a production server with HTTPS, set HOPPR_SECURE=true, disable the shared demo API and review access controls, data retention and rate limits.

## Local sign-up without email

After installing dependencies, double-click **Start Hoppr.command** on macOS or run `npm run local`. Open http://127.0.0.1:5174 and select **Sign up**. Use a fictional address such as `student@rajagiri.edu.in`, choose **Generate test code**, and enter the displayed number. Use a test password only.

This mode simulates mailbox access for sign-up and password reset. Anyone using this local mode can reset a local test account. Its accounts and trips stay in `~/.hoppr/local-test.sqlite`. They cannot be used on the regular server. Keep the Terminal window open while using Hoppr. Press Control+C to stop it. Map tiles still require an internet connection.
