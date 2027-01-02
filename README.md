# ⚔️ M2TW & Lutris Log Analyzer (Windows & Linux)

**Current version: v6.0 (02.01.2027)**

**New in v6.0:** accurate ImGui error counts with the offending windows, per-minute snapshot comparison, A/B swap and an independently scrolling side panel. See the [changelog](CHANGELOG_v6.0.md).

 🌐 [Citește în Română](README.ro.md)


A fast, zero-dependency, **100% client-side** diagnostic web tool for analyzing logs from **Medieval II: Total War** (classic `medieval2.exe`, 64-bit **M2EX**, and **M2TWEOP** mods like *Divide and Conquer: EUR*, *Third Age*, *Tsardoms*) as well as **Lutris / Wine / Proton** session logs.

🔗 **Live Web App:** https://mrbob107.github.io/m2tw-lutris-log-analyzer/

---

## ✨ Key Features

- **100% Local & Private:** Runs entirely inside your browser (`index.html`). No files are ever uploaded to a server, and personal Linux paths (`/home/<user>`) are automatically redacted when exporting reports.
- **Dual Input Modes:** Drag & drop (or select) `.txt` / `.log` files (`system.log.txt`, `M2TWEOP.log`), or paste raw output directly from Lutris (**Show logs**).
- **Stability Score (0–100):** Risk-based health rating: critical crashes (`-30` pts each), Lua/ImGui script error groups and warnings (`-5` pts each, capped), plus `-15` pts for long-session log-flood risk.
- **Runner & Environment Detection:** Automatically extracts **Wine / GE-Proton** version, **DXVK** version, **GPU** device, **Fsync** status, and Wine processes (PIDs) from Lutris logs.
- **Targeted Diagnostics & Fixes:**
  - **Missing Wine DLLs (`err:module:import_dll`):** Identifies missing Visual C++ (`mfc140.dll`, `msvcp140.dll`, `vcruntime140_1.dll` → `vcrun2022`) and DirectX 9 (`d3dx9_*.dll` → `d3dx9`) components.
  - **Hidden DLL Errors (`WINEDEBUG=-all`):** Flags exit code `53` (`c0000135`) when Lutris suppresses Wine module logs and explains how to enable *Output debugging info*.
  - **VRAM / Memory Allocation Errors:** Detects `VK_ERROR_MEMORY_MAP_FAILED` / `Out of memory` and recommends `DXVK_CONFIG=dxvk.maxChunkSize=64;dxvk.vramBudget=4096` (especially helpful for shared-RAM APUs/iGPUs).
  - **C++ Runtime `R6025` & Missing Mod Files:** Detects `pure virtual function call` crashes and `Could not open file` errors.
  - **M2TWEOP Lua Runtime Exceptions:** Catches fatal `.lua` script crashes (`attempt to index a nil value`, `stack traceback:`) and automatically links preceding `WARNING:` context (such as missing ancillaries or units).
  - **M2TW / M2TWEOP Script & Loop Detection:** Groups repeated M2TW assertion/exception stack blocks into one warning with line-numbered context, while preserving detection of independent repeated messages; also detects faction ownership mismatches in `export_descr_buildings.txt` and bloated logs (`>10,000` lines).
  - **Smart Wine Debug (`fixme:`) Filtering:** Automatically groups verbose Wine/DXVK shader compilation spam (`fixme:d3dcompiler:`) into an informational notice without penalizing the Stability Score, reminding users to disable Lutris debugging once DLLs are verified.
