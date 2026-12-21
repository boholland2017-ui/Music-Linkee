# Music Linkee v2.0

A standalone, unofficial family music quiz PWA. Four songs, one connection. The quizmaster plays songs using Spotify and uses the cards to adjudicate guesses.

## What's new

- Three bottom navigation items: Home, Play, Edit. The Edit hub includes card creation, review, search, filtering and Settings.
- Simplified game setup, collapsible game/card options, restyled native select fields and a dedicated End game action.
- 200 starter cards: 40 original pilot cards plus 160 new draft cards. The 32 provisionally approved pilot cards and 160 pending cards are playable by default; eight pilot cards marked for revision are excluded. For approved-only play, expand Game options and uncheck Include new, unreviewed cards.
- Paginated card browsing (24 at a time), editable cards, review statuses, favourites, duplicate song warnings, played history, and JSON backups.
- Existing v1 local data on the same web origin is migrated once, adding the new expansion cards without overwriting existing cards or custom edits.

The 160 new cards are generated drafts, not independently verified against Spotify or playtested. Difficulty is estimated. The new cards contain approximately 76% title-based clues and 24% artist-based clues. Exact normalized title/artist duplicates are absent from the supplied deck; alternate recordings and artist credit variations may still occur. Spotify links are search shortcuts unless you supply a verified track URL.

## Quick preview

Open the separate `music-linkee-v2-preview.html` file in a browser. It contains the same application and deck in a single file, with no service worker. Browser support for storage on file URLs varies. Use the hosted PWA for regular play.

## Run locally

Extract the ZIP and open a terminal in the folder containing `index.html`. Run one of:

```sh
python3 -m http.server 8000
```

Windows (if Python is installed): `py -m http.server 8000`.

Open `http://localhost:8000` in your browser. The service worker is enabled on localhost and HTTPS. No npm install or build step is required.

## Install on iPhone using GitHub Pages

1. Create a GitHub account and a new public repository (e.g. `music-linkee`). A public repository exposes the question bank and answers, so do not use it for private content.
2. Extract the ZIP. Upload the **contents** of the `music-linkee-v2` folder, not the outer folder itself. The repository root should contain `index.html`, `app.js`, `core.js`, `deck.js`, `styles.css`, `manifest.webmanifest`, `sw.js` and the `icons/` directory. `starter-deck.json`, `README.md` and `tests/` are optional for hosting.
3. In repository Settings > Pages, select Deploy from a branch, then main and /(root), and save. Wait for the published HTTPS URL. Open it in Safari on your iPhone.
4. In Safari, tap Share (or the menu containing Share), then Add to Home Screen. If offered, enable Open as Web App. Tap Add.
5. Open the new home-screen icon while online so the service worker can cache the app. Test it with airplane mode after loading. Spotify playback/search requires internet.

You can also host the same static files on any HTTPS static host. Do not upload your personal backup JSON to a public repository.

## Using the app

- **Home:** Start or resume a game, view counts, or open the Edit hub.
- **Play:** Start a shuffled game immediately or open Game options for difficulty, category, favourites, played history and pending-card inclusion. During play, use Spotify shortcuts, Previous, Mark played & next, or End game. Ending a game keeps previously marked played cards; the current card is not automatically marked. Extra controls are under Card options.
- **Edit:** New card creates a question; All cards and To review browse the deck. Use Search and Filters to narrow the list. Open a card to review, approve, reject, favourite, edit or delete it. Revision/rejected cards are excluded from play. Settings contains backups, display options, install guidance and history reset.

## Upgrade or transfer your own cards

If replacing v1 at the same HTTPS origin, export a backup first. The v2 app automatically merges the 160 expansion IDs into the existing saved deck once. Existing pilot edits and custom cards are retained. Refresh after the service worker update if the old interface is still shown.

If moving from the local preview to a hosted app or a different device, browser storage does not automatically transfer. Export a backup from the old app. In v2, open Edit > Settings, choose Replace entire deck, and import that backup. Then choose Restore missing starter cards to add the expansion. This preserves your edited cards with matching IDs. Export a fresh backup after restoring. If you have no custom changes, just use the built-in 200-card deck; no import is required.

The optional `music-linkee-expansion-160.json` contains only the new cards. Import with Add new cards to expand an existing deck without replacing matching IDs. The full `starter-deck.json` contains all 200 cards. Import/export uses local JSON files; no account or server is needed.

## Source files

- `index.html`: application shell and navigation
- `styles.css`: responsive UI and card styles
- `app.js`: application state, screens and event handlers
- `core.js`: deck validation, filtering, shuffle and duplicate detection
- `deck.js`: bundled starter cards, loaded on first run
- `starter-deck.json`: portable full starter deck
- `manifest.webmanifest`, `sw.js`, `icons/`: PWA installation and offline caching
- `tests/`: Node unit tests and simulated UI event tests

Run tests with Node.js 18 or later: `node --test tests/*.cjs`.

## Limitations

The application stores data locally, not in a cloud database. Export backups regularly. The preview is not installable. The full PWA requires HTTPS (or localhost). Native iOS select pickers are rendered by iOS; their closed fields are styled, but their expanded native appearance is controlled by the OS. No integrated Spotify playback, login, or multiplayer buzzer is included. Automated tests do not substitute for a physical iPhone or Safari layout/offline test.
