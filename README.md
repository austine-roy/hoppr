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

**Try both sides together** — Open [the two-person demo](http://127.0.0.1:3000/?rehearsal) on the standalone server or select **Try passenger and driver together** on the sign-in page. Passenger and driver views share a sample trip, with tabs on phones. Use the guide to request a seat, approve it, chat, start and complete the ride, then rate the driver. Restart creates a fresh sample trip. Refreshing the page keeps the current trip while the server is running. Rooms live in memory and expire after an hour of inactivity. Use fictional details only. Real GPS and email are disabled in this mode.

**Try a booking** — Request a seat in Arjun’s ride to Edappally Metro. Switch to Arjun using the shortcut, approve the request, then switch back to Aditya to see the confirmation. The [demo guide](docs/demo.md) walks through both sides of the trip.

## Accounts and privacy

| | Demo | Campus accounts |
| --- | --- | --- |
| Access | Switch between sample profiles | College email code and password |
| Data | Sample rides in `hoppr.sqlite` | Separate records in `~/.hoppr/accounts.sqlite` |
| Email delivery | No configuration required | [Configure SMTP](docs/accounts.md) before sign-up |

> [!IMPORTANT]
> This is a local MVP. Use fictitious details in the shared demo. Email verification confirms access to a college mailbox. Enrollment and ride eligibility are self-reported. Hoppr does not process payments or provide live tracking.

## Run the standalone app

After installing dependencies, run `npm run build` and then `npm start`. Open [Hoppr on this computer](http://127.0.0.1:3000). One Node process serves the frontend, SQLite API and demo. The server binds to loopback. Use `PORT` to change the port. The health check is available at `/api/health`. Rebuild and restart after source changes.

For local sign-up without mail, use `npm run local` instead. See [local test accounts](docs/accounts.md#local-sign-up-without-email). The standalone app keeps local test codes disabled.

### Trip workflow

Drivers can start a ride after confirming at least one passenger. Starting closes bookings and expires outstanding requests. Completing the trip moves it to **My rides → Completed**. Each confirmed passenger can rate the driver once. The driver profile shows the average rating.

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

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Kochi Skyline](https://commons.wikimedia.org/wiki/File:Kochi_Skyline.jpg) by Fsquares (The Ibrahims), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The sign-in page crops the photo responsively and adds a gradient overlay.

## Route preview and live tracking

Open **Ride details → View route on map**. The road route uses the driver's origin, optional stop and destination. Play the labeled simulation to preview it. The OSRM public router receives only predefined stop coordinates. Times exclude live traffic. Set `ROUTING_URL` to your own OSRM base URL for higher-volume use. OpenStreetMap tiles and road routes require network access.

For live tracking, use two separate authenticated campus accounts. The driver confirms a booking and starts the trip. Both participants open **My rides → On the way → Live tracking**. The driver selects **Share live location** and grants browser location permission. Keep the driver's tracking view visible. Closing or hiding it stops sharing. The latest fix expires after 30 seconds without an update and is never saved to the trip database. The map shows GPS readings independently of the planned path. GPS accuracy depends on the device. The map tile provider receives requests for the displayed area.

Sample profiles and local test codes only support route previews. The bundled server listens on loopback, so testing on separate physical phones requires a shared HTTPS deployment. Live tracking uses the same server process for both participants.