- **One-Click Copy & Markdown Export:** Individual **Copy** buttons on every configuration snippet, plus **Export Markdown (Discord / GitHub)** and `.txt` download.
- **Bilingual & Themeable UI:** Instant **RO / EN** language toggle and **Medieval Dark** vs. **Standard Dark** theme switcher.
- **Error context & line numbers**: each detected error shows 3 lines before/after and its exact log line (`L10`, `L13–L14`, etc.).
- **Event Timeline**: all critical/warning events ordered by line, with consecutive VRAM errors grouped (`L13–L14`).
- **Full Stack Traceback**: extracts complete Lua / M2TWEOP `stack traceback:` blocks.
- **🤖 Copy AI Prompt**: generates a compact, structured diagnostic briefing (Environment + Stats + Critical + Context + Tracebacks + Warnings + Question) ready to paste into any AI (ChatGPT / Claude / Gemini / Qwen).
- **Session duration & log rate**: auto-calculates session length and `lines/min` from timestamps (`spam / noisy`, `normal / healthy`, `excellent / clean`). Partial logs (timestamps not starting at game launch) are reported as a minimum duration (`>= X min`) with no rate estimate.
- **Improved GPU detection**: fallback for `Device properties:` and generic `AMD Radeon / NVIDIA / Intel` signatures.
- **Balanced Stability Score**: when there are 0 recognized critical errors, warning penalties are capped at -30; the score reflects detected signals and does not prove that the game is stable.

---

## 🚀 How to Use

1. Open the [Live Web App](https://mrbob107.github.io/m2tw-lutris-log-analyzer/) (or download `index.html` and open it locally in any browser).
2. Drop your `system.log.txt` (from your mod's `logs/` folder) or paste your Lutris **Show logs** output.
3. Click **Analyze Log** to view the Stability Score, detected issues, and step-by-step fixes.
4. Click **Export Markdown (Discord / GitHub)** to copy a clean, path-redacted summary when asking for help on Discord or forums.

Run the zero-dependency regression tests with `node tests/regression.test.js`.

---

## 🔗 Related Community Work

- **Lutris Feature Request:** [lutris/lutris#7033 — Post-mortem log diagnostics + per-profile dependency action](https://github.com/lutris/lutris/issues/7033)
- **Lutris Forum Guide & Benchmarks:** [Legacy 32-bit Strategy Games & Massive M2TW Mods on Linux](https://forums.lutris.net/t/feature-request-add-a-built-in-pre-configuration-profile-for-legacy-32-bit-strategy-games-e-g-medieval-ii-total-war-massive-mods/25818)

---

## Changelog

### v5.9 (31.12.2026)

* **Lua Exception Deduplication:** Groups identical repeated Lua runtime errors (`file:line`) in the Timeline and Stack Traceback sections instead of listing dozens of duplicate entries.
* **Non-Fatal Lua Timeline Icon (`🟠`):** Updates M2EX-intercepted Lua events in the Timeline from red (`🔴`) to orange (`🟠`).
* **Expanded M2EX Battle Engine Noise Filter:** Adds standard M2EX combat/campaign assertions (`act_attack.cpp`, `world.cpp`, `army.cpp`, `pc_textures.cpp`) to the one-click noise filter.

### v5.8 (31.12.2026)

* **M2EX (x64) Engine & Mod Detection:** Recognizes 64-bit M2EX logs, active mod paths, and hex stack frames.
* **Nested Mod Detection (`mods/ModA/mods/ModB`):** Flags missing base-game banner paths as informational without lowering the score.
* **Lua & ImGui Diagnostics:** Separates intercepted non-fatal Lua exceptions on M2EX from hard crashes and groups ImGui UI errors.
* **Engine Noise Filter Toggle (`🧹`):** Lets you hide or show standard M2TW/M2EX warnings in one click.
* **Short Session Rate Calibration:** Treats high log rates under 3 minutes or 2,500 lines as normal startup bursts.

### v5.7 (16.12.2026)

- Processes (Wine PIDs): new Processes line in the environment section lists every Wine process found in Lutris logs (e.g.       0138, 0140); when several processes share one log, an informational notice explains that "launch crash" errors may belong to    a different process than the one that ran the game session — no score penalty.
- Session duration fix: M2TW system.log timestamps are wall-clock local time, not uptime; full sessions show the real span with a lines/min rate, while pasted fragments show >= with no rate.
- Lua error detection now matches the standard Lua `[string "file.lua"]:N:` format.
- AI-prompt critical-error count is aligned with the listed timeline events.
- AI prompts include `[SOURCE]` attribution for the analyzer version.
- Inline-code wrapping no longer breaks tokens at arbitrary characters.
- Repeated M2TW assertion/exception stack frames are grouped with their preceding message and bounded raw context.

