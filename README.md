# The Midnight Mystery

A solo or two-player, five-chapter mystery at Blackwood Manor. The server owns the case, both seats, inventories, interviews, board, locks, scoring and ending. The solution and tests contain spoilers. The browser receives only the current detective’s view.

## Run locally

Use Node 24 and npm. From this directory run

```sh
npm ci
npm run build
npm start
```

Open http://localhost:5173. For hot reload during development, stop the production process first and run `npm run dev`. Use production for playing with others.

Choose **Play Solo** for a scripted partner. Read both reports in Evidence, collect exhibits directly onto the Board and use Notes to track theories. You alone file the verdict. Bookmark the case URL to resume.

## Two-player mode

Create an investigation, pick a portrait, enter your detective name or nickname and optionally personalize the invitation. Send the link to a friend or have them use Join Investigation and the six-character code. Use separate devices or browser profiles for privacy. For testing, you can open the invitation in a second tab. The host and guest have distinct saved seats. Bookmark each detective’s own case URL to resume.

For Wi-Fi play, open the host’s LAN URL on both devices, for example http://192.168.1.2:5173. Allow incoming connections for Node on the trusted local network. Set PUBLIC_URL to this address if creating invitations from localhost. A guest network with client isolation can prevent connections. Keep the host awake and the process running.

The case starts when both seats are filled. Open Evidence and share each confidential report. Search independently and compare findings. A check on the map means the team found every available object there. You can revisit an object for your own copy. Select two board cards to connect them, or select the same pair again to remove a thread. The briefing lists required tasks. Other discoveries earn points. Both detectives must submit independent, irreversible verdicts.

Bookmark the case URL after joining. Refresh or reopen it in the same browser and origin to resume. Seat tokens live in browser local storage. Clearing that storage loses the seat. The server retains cases and the most recent 200 messages per room until an operator removes them. Avoid sensitive personal details. The 30–45 minute duration is a design target. Time continues during disconnects, with a small score penalty after 45 minutes.

## Configuration

Both npm start and npm run dev load .env automatically. Exported variables take priority. Keep credentials in the ignored .env file or the hosting provider’s secret settings.

### MongoDB Atlas

1. In your Atlas project, select the intended cluster. Give a dedicated database user readWrite access to midnight_mystery and allow the game server’s outbound IP in the project network access list.
2. Open Connect → Drivers → Node.js and copy the connection string into MONGODB_URI in .env. Fill in the database credentials locally, percent-encoding reserved characters. Never send the URI in chat or expose it through a VITE_ variable.
3. Set MONGODB_DB to the desired database (default midnight_mystery). Restart with `npm start`. Look for “Case storage: MongoDB” and create a room to check write access. Each room is one document in the cases collection keyed by room code.
4. An explicit MongoDB URI takes priority over DATABASE_URL. If the connection fails the server stops. To return to the original cases, unset MONGODB_URI and restart with the original storage settings. Changing providers does not copy cases.

### Other settings

- PORT defaults to 5173. The service listens on all interfaces.
- PUBLIC_URL optionally sets the invitation origin, including scheme and port, without a trailing slash. Otherwise the browser origin is used.
- DATA_DIR defaults to ./.cases for embedded PostgreSQL via PGlite. Only one process may use that directory. Keep it on durable storage.
- DATABASE_URL selects external PostgreSQL instead. Use a private connection or verified TLS and an account able to create and read/write the cases table. The server creates the table on startup. Changing database targets does not migrate existing data.

## Deploy for remote friends

Use a long-running Node web service with HTTPS and WebSocket support. Set the service root to midnight if deploying the parent repository. Install and build with `npm ci && npm run build`, then start with `npm start`. Set either MONGODB_URI or DATABASE_URL, plus PUBLIC_URL for the deployed service, and use the assigned PORT. Run **one replica**. The action queue and presence registry are process-local. Keep the service awake during play. Forward HTTP polling and WebSocket upgrades at /socket.io/ with an idle timeout above 60 seconds. Serve the app at the origin root. Only dist should be publicly readable. Never expose server source, .env or .cases.

Open the HTTPS URL in two independent browser profiles. Create a room, join via invitation, share both reports and reload one window. Verify the partner returns online. Back up the database and define a retention period for completed cases. For public operation add edge rate limits on room creation and joins. The room code is a bearer invitation, and the service is intended for private groups.

## Tests

```sh
npm test
TEST_URL=http://localhost:5173 npm test
```

The first command runs the engine tests. The second also runs a live two-client case against a running server, creating a persistent test room. Use a test database for repeat runs. The suite covers redaction, invalid actions, hint accounting, reconnection, sharing, chat, chapter progression, board links, both votes and alternate endings. The production build type-checks the server and client before bundling.

Run `npm run test:mongo` for an isolated MongoDB persistence check and full multiplayer test. It downloads a local MongoDB binary on first use and does not use your Atlas credentials.


### Live Vercel test

Run `HOSTED_TEST_URL=https://the-midnight-mystery-mu.vercel.app node --env-file=.env --import tsx --test server/hosted.test.ts` with the matching Atlas environment. This exercises the public WebSocket endpoint through all five chapters with two clients, a reconnect, concurrent chat, third-seat rejection, privacy checks, one hint and both verdicts. It creates a real test case and removes it using the room code and a unique test marker. Run `TEST_VERCEL=1 npm run test:mongo` for the local Vercel handler test.

## The lost letters

New investigations begin each chapter with a shared illustrated scene. Each detective reads independently, can chat, and commits one private choice. The server only reveals both lines after the second response. A reconnect restores a pending choice. Select Our story from the investigation to revisit the consequences. A full trust meter is optional. Both detectives must explicitly opt in to a kiss. Choices influence the available garden evidence, the fate of the mill inquiry, and six relationship epilogues alongside the four original murder verdict outcomes. Previously started games continue with their original briefings.

Use the sound control to start or pause the score. The public assets are served from the site itself. The original Sound files stay outside deployment in .sound.

The live test above plays the romance route by default. Prefix the command with TEST_ROUTE=partners to test the professional path and conditional evidence. Both runs create and clean up a dedicated case.
