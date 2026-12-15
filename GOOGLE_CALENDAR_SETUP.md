# Google Calendar • The Habitat

The calendar backend uses separate consent per Habitat owner and slot (Personal / Team). Read-only Google Calendar list and events scopes; no Google event mutations. Refresh credentials are encrypted with per-connection AES-GCM associated data and may only be accessed via the Edge Function's service role. The auth callback uses single-use, expiring state and PKCE. The existing sign-in is not changed.

## Google Cloud console (manual setup)
1. Create or select a Google Cloud project under your control, enable Google Calendar API.
2. Configure OAuth consent screen and audience. If using an external app in Testing, add the two authorized Google accounts as test users; Google may expire testing refresh tokens after seven days. Review Google's publishing/verification requirements before using in production.
3. Create OAuth client ID, Web application. Authorized redirect URI: `https://eeliekmwsktfoesuquwv.supabase.co/functions/v1/habitat-calendar`. This is a server-side authorization-code flow; do not paste a client secret in the GitHub repository or ChatGPT. If Google requires an authorized domain or verified app branding, complete that in Google Cloud.
4. In Supabase Edge Functions Secrets set `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET`, and `GOOGLE_CALENDAR_TOKEN_KEY` (32 random bytes encoded base64; generate locally with a secure password manager or `openssl rand -base64 32`). Keep the key stable and private; rotation requires reconnecting accounts.
5. In The Habitat > Pulse > Calendar > Calendar connections, connect Personal and Team separately. Choose the actual intended account on Google's consent screen. Team defaults to the calendar named Team Events; Personal defaults to primary and Google-selected visible calendars, up to eight. Change selection in the connection UI.
6. Verify that both account labels and events are correct. Disconnect revokes the refresh permission where accepted by Google and removes the locally stored credential.

## Current limitations
- On-demand read-only month/agenda reads. No cron, calendar-based push reminders or calendar event mutations are implemented in this batch.
- Calendar event data is not persisted; reload after reconnecting or changing selections. Production view displays Team only alongside local call sheets. Account access and provider config are required for end-to-end tests.
- Response limits may report partial results; Google event descriptions/attendees/locations are not retrieved.
- OAuth secrets are not configured by this commit. Until they are configured, the UI indicates setup required.
