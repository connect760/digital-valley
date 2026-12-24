# Digital Valley Academy: switching on natural voices and live AI teachers

The school lives at **/knowledgeverse/** on this site. Secret keys go ONLY into Vercel. Never paste them into chats, emails or code.

## 1. ElevenLabs (natural teacher voices)
1. Sign in at elevenlabs.io, open **Developers → API Keys** (or your profile's API Keys page) and create a new key.
   Give it access to **Text to Speech** only, and set a monthly credit limit if offered.
2. In Vercel: **Project → Settings → Environment Variables → Add**
   - Name: `ELEVENLABS_API_KEY`  Value: your key  Environments: Production (and Preview if you like)

## 2. Anthropic (live AI teachers: lessons and answers)
1. Create an API key at console.anthropic.com (**API Keys**). Add billing credit there.
2. In Vercel add `ANTHROPIC_API_KEY` with that key.

## 3. Shared lesson and audio storage (saves your credits)
Each lesson and each spoken line is created once and then shared by every student.
1. In Supabase: **Project Settings → API Keys** and copy the **secret / service_role** key.
2. In Vercel add `SUPABASE_SERVICE_ROLE_KEY` with that key. (It stays on the server; never share it.)

## 4. Allow paid services
Both services above cost money. The site ignores their keys until you add `DV_PAID_AI` = `on` in Vercel.

## 5. Redeploy
Vercel → Deployments → latest → **Redeploy**. Open `/knowledgeverse/`, sign in with your Digital Valley account,
and the badge should read "Live AI teachers (Claude)", with natural voices in every classroom.

## Optional settings
- Voices: every woman teacher uses Ella (American female) and every man teacher Jeremy (American male), from the
  school's ElevenLabs account. To choose others, set `KV_VOICE_FEMALE` and `KV_VOICE_MALE` to voice ids.
- `ELEVENLABS_MODEL`: default `eleven_multilingual_v2` (best quality). `eleven_flash_v2_5` is faster and cheaper.
- `KV_LESSON_MODEL` (default `claude-sonnet-5-5`) and `KV_ANSWER_MODEL` (default `claude-haiku-5-5`).

Only signed-in members can use voices and AI, and each member is rate-limited, so strangers cannot spend your credits.

## Lesson review (staff)
Every AI-written lesson waits for a GIP admin to approve it before students see it. Admins see **Review lessons** in the
school header: open a lesson, check the words, illustration, 3D model and quiz, then approve or reject. Use
**Prepare lessons** to have a whole subject and grade written in advance. Set `KV_REVIEW=off` only if you decide to skip review.

## Families
The account holder is the parent or guardian. They confirm they are 18 or older and give consent, then add children
(first name and grade only). Progress is saved to the account, and the parent dashboard shows a gradebook and printable
report cards. Deleting a child removes all of that child's data.
