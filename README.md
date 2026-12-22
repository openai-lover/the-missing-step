# The Missing Step

[Watch the 75-second English demo](https://raw.githubusercontent.com/openai-lover/the-missing-step/main/The-Missing-Step-EN.mp4) · [Captions](The-Missing-Step-EN.en.srt) · [Twelve trials](runs/primary/steps.jsonl) · [Actual OpenClaw calls](runs/primary/openclaw.json)

A calendar exporter works on one machine and fails in a clean copy. OpenClaw tests two setup scripts. The verifier checks whether the one-line README fix actually restores the calendar. Recorded results are marked as replays. At 00:44 in the video the removal experiment runs again.

| Scenario | Calendars meeting all checks |
| --- | ---: |
| A · Unmodified guide | 0/3 |
| B · Add the nominated line | 3/3 |
| C · Remove the line | 0/3 |
| D · Add an unrelated command | 0/3 |

The second fixture produces the same error with a simulated service outage. No edit was approved. Ten regression fixtures measure the verifier separately from the two model sessions. No time savings were measured. Narration by ElevenLabs (Roger, Eleven v4), original instrumental and UI sounds generated locally. Built for the OpenClaw Challenge, Workshop Wonders.

## Try it
**A first calendar, in a clean checkout.** Start with runs/primary/report.html for an offline replay. For a fresh removal, use Node 24.24.0 and pnpm 11.25.0 in this folder.

```sh
pnpm install --ignore-scripts --node-linker=hoisted --frozen-lockfile
node probe.mjs
node tests.mjs
node server.mjs
```

Open http://127.0.0.1:17841 and choose Remove that line. Only the fixed C experiment is exposed. The static file shows a saved C run. No account is needed.

**Evidence check.** The primary model selected the right line, then incorrectly described all twelve trials as successful. [The session audit](runs/primary/session-audit.json) compares its statement with the verifier. Only the three inserted-line trials passed. The other nine returned the expected export failure. The two tool sessions logged eight and twelve calls. Only the first produced a verified edit. The audit is a dated review record of this run. After rebuilding, regenerate or omit that record in a fresh copy.

To repeat diagnosis, separately install openclaw@2026.12.17, obtain llama.cpp b13568 and the [Qwen3-4B-Instruct-2507 Q4_K_M model](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/tree/a06e946bb6b655725eafa393f4a9745d460374c9). Use a new evidence directory each time.

```sh
node agent.mjs /path/to/llama-server /path/to/model.gguf /path/to/openclaw.mjs ../fresh-evidence missing sealed
```

The launcher uses an authenticated loopback server on port 18765. A pinned OpenClaw config loads six direct schemas. read_docs parses only documented commands. The first failed run opens access to a reviewed tree. A candidate runs in a disposable VM. request_replay independently reads the new document and compares ICS content against separate expected data. Build a new replay in a separate copy of this project with `node build.mjs ../fresh-evidence/missing ../fresh-evidence/sealed` only after both calls finish. Retain raw data privately.

Each command starts inside QuickJS compiled to Wasm with an in-memory filesystem, limited memory and a deadline. No host modules, WASI, shell, credentials, network or persistent cache. Only authored imports of node:fs are replaced with the two-operation virtual API. A content digest identifies the unversioned fixture. A fixed ISO UTC input and run order make differences visible. The simple time-zone table only covers these winter dates. This is a controlled demonstration on authored programs, unsuitable for arbitrary repositories.
 
Tools and rights: original code and diagrams by openai-lover with Codex assistance, no license grant yet. Node.js, QuickJS, quickjs-emscripten, Ajv, pnpm, OpenClaw and llama.cpp are MIT licensed (see their respective distributions for bundled notices). Qwen3 model under Apache-2.0. Chrome automation uses Playwright 1.62.1 (Apache-2.0). FFmpeg 9.1 Gyan essentials with libx264 is a build tool, GPL build. No binaries or weights included in the review archive.
