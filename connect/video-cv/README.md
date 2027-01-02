# Digital Valley Connect — Video CV Builder

This is a private, no-payment production preview accessible from the Connect landing page and signed-in navigation at `/connect/video-cv/`. It is not the paid AI-avatar product. Do not market a talking portrait, AI-generated 4K video, public profile publication, or successful checkout as available until they are implemented and verified.

## Working preview
- Upload PDF (PDF.js 4.10.38 locally hosted Apache-2.0 module; CV bytes processed locally; paste fallback), DOCX (local bounded ZIP extraction), TXT, and a JPEG/PNG/WebP portrait.
- Extract and review professional fields; template-based introduction draft, user edits and explicit rights/accuracy approval.
- Three visual templates, a 30-second animated portrait storyboard with captions, optional device-local speech preview, and a silent 1280×720 clip export on compatible MediaRecorder browsers. The preview is not an animated talking face, and narration is not included in the exported clip.
- Download approved script. Nothing is saved to the user's device unless they download it, and nothing is uploaded to Connect. A reload clears the draft. Account login is not required for this private preview.

## Commercial release gates (not yet enabled)
1. Add authenticated server-side creation of a private render job with a member-owned, short-lived upload URL. Validate content MIME and dimensions; verify explicit consent for third-party processing; never publish the source résumé by default.
2. Implement an approved paid checkout provider with server-validated fixed amount of **3000 USD cents**, currency `usd`, a unique idempotency key, and signed webhook confirmation. No charge or generation on a client claim that payment succeeded; define refund/retry workflows.
3. Integrate a contracted portrait animation and narration provider that accepts the member-approved script, then compose the video to a 30-second 3840×2160 MP4. Verify real lip sync, visual identity, native vs upscaled resolution, duration, voice and caption accuracy, commercial rights, and final assets before exposing paid checkout. No imitation/voice cloning without explicit permission.
4. Store private render output and original CV in protected member storage. Separate per-member permissions for video publication, downloadable CV publication, and Connect directory listing. Add withdrawal/deletion and privacy controls, moderated member discovery, and audit trails. Only link downloadable PDFs when the owner explicitly approves.
5. Exercise end-to-end with test-mode checkout, provider failure, duplicate webhooks, cross-account access, publication/unpublication, mobile browsers, and real video asset inspection. Confirm rendering costs and lending no implication that quality is native 4K unless verified.

No API keys, migrations, public bucket permissions, or payment processing are part of this release. This keeps the existing Digital Valley Connect services unchanged and avoids accepting payment for a service that cannot yet deliver the promised quality.
