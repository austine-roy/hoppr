# 90-second walkthrough

[Start Hoppr locally](../README.md#quick-start), then choose **Explore the demo** on the login page. Return with **Log in** in the navigation bar.

**0–15 seconds** — “Students leaving Rajagiri often pay for separate trips to the same metro station. Hoppr helps them find spare seats and agree on a contribution before leaving campus.”

**15–35 seconds** — Start as Aditya. Choose Edappally Metro and search. Open Arjun’s ₹40 ride. Show the meeting point, car, driver, available seats and contribution. Request one seat.

**35–60 seconds** — Switch to Arjun using the demo shortcut. Open the Edappally ride under My rides and approve Aditya. Point out the remaining capacity. Use the top-right profile to switch back to Aditya. Open the confirmed ride and show Share trip.

**60–80 seconds** — Choose Offer a ride. Publish a trip to Kaloor via Palarivattom. Search from RSET to Palarivattom to demonstrate matching an intermediate stop.

**80–90 seconds** — “Our next step is to connect RSET identity verification and pilot this with a small group of students.”

For another rehearsal, cancel Aditya’s booking and the newly offered trip. The demo stores changes in hoppr.sqlite between restarts. Choose tomorrow’s sample rides for a fresh run.

## Demo boundaries

Use fictitious data only. Keep this on localhost. The shared demo API allows account switching and client-authored state. College identity, ratings and eligibility are simulated. SQLite version checks reject stale writes. The demo is independent of verified accounts. Sample departures remain searchable throughout the day for rehearsals. Stops are predefined and map positions approximate. The map uses online OpenStreetMap tiles. Notifications refresh within the app. Trip sharing sends static details. Emergency contacts are stored locally and do not trigger alerts. No payment collection, live tracking or emergency dispatch is included.
