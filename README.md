# Genre Clash — Secret Draw

A shared music-party genre draw. Every participant enters a name and gets one genre. A genre is removed from the pool for everyone after it is drawn. Re-entering the same name returns the same result rather than drawing again.

## Included genres
Gothic Rock, Country, Disco, Emo, Hip-Hop, Classical, R&B, Punk, Glam Rock, Jazz, Grunge, Heavy Metal, Synthwave, Reggae, Funk.

## Run locally
Requires Node.js 20+.

```bash
npm install
npm start
```
Open `http://localhost:3000`.

## Deploy for the whole group (Railway)
1. Create a GitHub repository and upload the contents of this folder.
2. In Railway, create a project from that GitHub repository.
3. Add a persistent volume mounted at `/app/data`.
4. Set the environment variable `DATA_DIR=/app/data`.
5. Deploy. Share the public Railway URL with the group.

The persistent volume is important: it keeps drawn genres reserved if the service restarts. Use one running app instance so simultaneous draws share one state file.

## Privacy note
The result is returned only to the browser that submitted the name. The server stores participant names and their assigned genres to enforce one draw per name and prevent repeats. Anyone with server access can inspect that data; do not use sensitive personal information as a name.
