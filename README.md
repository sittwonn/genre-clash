# Genre Clash — Secret Draw

A shared music-party genre draw. Every participant enters a name and gets one genre. A genre is removed from the pool for everyone after it is drawn. Re-entering the same name returns the same result rather than drawing again.

## Included genres

Gothic Rock, Country, Disco, Emo, Hip-Hop, Classical, R&B, Punk, Glam Rock, Jazz, Grunge, Heavy Metal, Synthwave, Reggae, Funk.

## Persistent storage

The deployed app uses Upstash Redis through its HTTPS REST API. The draw operation is atomic, so simultaneous requests cannot receive the same remaining genre. The Redis credentials must stay on the server and must never be added to frontend files or committed to GitHub.

Required environment variables:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

For local development without these variables, the app uses a local JSON file in `data/state.json`.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm start
```

Open `http://localhost:3000`.

## Deploy on Render

1. Create a free Redis database at Upstash.
2. In its REST connection details, copy the HTTPS REST URL and the Standard REST Token.
3. In the Render Web Service, add the two environment variables above. Keep the token private.
4. Set the Render Health Check Path to `/healthz`.
5. Keep the Docker build context as `.` and Dockerfile path as `./Dockerfile`.
6. Deploy the service and wait for the live status.

Render Free web services use an ephemeral local filesystem, so the app does not rely on local files when deployed. Upstash Free currently includes 250 MB of data and 500,000 commands per month. Free Upstash databases that receive no requests for about 30 days can be deleted after warning emails, so export/keep the event data elsewhere if you need it long-term.

## Privacy note

The server stores participant names and assigned genres to enforce one draw per name and prevent repeats. The result is returned only to the browser that submitted the name; there is no public endpoint listing the assignments. Anyone with access to the Upstash database or hosting environment can inspect the stored data. Participants should use first names or nicknames, not sensitive personal information.
