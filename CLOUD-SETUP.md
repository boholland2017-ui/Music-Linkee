# Enable cloud accounts and deck sharing

Cloud is optional. The app runs locally without these steps. This integration has been tested with mocked requests, not against a provisioned Supabase project. Do not use it for a public launch until the live acceptance checks below pass.

## 1. Create a Supabase project

Create a project at https://supabase.com/dashboard. Use a new project for this app. Keep your database password and secret/service-role keys private. In the project's SQL Editor, create a new query, paste the entire contents of `supabase.sql`, and run it. It creates four tables and a restricted set of RPC functions. Row-level security is enabled and direct access to the tables is revoked from client roles. The RPCs check the authenticated user and deck role. The SQL is designed for a new project; back up before applying changes to an existing database.

## 2. Configure authentication

Enable email/password authentication in Authentication > Providers (or the equivalent email sign-in settings). Set the Site URL in Authentication > URL Configuration to your existing GitHub Pages app URL, including the repository path and trailing slash. Add the same URL to allowed redirect URLs if necessary. Keep email confirmation enabled for public use. The app asks the user to confirm email then sign in with their password; it does not process magic-link callbacks. Supabase's built-in email service may have rate limits or recipient restrictions; configure a suitable SMTP provider if you need to invite more users. No admin credentials are needed in the app.

## 3. Set public client configuration

Find your Project URL and **publishable key** (or legacy `anon` public key) in the project's Connect/API settings. Edit `cloud-config.js`:

```js
window.LINKEE_CLOUD = {
  url: 'https://YOUR-PROJECT-REF.supabase.co',
  key: 'sb_publishable_YOUR_PUBLIC_KEY'
};
```

Never put a database password, `service_role` key, or `sb_secret_` key into GitHub or the browser. The publishable/anon key is intended for client use; security depends on the SQL permission checks. The app rejects secret keys and legacy JWTs that are not anon keys. Upload the updated `cloud-config.js` to the same GitHub Pages repository and wait for deployment. Close and reopen the installed app. The service worker fetches this configuration network-first when online. The standalone preview intentionally has blank config.

## 4. Connect decks and share

- Home > Account & cloud setup. Create an account, confirm email if required, then sign in. Use the same account on your other device.
- Edit > My decks > open a personal deck > Share / settings > Enable cloud sync. Existing local cards are uploaded as a private deck (or collaborative if you chose that mode). The default starter deck stays local; duplicate it to upload an independent copy.
- Make collaborative enables invitations for editors or viewers. Editors can add, change and remove cards; viewers can play only. Only owners can rename, change visibility, create/revoke codes or delete the shared deck. Converting back to private removes other members and all codes when synced.
- Create contributor code or viewer code. The owner can see the most recently issued unexpired code. Codes expire after seven days; revoke all codes to prevent further joins. Existing members retain access until they leave or the deck becomes private. Codes are bearer invitations: share them only with intended recipients.
- On another account, Edit > Import deck > Join with a code. A contributor/viewer joins the same deck. A copy code creates a separate private cloud deck owned by the recipient. File export also creates an independent copy when imported.
- Sync runs about every 15 seconds while the app is open and online, on focus/reconnect, and through Sync now. It is not instant realtime push. If two devices edit the same deck snapshot before syncing, the app keeps the losing local snapshot as a conflict copy and loads the latest server version. Review and move the desired cards manually. A concurrent write detected by the server is retried on the next sync. No edits are silently merged. Avoid editing the same deck simultaneously for now.

## 5. Live acceptance checks (before relying on cloud)

Use two accounts and two devices or separate browser profiles. Start with disposable decks.

1. Create a private deck on account A, add a card, enable sync, then sign in as A on the second device. Confirm it appears and edits propagate after Sync now.
2. Sign in as B. Confirm A's private deck is not listed. Share a copy code from A; B imports and edits it. Confirm A's original is unchanged.
3. Make A's deck collaborative and issue an editor code. B joins and adds a card. Confirm A receives it. Test viewer code with a third account or separate disposable deck; viewer cannot edit.
4. Revoke codes and verify new joins fail. Convert the deck private and verify B loses access after syncing. Offline cached copies cannot be remotely erased from a device that is offline.
5. Make conflicting edits offline on both devices, reconnect and sync. Confirm the app preserves a conflict copy. Test sign out, reload, sign back in and sync.
6. Test on iPhone home-screen app: offline card playback UI (Spotify itself needs connectivity), reconnect, resume game, award/trade, import/export. Test with Reduce Motion enabled.
7. Star a default card and a connected-deck card on account A, sync, and check both appear in Favourites on the second device. Remove a star and sync again. Verify account B has its own favourites.
8. For a public release, have the SQL access controls, authentication, rate limits, storage quotas, privacy notice and account/deck deletion flows reviewed. This is a family-use prototype, not a production security audit.

## Implementation notes

`ml_decks` stores versioned deck snapshots; `ml_members` stores editor/viewer roles; `ml_invites` stores high-entropy expiring invitation codes. All reads and writes go through authenticated `ml_*` RPCs. `ml_update` uses a version check and row lock to reject stale writes. No service-role key is used. Cloud authentication tokens and cached decks are stored in local browser storage; not encrypted. Cloud account access is separate from local guest data. Session scores and played flags remain local. Account favourites for default and cloud-connected decks sync privately via `ml_user_favourites` and `ml_favourites`. Guest/local-only deck favourites stay local until connected. Cloud sync does not run while the app is closed. Supabase project limits, uptime and pricing depend on the plan; check the dashboard. No cloud project has been provisioned or deployed by this package.
