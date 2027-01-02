# Digital Valley Connect — Video CV Builder

This is a private, no-payment production preview accessible from the Connect landing page and signed-in navigation at `/connect/video-cv/`. It includes a configured-off private talking-avatar integration, but is not the paid AI-avatar product. Do not market a talking portrait, AI-generated 4K video, public profile publication, or successful checkout as available until they are implemented and verified.

## Working preview
- Upload PDF (PDF.js 4.10.38 locally hosted Apache-2.0 module; CV bytes processed locally; paste fallback), DOCX (local bounded ZIP extraction), TXT, and a JPEG/PNG/WebP portrait.
- Extract and review professional fields; template-based introduction draft, user edits and explicit rights/accuracy approval.
- Three visual templates, a 30-second animated portrait storyboard with captions, optional device-local speech preview, and a silent 1280×720 clip export on compatible MediaRecorder browsers. The preview is not an animated talking face, and narration is not included in the exported clip.
- Download approved script. Nothing is saved to the user's device unless they download it, and nothing is uploaded to Connect in the layout preview. A reload clears the source draft; an approved pilot job receipt is retained in session storage for the signed-in member. Account login is not required for this private preview.

## Commercial release gates (not yet enabled)
1. Add authenticated server-side creation of a private render job with a member-owned, short-lived upload URL. Validate content MIME and dimensions; verify explicit consent for third-party processing; never publish the source résumé by default.
2. Implement an approved paid checkout provider with server-validated fixed amount of **3000 USD cents**, currency `usd`, a unique idempotency key, and signed webhook confirmation. No charge or generation on a client claim that payment succeeded; define refund/retry workflows.
3. Integrate a contracted portrait animation and narration provider that accepts the member-approved script, then compose the video to a 30-second 3840×2160 MP4. Verify real lip sync, visual identity, native vs upscaled resolution, duration, voice and caption accuracy, commercial rights, and final assets before exposing paid checkout. No imitation/voice cloning without explicit permission.
4. Store private render output and original CV in protected member storage. Separate per-member permissions for video publication, downloadable CV publication, and Connect directory listing. Add withdrawal/deletion and privacy controls, moderated member discovery, and audit trails. Only link downloadable PDFs when the owner explicitly approves.
5. Exercise end-to-end with test-mode checkout, provider failure, duplicate webhooks, cross-account access, publication/unpublication, mobile browsers, and real video asset inspection. Confirm rendering costs and lending no implication that quality is native 4K unless verified.

No configured API keys, migrations, public bucket permissions, or payment processing are part of this release. This keeps the existing Digital Valley Connect services unchanged and avoids accepting payment for a service that cannot yet deliver the promised quality.


## Real talking-avatar integration (private operator pilot)

The production service now contains an actual HeyGen v3 API adapter, not a simulated renderer. It uploads the approved portrait (JPEG recompressed in the browser), selects a public synthetic voice, and sends a first-person script to `POST /v3/videos` as an arbitrary image using the explicit Avatar IV engine. It polls `GET /v3/videos/{video_id}` using a signed, owner-bound receipt. The input is a photo and script, so the generated output is meant to show the person speaking; the separate canvas layout is only a preview. Final customer checkout is still disabled.

### Configure securely on Vercel (never commit these values)

- `CONNECT_CV_HEYGEN_API_KEY`: a scoped funded API key with permission to read public voices, upload assets, create videos and read statuses. Configure via the project environment settings, not chat or source code.
- `CONNECT_CV_JOB_SECRET`: independent random secret of at least 32 characters, for signing receipts and idempotency keys.
- `CONNECT_CV_PILOT_EMAILS`: comma-separated explicitly approved, verified existing Connect member emails.
- `CONNECT_CV_PILOT_RUN_ID`: an operator-controlled unique identifier, 8–64 letters/numbers/underscore/hyphen. Changing it permits one new paid pilot render per allowlisted member.
- `CONNECT_CV_PILOT_UNTIL`: an ISO-8601 UTC cutoff at most 23 hours ahead. The operator should open only a brief authorized pilot window; expired or misconfigured windows deny all new rendering. Same-user requests within the window use the same provider idempotency key. Provider idempotency lasts 24 hours.
- `CONNECT_CV_RENDER_ENABLED=on`: explicit paid-provider kill switch; leave absent/off until funded and approved. The existing site-wide `DV_PAID_AI` guard remains unchanged.
- Optional: `CONNECT_CV_SCRIPT_API_KEY` and `CONNECT_CV_SCRIPT_MODEL` (an available OpenAI chat-completions model) enable AI script polishing, with separate member approval. No raw CV or image is sent to the writing endpoint, only confirmed facts.

The current photo-avatar pipeline requests enhanced 3840×2160 MP4, not native 4K portrait detail. Provider output may differ. Inspect actual video metadata, audition voice/lip sync, verify likeness, and approve the candidate's script before declaring a commercial-quality asset. The app flags duration outside 27–33 seconds and dimensions other than 3840×2160. It does not claim automated verification of lip sync or native 4K.

Reference contracts: https://developers.heygen.com/docs/reference/create-video, https://developers.heygen.com/docs/reference/get-video, https://developers.heygen.com/docs/reference/list-audio-voices, https://developers.heygen.com/docs/reference/upload-asset. Pricing subject to change: https://help.heygen.com/en/articles/10060327-heygen-api-pricing-credits-explained.

Run the no-network mock contract tests: `node scripts/check-connect-video-cv.cjs`. These verify paid-off behavior, consent, authentication, input bounds, public voice choice, provider payload, retry idempotency and signed receipt ownership. They do not validate the actual provider's output. No live paid rendering has been performed; a funded key is necessary for a real test. Provider uploads/results are retained according to its policies; before public launch implement durable private storage, asset deletion, retention, review, a transactional paid checkout and profile publishing. In the pilot, receipts are scoped to the signed-in member in browser session storage.
