<div align="center">
  <h1>hoppr.</h1>
  <strong>Your route. Your people. Your ride.</strong>
  <p>Campus ride sharing for Rajagiri School of Engineering &amp; Technology, Kochi</p>
  <p>
    <a href="#quick-start">Quick start</a> ·
    <a href="docs/demo.md">90-second demo</a> ·
    <a href="docs/accounts.md">Email setup</a> ·
    <a href="#development">Development</a>
  </p>
</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dark.jpg">
  <img alt="Hoppr showing departures from RSET Campus, seat availability, suggested contributions and a map of Kochi" src="docs/images/light.jpg" width="100%">
</picture>

## How Hoppr works

A student heading to Edappally Metro can take someone going to Kakkanad along the way. Hoppr matches both destinations against the same ride when the driver lists Kakkanad as a stop.

| Stage | What students can do |
| --- | --- |
| Find a ride | Search by destination or intermediate stop. Filter by departure time, seats, contribution and women-only preference. |
| Offer a ride | Choose a pickup point, route, vehicle and available seats. Set a voluntary contribution per seat. |
| Confirm seats | Request seats, review passengers and track approvals in **My rides**. |
| Coordinate | Chat with confirmed riders, share trip details and add a departure reminder to a calendar. |

## Quick start

Use Node.js 26 and npm. Google Chrome is required for the automated browser tests.

```sh
git clone https://github.com/austine-roy/hoppr.git
cd hoppr
npm ci
npm run dev
```

Open the local URL printed by Vite and select **Explore the demo**. Sample accounts and rides are ready to use without email credentials.

**Try a booking** — Request a seat in Arjun’s ride to Edappally Metro. Switch to Arjun using the shortcut, approve the request, then switch back to Aditya to see the confirmation. The [demo guide](docs/demo.md) walks through both sides of the trip.

## Accounts and privacy

| | Demo | Campus accounts |
| --- | --- | --- |
| Access | Switch between sample profiles | College email code and password |
| Data | Sample rides in `hoppr.sqlite` | Separate records in `~/.hoppr/accounts.sqlite` |
| Email delivery | No configuration required | [Configure SMTP](docs/accounts.md) before sign-up |

> [!IMPORTANT]
> This is a local MVP. Use fictitious details in the shared demo. Email verification confirms access to a college mailbox. Enrollment and ride eligibility are self-reported. Hoppr does not process payments or provide live tracking.

## Development

The React interface uses Leaflet and OpenStreetMap. A Node.js API runs alongside Vite and stores data in SQLite. Serve the API with the frontend because static hosting alone cannot handle authentication or bookings.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local app and API |
| `npm test` | Run Playwright checks for authentication, booking, chat and concurrent updates with isolated databases |
| `npm run build` | Build the frontend in `dist/` |
| `npm run preview` | Preview the compiled app with the local API |

## Team

**Team 13 · v0id** — Austine Roy, Jovit Jerry, Yash Raj and Nikhil P John

Rajagiri School of Engineering & Technology · Kakkanad, Kochi

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · Sample portraits from [Random User](https://randomuser.me/)
