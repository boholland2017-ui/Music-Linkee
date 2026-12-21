# Music Linkee v2.2

Local-first, mobile-friendly PWA. No build tools or server-side application needed. This is an unofficial personal-use prototype.

## Try the preview

Open `music-linkee-v22-preview.html` in a browser. It is a self-contained local preview, not an installed PWA. It uses browser local storage if available and does not share the hosted app's data. Cloud configuration is blank in the preview.

## Update your existing GitHub Pages app

1. On each device, export a backup from **Edit > Settings & backup > Export all my decks**. Save it outside the app. Finish the current game if possible.
2. Extract `music-linkee-v22.zip`. Open the `music-linkee-v22` folder. Upload its contents (not the enclosing folder) to the same GitHub repository root. Replace the existing application files and keep the `icons` folder. If you already configured Supabase, preserve your existing `cloud-config.js` instead of replacing it with the blank template.
3. Commit changes, then wait for GitHub Actions / Pages deployment to finish.
4. Close and reopen the existing iPhone home-screen app. Refresh Safari if needed. The service worker cache is now `music-linkee-shell-v22`. A first load may still use the old cache until the worker updates. Do not clear website data: that can delete your cards.
5. On the same origin and in the same storage context, v2.2 reads the previous `music-linkee-v21` or `music-linkee-v1` key and migrates to `music-linkee-v22`. The old keys are left intact. Custom decks, cards, edits, favourites, played flags, settings and game snapshots are retained where readable. Selected original cards keep their IDs and content; the new default uses balanced letters. Superseded default cards move to a Legacy archive; old Draft archive remains. Deleted or moved retained cards are not automatically resurrected, so an existing user's default count can be lower than 150. Fresh installations have 150 default cards and an optional 176-card legacy archive. Archives are not selected by default.
6. If migration is unavailable (for example, a different device or browser profile), import your exported JSON under Edit > Import deck. Imports create independent local decks, not replacements. Exported decks are portable card backups, not backups of active sessions, credentials or cloud memberships.

## Play

Select one or more decks, including the global Favourites smart collection, and choose 2–6 teams or No scoring. Name teams if desired. Play the four Spotify tracks in order; teams can buzz in after any song. An incorrect guess eliminates that team for the current card only. Read the clue if nobody solves it after four songs.

Tap the winning team to select it (grey highlight). Tap again to deselect or choose another team. Press Next card to confirm the award. The scoreboard animates the letter and automatically advances after about 2.2 seconds. If a trade is available or a team wins, the scoreboard stays open until you act. Continue or close advances after a confirmed award; Undo reverses the last scoring action on the current card. No team selected means skip the award and advance. End game keeps played history. Pending confirmed awards survive reload and can be continued without a second award.

The two Es are separate yellow and green slots. Three spares may be traded for a missing letter. First to all six wins. Card selection weights underrepresented and overdue needed letters. Small decks may lack letters, so combine decks or trade spares. The game deduplicates identical four-song sets, not semantically similar questions.

## Favourites and editing

Star a card during play or in a deck list. Edit > Favourites shows starred cards from every accessible deck; it references originals rather than copying them. Select Favourites alone or together with other decks in game setup. Cards included through both are played once. Back arrows return from Account & sync, Settings & backup, Import and card editing to the appropriate Edit screen.

Create decks and cards, edit, reorder, copy/move, search, export, import, rename and delete. Repeated songs are allowed; the duplicate warning is non-blocking. Original Spotify shortcuts are preserved, and changing a title/artist generates a search shortcut. Review and quality fields are not shown. Undo last deletion is available in Settings during the current app session.

## Question bank

150 default cards: the 24 selected v2.0 card IDs/content plus 126 additional or reworked cards (including the original rugby example restored from the legacy bank). New card numbers begin at 201 to avoid collisions with old numbers. There are 25 cards per letter on a fresh installation, four word-completion cards, and 600 song selections. Song repetition is intentional. The new/reworked questions are editorial drafts, not independently checked against Spotify or playtested. Some retain earlier category ideas and songs. The legacy archive is optional and includes unreviewed/rejected material.

## Cloud (optional)

See `CLOUD-SETUP.md`. Supabase code and SQL are included, but the cloud is not live until configured. Private/collaborative decks, invitation codes, independent copies and account favourites on default/connected decks are supported by the integration. Local-only decks and guest favourites stay on the device until connected; first sign-in can seed guest default favourites if the server has no value. Scores and played history remain device-local. Sync runs about every 15 seconds while online/open, on focus/reconnect or manually. Conflicting deck snapshots are preserved in recovery copies, not automatically merged. The cloud cache and tokens are stored locally, not encrypted. Use trusted devices.

## Local development and testing

From the extracted folder run `python3 -m http.server 8000` (Windows: `py -m http.server 8000`), then open http://localhost:8000. PWA installation needs HTTPS or localhost. Spotify and cloud need internet; offline gameplay works after caching.

Run `node --test tests/*.test.cjs` with Node.js 20+. The tests cover deck structure, migration, scoring, automatic advancement, reload, favourites, back navigation, trading, letter balancing, editing and mocked cloud operations. DOM smoke tests are not a physical browser/iPhone test. Live Supabase and offline installation acceptance tests are still required.
