# IELTS Coach: personal IELTS preparation that runs on your own computer

A personalised IELTS study app covering Listening, Reading, Writing and Speaking, with a diagnostic test, an adaptive day-by-day plan, mock tests, an AI tutor, vocabulary and grammar practice, a mistake notebook and progress tracking.

Everything runs locally. There are no paid APIs and no API keys, and no credits are used.

- **AI:** [Ollama](https://ollama.com), a free local model running on your PC.
- **Speech:** the browser's built-in text-to-speech and speech recognition.
- **Storage:** a SQLite file on your PC.
- **Dependencies:** none beyond Node.js. No `npm install` is needed.

> Independent practice app. Not affiliated with, or endorsed by, IELTS, the British Council, IDP or Cambridge University Press & Assessment. All practice material is original sample content written for this app. Scores are practice estimates, not official results.

---

## 1. Run it on your PC

Requirements:
- **Node.js 22.5 or newer.** The app uses Node's built-in SQLite. Your PC has Node 24.
- **Ollama**, optional but recommended for AI feedback. It is already installed on your PC.

```powershell
cd D:\App
```

```powershell
npm start
```

Then open **http://localhost:3000** in Chrome or Edge. Create an account and follow the setup.

To stop the server, press `Ctrl + C` in that window.

### Local AI (free)

Ollama must be running: open the Ollama app, or it runs in the background after install. The app picks the first chat model it finds, preferring `qwen2.5:7b`. If you have no model yet:

```powershell
ollama pull qwen2.5:7b
```

The pill in the top bar shows which AI is in use.

**If no AI is available, the app still works.** Writing and speaking feedback then come from a rule-based checker that measures word count, structure, linking words, common grammar errors, vocabulary range, speaking rate and pauses. The results are labelled "rule-based". Band estimates from the rule-based checker are capped at 7.0, because it cannot judge higher-level writing reliably. The AI tutor and AI-generated practice sets need a model.

Speed: grading an essay or speaking test takes roughly 20 seconds to 2 minutes, depending on your PC. It happens in the background, so you can keep studying.

## 2. Use it on your phone (same Wi-Fi)

When the server starts, it prints a phone address, for example `http://192.168.1.20:3000`. Open it on your phone while the phone is on the same Wi-Fi.

**Microphone on phones needs HTTPS.** Browsers only allow the microphone on secure pages. Create a local certificate once:

```powershell
npm run cert
```

Restart with `npm start`. The server then also listens on **https://YOUR-PC-IP:3443**. Open that address on the phone and accept the "not private / not secure" warning once. That warning appears because the certificate is self-made, not because anything is wrong.

To use it like an app: in the phone's browser menu, choose **Add to Home Screen**.

If the phone cannot connect, allow Node.js through the Windows firewall on **Private** networks. Windows asks the first time you run `npm start`.

## 3. Run it through Claude Code

In Claude Code, open the `D:\App` folder and ask it to "start the IELTS app". It runs `npm start`, the same as above. Claude Code only starts the server: the app itself uses Ollama, so studying uses no Claude usage.

**Optional:** the app can use the Claude Code command-line tool as its AI instead of Ollama. Set `AI_PROVIDER=claude-cli` before starting. This uses your Claude plan's usage, so it is **not** credit-free. Leave it off if you want zero usage.

## 4. Web version: share it as a link (no install)

There is also a browser-only build that anyone can open from a link, for example on GitHub Pages:
- **No server:** the app's logic runs inside the visitor's browser.
- **Storage:** each person's account and progress are saved **only in their own browser**.
- **Cost:** nothing, and no credits are used.
- **Microphone:** works on phones, because the link is HTTPS.

```powershell
npm run build:web
```

This creates the `docs/` folder. Commit it, and in the GitHub repository go to **Settings → Pages**. Choose **Deploy from a branch**, branch `main`, folder `/docs`. To try the build locally first, run `npm run preview:web` and open http://localhost:4000/ielts/.

Differences from the PC version:
- **AI feedback:** only for visitors who run Ollama on their own computer and allow the site. **Settings → AI** shows the exact steps, including `OLLAMA_ORIGINS=https://YOUR-NAME.github.io`. Everyone else, including all phone users, gets the rule-based feedback, which is clearly labelled. The AI tutor and AI-generated practice sets need Ollama.
- **Data:** stays in that browser. Clearing browsing data, or switching browser or device, starts fresh. **Settings → Download full backup / Restore from backup** moves progress between devices.
- **Tabs:** the app runs in one tab at a time, so two tabs can't overwrite each other.

## Settings (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `HTTPS_PORT` | `3443` | HTTPS port (only used if `certs/cert.pfx` exists) |
| `HOST` | `0.0.0.0` | Use `127.0.0.1` to block phones and other devices |
| `AI_PROVIDER` | `auto` | `auto` (Ollama, else rule-based), `ollama`, `claude-cli`, `none` |
| `OLLAMA_MODEL` | first found | Force a model, for example `llama3.1` |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Ollama address |
| `CLAUDE_CLI` | found on PATH | Path to the `claude` command (only for `claude-cli`) |
| `DATA_DIR` | `D:\App\data` | Where the database lives |
| `CERT_PASS` | `ielts-local` | Password of `certs/cert.pfx` |

Example in PowerShell:

```powershell
$env:OLLAMA_MODEL='llama3.1'; npm start
```

## What's included

- **Setup and diagnostic:** five setup questions, then a quick (about 90 min) or full (about 3 h) diagnostic. You can pause between sections. The report gives estimated bands, gaps, priorities and whether your target is realistic.
- **Study plan:** five phases and daily tasks sized to your available minutes and days. The plan rebuilds when you miss days, finish a mock, or change your exam date, targets or schedule.
- **Listening:** scripts read by browser voices; learning mode (pause, speed, transcript) or exam mode (played once).
- **Reading:** passage highlighting, timed or untimed practice, and the exact evidence shown for each answer.
- **Writing:** Task 1 (Academic and General) and Task 2, with timer, word count, four-criteria feedback, corrections, model answers and rewrite comparison. Auto-correct is off in exam mode.
- **Speaking:** a virtual examiner for Parts 1 to 3, one-minute Part 2 preparation, recording with playback, transcription and feedback.
- **Mock tests:** strict timers, auto-submit, question flags and a navigator.
- **Other:** AI tutor (locked during mocks), vocabulary with spaced repetition, grammar centre, mistake notebook, calendar, reminders, readiness score, streaks and badges, dark mode, CSV and JSON data export.

## Limits

- **Practice content:** two complete test forms of original material, plus AI-generated sets when Ollama is running. That is much less than a commercial course.
- **Accents:** listening uses your device's voices. Windows' standard voices are mostly US English. Microsoft Edge's online "natural" voices and most phones have British, Australian, Indian and other accents. The app tells you when an accent isn't available.
- **Pronunciation:** only roughly estimated, from speech-recognition confidence. Firefox and some browsers give no confidence data; then pronunciation is shown as "not measured" and left out of the speaking band.
- **Speech recognition:** in Chrome and Edge, speech recognition may send audio to the browser maker's speech service. Your recordings themselves are never uploaded to this app's server: they stay in the browser tab and disappear when you leave the page. If you prefer, you can type your answers instead.
- **Reminders:** reminders appear in the app and as browser notifications while the app or home-screen app is open. There is no email and no push when the app is closed.
- **Score estimates:** all scores are estimates, and a small local model can miss errors. Use them as a guide, not a prediction of your exam result.

## Privacy and security

- Your data stays in `data/ielts.db` on your PC. **Settings → Export** downloads everything; **Delete account** removes it.
- Passwords are hashed with scrypt, and sessions use HttpOnly cookies.
- No keys or secrets are in the front-end code, and there are no third-party scripts.

## Developer notes

```powershell
npm test
```

The tests run the whole journey against a temporary database with AI turned off: setup, diagnostic, report, plan, missed days, exam-date change, resuming a test, tutor lock, mistakes, vocabulary and account deletion.

Project layout:
- `server/`: plain Node HTTP server, API routes, planner, scoring and AI adapter.
- `web/`: browser replacements used by `npm run build:web`. They cover the database (sql.js, MIT licence), the Ollama connection, password hashing, and the in-page request handler.
- `server/content/`: original practice content.
- `public/`: the web app (vanilla JavaScript, no build step) and the service worker.
