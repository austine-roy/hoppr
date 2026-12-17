# hoppr. | RSET campus ride sharing

Run locally with Node 26 and Google Chrome. Use `npm ci` and `npm run dev`. Open the localhost URL printed by Vite. Run `npm test` for an isolated browser test using an in-memory database. Use `npm run build && npm run preview` to preview the compiled frontend with the local API. Static hosting alone won't run the SQLite API.

## College accounts and SMTP

Copy `.env.example` to `.env.local`. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM using a sender authorized by your mail provider. Use port 587 with STARTTLS or 465 with implicit TLS. Restart the server. Keep these values out of source control. Never use VITE_ prefixes for secrets.

The allowed email domain defaults to rajagiritech.edu.in. Set COLLEGE_DOMAIN before registration if the institution uses a different student domain. Domain membership verifies mailbox access only. Student status, department and year are self-reported. No student directory is connected.

Select Sign up, enter your college email and use the emailed code within ten minutes. Codes expire after five wrong attempts. Resend is limited to once per minute. Forgot password uses the same email challenge. Successful password reset invalidates existing sessions. Without a configured sender the server refuses to issue codes. Tests intercept the mail transport and use an isolated in-memory database.

Campus accounts and rides persist in ~/.hoppr/accounts.sqlite, separate from demo data. A new campus starts empty. Use the profile menu to log out. The application is configured for local development. Before hosting, use a production server with HTTPS, set HOPPR_SECURE=true, disable the shared demo API and review access controls, data retention and rate limits.

## 90-second presentation

Choose **Explore the demo** on the login page. Return with **Log in** in the navigation bar.

**0–15 seconds** — “Students leaving Rajagiri often pay for separate trips to the same metro station. Hoppr helps them find spare seats and agree on a contribution before leaving campus.”

**15–35 seconds** — Start as Aditya. Choose Edappally Metro and search. Open Arjun’s ₹40 ride. Show the meeting point, car, driver, available seats and contribution. Request one seat.

**35–60 seconds** — Switch to Arjun using the demo shortcut. Open the Edappally ride under My rides and approve Aditya. Point out the remaining capacity. Use the top-right profile to switch back to Aditya. Open the confirmed ride and show Share trip.

**60–80 seconds** — Choose Offer a ride. Publish a trip to Kaloor via Palarivattom. Search from RSET to Palarivattom to demonstrate matching an intermediate stop.

**80–90 seconds** — “Our next step is to connect RSET identity verification and pilot this with a small group of students.” 

For another rehearsal, cancel Aditya’s booking and the newly offered trip. The demo stores changes in hoppr.sqlite between restarts. Choose tomorrow’s sample rides for a fresh run.

## Demo boundaries

Use fictitious data only. Keep this on localhost. The shared demo API allows account switching and client-authored state. College identity, ratings and eligibility are simulated. SQLite version checks reject stale writes. The demo is independent of verified accounts. Sample departures remain searchable throughout the day for rehearsals. Stops are predefined and map positions approximate. The map uses online OpenStreetMap tiles. Notifications refresh within the app. Trip sharing sends static details. Emergency contacts are stored locally and do not trigger alerts. No payment collection, live tracking or emergency dispatch is included.

Sample portraits from Random User. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
