# hanabi

simple twitch overlay using twurple & sveltekit

currently, it handles:

- live chat over SSE
- event alerts (follows, subs, raids, cheers, polls, predictions, hype train)
- twitch badge image proxying
- betterttv & 7tv inline emotes in chat
- editable stream title/category for the overlay scene

## quick start

1. install deps

```sh
npm install
```

2. create env file

```sh
cp .env.example .env
```

Then fill these values:

```env
TWITCH_CLIENT_ID=...
TWITCH_CLIENT_SECRET=...
TWITCH_REDIRECT_URI=http://localhost:5173/auth/twitch/callback
```

3. run dev server

```sh
npm run dev
```

4. open the control panel

Open `http://localhost:5173/`.

5. connect Twitch account

Open `http://localhost:5173/auth/twitch` and finish OAuth once.

Tokens are stored at `data/tokens.json`.

## important routes

- `/overlay` - main overlay scene
- `/overlay?theme=dark` - dark variant
- `/` - local control panel (connection status + overlay title editor)
- `/auth/twitch` - start OAuth flow
- `/api/events` - SSE stream used by overlay
- `/api/overlay/title` - read/update overlay title data

## scripts

```sh
npm run dev
npm run check
npm run lint
npm run build
npm run preview
```

## notes

- BTTV/7TV emote lists are cached server-side and refreshed periodically.
- If your emote set changed and you do not see it yet, restart the app.
- `FuseAvatar` in the overlay expects a local service at `http://localhost:9090`. (If you do not need the avatar, click the section in the UI to hide it.)
