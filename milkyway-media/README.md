# Digital Valley Milky Way — Media Studio V0.1

This is the first Vercel-hosted control-room scaffold for the Digital Valley Milky Way YouTube workflow.

## Current state
- Channel identity configured: https://www.youtube.com/@DigitalValleyMilkyWay
- First introduction narration included in the studio.
- Automatic publishing policy recorded.
- First upload target: PRIVATE.
- No upload has been attempted. Google OAuth and persistent token storage are not yet configured.
- This release is a setup/control-room scaffold, not a complete video renderer or YouTube uploader.

## Required integrations before upload
1. Google Cloud project with YouTube Data API v3 enabled.
2. OAuth 2.0 Web application client.
3. Authorized redirect URI for the production Vercel domain and preview domain.
4. Encrypted Vercel variables: YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REDIRECT_URI, MEDIA_TOKEN_ENCRYPTION_KEY, and a restricted MEDIA_ADMIN_TOKEN.
5. A persistent encrypted refresh-token store (recommended: Supabase table with service-role access limited to server functions; do not expose service-role credentials).
6. AI narration and video-rendering provider credentials. The existing ELEVENLABS_API_KEY is not confirmed usable by this workflow until tested from a protected server function.

## Upload behaviour
- First integration test must use YouTube videos.insert with status.privacyStatus = "private".
- Confirm processingDetails and video ID before considering the test successful.
- Automatic public publishing must be enabled only after private test succeeds and the content policy/rights checks pass.
- Do not automate comments, subscriptions, views, likes, or unsolicited messages.

## First production
Title: Welcome to Digital Valley | A Universe of Possibilities
Channel: @DigitalValleyMilkyWay
Target duration: 90 seconds
Format: 16:9, 1920x1080 or 3840x2160
Narration: English, AI-generated, neutral cinematic documentary delivery
Initial upload visibility: private

## References
- YouTube Data API: https://developers.google.com/youtube/v3
- Upload guide: https://developers.google.com/youtube/v3/guides/uploading_a_video
- OAuth 2.0: https://developers.google.com/identity/protocols/oauth2
