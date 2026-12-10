# SaCh tutor

**Samjho-Chottu, or SaCh for short.** *Sach* means "truth" in Hindi.

SaCh is a reading tutor for Grade 7 students in rural India. It notices when a child seems stuck on a page and offers help before they have to ask.

> Chatbots help children who ask. We help the ones who don't.

- **Live app and website:** https://sach-tutor.vercel.app (it installs to the phone home screen as an app)
- **Built for:** BUILD 4 ALL 2026 (CS4ALL)

---

## The problem

In a crowded classroom, the children who need help most are often the ones who never raise their hand. They may feel shy, they may not know what to ask, or they may not want to look slow in front of others.

AI chatbots don't fix this, because a chatbot waits for a question. A child who doesn't know what they don't understand never types one.

Teachers have the same blind spot. They see test results weeks later. They don't see that half the class got stuck on the same page today.

## The solution

SaCh watches *how* a child reads rather than waiting for them to speak.

1. **Silent timer.** Each page has an expected reading time. The timer only counts while the page is on screen, and the child never sees a countdown.
2. **Gentle offer.** If a child takes longer than expected, Chottu (the app's voice) asks: *"Taking your time? That's good. Want 2 quick questions?"* The child can say no and keep reading.
3. **Quick check.** Two multiple-choice questions on that page's topic.
4. **Help, another way.** After a wrong answer, SaCh explains the idea more simply with a local analogy. For example, chlorophyll catches sunlight the way a *chulha* holds the fire that cooks. The explanation always shows the exact chapter line it comes from.
5. **Practice.** Three short questions so the child leaves feeling *"Got it"*. Maths pages also have a worked example, solved step by step.
6. **Chapter review.** After the last page, four quick questions, one from each part of the chapter. Pages worth reading again link straight back.
7. **Doubt box.** The child can ask any question. Answers come only from the chapter, in short steps with the page number. If the chapter doesn't cover something, SaCh says so honestly. A child can report an answer that looks wrong.
8. **Teacher summary.** The teacher picks a chapter and sees which pages made the class pause and which topics need re-teaching. They also see who got help and every doubt asked, with reported answers first.

SaCh never shows a child a negative label. It uses no red crosses and no words like "slow", "weak" or "failed". It only says *"Not quite"*, *"Got it"* and *"Still practising"*.

## Try it

| Role | How to sign in |
|---|---|
| **Student (demo class)** | Class code `7A-4821`, any first name, any roll number the demo class doesn't already use (for example `99`) |
| **Student (test class)** | Class code `7B-3159`. This is a real, empty class for live testing. |
| **Teacher (for judges)** | `demo.teacher` / `sach-demo-2026`. This account sees only the demo class. |

The timer is in **demo mode** by default, so the quick check appears after **15 seconds** on a page. A teacher can switch to **real mode**, where the expected time is based on the page's word count (60 words per minute, with 50% slack).

**Suggested 2-minute tour:**
1. Join as a student with `7A-4821` and open *How plants make their food* (Science, chapter 1). The demo data is for this chapter.
2. Wait on page 2 for 15 seconds and accept the quick check.
3. Pick a wrong answer, read the explanation, and do the practice.
4. Ask a doubt such as *"Why are leaves green?"*, then try an off-topic one.
5. Log in as the demo teacher and look at the class summary.

## How it works

```
 Phone (PWA: React)                     Vercel functions (Mumbai)              Services
┌───────────────────────┐   HTTPS    ┌──────────────────────────┐        ┌────────────────┐
│ Reader + silent timer │──events──▶ │ /api/events   (batched)  │──────▶ │ Supabase       │
│ Quick check, practice │            │ /api/explain  (help)     │──────▶ │ Postgres       │
│ Doubt box             │──────────▶ │ /api/doubt    (Q&A)      │        │ (Mumbai)       │
│ Offline event queue   │            │ /api/summary  (teacher)  │        └────────────────┘
│ (localStorage)        │            │ logins, settings, health │──AI──▶ ┌────────────────┐
└───────────────────────┘            └──────────────────────────┘        │ Groq           │
                                                │ if AI fails or is slow  │ gpt-oss-120b   │
                                                └──▶ pre-written fallback └────────────────┘
```

- **Struggle detection runs on the phone.** Only small events leave the device, such as "page 2 took 52 s, expected 15 s".
- **Weak signal is expected.** Events wait in a queue on the phone and are sent in batches when the signal returns. Each event has an ID, so a resend never double-counts.
- **AI help never blocks a child.** Every AI call has a 7–8 second limit. If Groq is slow, down or rate-limited, the child instantly sees a pre-written explanation for that topic. Good AI answers are cached, so the same mistake gets an instant answer next time.
- **AI answers are checked before a child sees them.** SaCh checks that the reply is valid JSON and keeps it short enough for a Grade 7 reader. The quoted chapter line must really exist in the chapter, or it's replaced with the topic's key sentence. Emails and phone numbers are removed.
- **Keys stay on the server.** The browser never talks to Supabase or Groq directly. The database has row-level security on and no public access rules. Only the server functions can reach it.

### Privacy (this is a children's product)

SaCh collects the minimum it needs:

| Saved | Not saved |
|---|---|
| First name, roll number, class code, picture choice (one of 6 drawn avatars) | Surname, phone number, email, location, photos, voice |
| Optional 4-digit PIN (stored only as a salted hash) | Anything typed into the doubt box that looks like a phone number or email (removed before storage) |
| Reading events (page times, answers, doubts) | |

- **Names never go to the AI.** The AI only sees chapter text and the question.
- **Shared phones are supported.** A "Who's reading?" screen lets siblings share one phone. A child can remove their profile from the phone.
- **Children can see what's saved.** The screen "What SaCh saves about you" shows them in plain words.

## Real vs simulated vs roadmap

We want to be clear about what's real.

| | Status |
|---|---|
| Silent timer, quick check, explanation, practice, doubt box, teacher summary | ✅ **Real.** Working end to end on the live site. |
| AI explanations and doubt answers | ✅ **Real.** Live calls to Groq (`openai/gpt-oss-120b`), with a pre-written fallback for every topic. |
| Offline queue | ✅ **Real.** Events survive a lost signal and sync later. The app itself is cached on the phone, but joining a class and AI answers need a connection. Reading and answering keep working when the signal drops. Full offline mode is on the roadmap. |
| Installable app (PWA) | ✅ **Real.** "Add to Home screen" on Android or iPhone. |
| Read aloud | ✅ **Real.** Uses the phone's built-in voice (Indian English). Quality depends on the phone. |
| **Demo class `7A-4821`** | ⚠️ **Simulated.** Its 18 students and their reading data were generated by a script (`scripts/seed-demo.mjs`) so the teacher view has something to show. The teacher view labels it "Simulated demo data". |
| Test class `7B-3159` | ✅ **Real.** Used for live testing with friends acting as students. |
| Chapter content | ✅ **Real and original.** 15 chapters: 5 each in Science, Maths and Social Science, 4 pages each, with 20 questions and pre-written help per chapter. Written in the style of the Grade 7 syllabus. No textbook text is copied. |
| Chapter review, Maths worked examples, teacher chapter picker | ✅ **Real.** |
| Hindi and other Indian languages | 🔜 **Roadmap.** English only for now. The database already stores a language per student. |
| Teacher sign-up | 🔜 **Roadmap.** Teacher accounts are fixed for the hackathon. |
| Voice questions, photo of textbook page | 🔜 **Roadmap.** |

**We have not tested SaCh with real school students.** Testing so far has been with friends acting as Grade 7 students. Struggle detection is a simple time-based rule, not a trained model.

## Roadmap

1. **More content:** the rest of the Grade 7 books, then Grades 6 and 8. Each chapter is one JSON file listed in `content/catalog.json`.
2. **Hindi first, then more languages,** with a per-child language switch.
3. **Smarter struggle signals,** such as scrolling back, repeated read-aloud and long pauses. Each class would learn its own reading pace over time.
4. **Full offline mode,** so a chapter downloaded at school works at home with no signal.
5. **A teacher tool to add chapters,** where the AI drafts questions and fallbacks and the teacher approves them.
6. **A school pilot** with consent from parents and teachers, measuring whether helped topics score better.
7. **A Play Store app** (the same app, wrapped).

## Tech stack

| Part | Choice | Why |
|---|---|---|
| App | React 19 + Vite, installable PWA | Small download (about 115 KB of JavaScript after compression, including all 15 chapters so reading works offline), works in any phone browser, no app store needed |
| Server | Vercel serverless functions in Mumbai (`bom1`) | Close to users, and keeps keys secret |
| Database | Supabase Postgres (Mumbai) | Reached only from the server |
| AI | Groq, `openai/gpt-oss-120b` | Fast (about 1–2 s) and generous free tier |
| Fonts | Baloo 2 and Mukta (Ek Type, an Indian foundry), self-hosted | No Google Fonts request, and readable on low-end screens |
| Tests | Vitest, 305 unit tests | Covers the struggle rules, offline queue, login security, AI answer checks, teacher summary, and checks on every chapter (key sentences really in the text, unique ids, valid answers, no negative words) |

**Design: "Dhaaga" (thread).**
- **Colours:** indigo (*neel*) means trust, with turmeric (*haldi*) for gentle attention.
- **Thread motif:** a running-stitch line, like kantha embroidery, connects the child's path through the chapter.
- **Wrong answers:** never red.

## Run it yourself

You need Node.js 20 or newer, a Supabase project, and (optionally) a Groq API key.

```bash
git clone https://github.com/Mannat-Makwana/SaCH-tutor.git
cd SaCH-tutor
npm install
cp .env.example .env.local      # then fill in the values (see below)
```

1. **Database:** in the Supabase SQL editor, run `supabase/schema.sql`. For demo data, run `npm run seed` and then run the generated `supabase/seed.sql`.
2. **Environment** (`.env.local`):

   | Variable | What it is |
   |---|---|
   | `SUPABASE_URL` | Your project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | The **secret** key (`sb_secret_…`). It's server-only, so never put it in client code. |
   | `SESSION_SECRET` | Random string: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
   | `TEACHER_ACCOUNTS` | JSON list. Make an entry with `node scripts/make-teacher.mjs <username> <password> 7A-4821` and wrap the entries in `[ ]`. |
   | `GROQ_API_KEY` | Optional. Without it, every explanation uses the pre-written fallback. |
   | `GROQ_MODEL` | Default is `openai/gpt-oss-120b` |

3. **Run:**
   ```bash
   npm run dev       # app and API on http://localhost:5173
   npm test          # 305 unit tests
   npm run build     # production build
   ```
4. **Deploy:** import the repo into Vercel and add the same environment variables. `vercel.json` already sets the Mumbai region.

## Project layout

```
api/                 Vercel functions (one file = one route)
  _lib/              shared server code: auth, AI calls, answer checks, summary, rate limits
content/             one JSON file per chapter (pages, questions, fallback help) and catalog.json (subjects and chapter order)
shared/              chapter lookup used by both the app and the server
src/screens/         one file per screen (Reader, Check, Help, Doubt, Teacher, …)
src/lib/             struggle policy, offline event queue, API client, local storage
supabase/            database schema and simulated demo seed
scripts/             demo-data generator, teacher-account helper
tests/               unit tests
```

## Acknowledgements

- Built solo by Mannat Makwana for BUILD 4 ALL 2026, with Claude (Anthropic) as a coding assistant.
- Chapter content is original and written for this project.
