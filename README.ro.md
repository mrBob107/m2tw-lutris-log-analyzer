# ⚔ Analizor Log-uri M2TW & Lutris (Windows & Linux)

## ✨ **Versiunea curentă: v6.0 (02.01.2027)**

**Nou în v6.0:** numărare corectă a erorilor ImGui, cu ferestrele care le produc, comparație pe minut între snapshot-uri, inversare A/B și panou lateral cu scroll propriu. Vezi [changelog-ul](CHANGELOG_v6.0.md).


🌐 [Read in English](README.md)

Un instrument web de diagnosticare rapid, fără dependențe externe și **100% client-side**, creat pentru analizarea jurnalelor din **Medieval II: Total War** (atât motorul clasic `medieval2.exe`, cât și versiunea pe 64 de biți **M2EX** sau modurile cu **M2TWEOP** precum *Divide and Conquer: EUR*, *Third Age*, *Tsardoms*), precum și a log-urilor de sesiune **Lutris / Wine / Proton**.

🔗 **Aplicația Web Live:** [https://mrbob107.github.io/m2tw-lutris-log-analyzer/](https://mrbob107.github.io/m2tw-lutris-log-analyzer/)

## ✨ Funcționalități Principale

* **Detecție motor M2EX (x64) și Mod activ:** Recunoaște automat log-urile `M2EX` pe 64 de biți, calea modului activ (`Mod: ...`) și cadrele de stivă hex x64 (`at 0x000000014...`).
* **Detecție instalații Nested Mod (`mods/ModA/mods/ModB`):** Identifică structurile de tip mod-în-mod și marchează informativ texturile lipsă din jocul de bază (`#banner_symbol_...`) fără a penaliza scorul de stabilitate.
* **Diagnosticare Lua și ImGui:** Separă excepțiile Lua interceptate (non-fatale pe M2EX) de crash-urile critice C++ și grupează erorile de interfață `ImGui` (`Missing Dummy()`, `Missing PopStyleColor()`).
* **Filtru pentru zgomotul motorului (`🧹`):** Buton rapid în antetul raportului pentru a ascunde sau afișa avertismentele normale ale motorului M2TW/M2EX (`model_weighted.cpp`, `vector_outline.cpp`, `elephant_action` etc.).
* **Calibrare rată sesiuni scurte:** Recunoaște rafalele normale de inițializare la pornire în sesiunile scurte (< 3 minute sau < 2.500 linii) fără a le eticheta drept spam.
- **100% Local și Privat:** Rulează integral în browserul tău (`index.html`). Niciun fișier nu este încărcat pe vreun server, iar căile personale de Linux (`/home/<user>`) sunt ascunse automat la exportarea rapoartelor.
- **Două Moduri de Introducere:** Trage și plasează (Drag & Drop) fișiere `.txt` / `.log` (`system.log.txt`, `M2TWEOP.log`) sau lipește direct textul din consola Lutris (**Show logs**).
- **Stability Score (0–100):** Notă bazată pe risc: crash-uri critice (`-30` pct fiecare), grupuri de erori Lua/ImGui și avertismente (`-5` pct fiecare, plafonat), plus `-15` pct pentru risc de flood în sesiuni lungi.
- **Detecție Runner și Mediu:** Extrage automat versiunea de **Wine / GE-Proton**, versiunea **DXVK**, placa video (**GPU**) și starea **Fsync** și procesele Wine (PID-uri) din log-urile Lutris.
- **Diagnosticare și Soluții Țintite:**
    - **DLL-uri Wine Lipsă (`err:module:import_dll`):** Identifică componentele Visual C++ (`mfc140.dll`, `msvcp140.dll`, `vcruntime140_1.dll` → `vcrun2022`) și DirectX 9 (`d3dx9_*.dll` → `d3dx9`) care lipsesc din prefix.
    - **Erori DLL Ascunse (`WINEDEBUG=-all`):** Semnalează codul de ieșire `53` (`c0000135`) atunci când Lutris ascunde mesajele Wine și explică cum să activezi *Output debugging info*.
    - **Erori de Memorie / VRAM:** Detectează `VK_ERROR_MEMORY_MAP_FAILED` / `Out of memory` și recomandă `DXVK_CONFIG=dxvk.maxChunkSize=64;dxvk.vramBudget=4096` (util în special pe APU-uri / plăci integrate cu memorie partajată).
    - **Crash-uri C++ Runtime R6025 și Fișiere Lipsă:** Detectează erorile de tip *pure virtual function call* și mesajele `Could not open file`.
    - **Excepții Runtime Lua în M2TWEOP:** Prinde erorile fatale din scripturile `.lua` (`attempt to index a nil value`, `stack traceback:`) și asociază automat contextul din avertismentele `WARNING:` anterioare (ex. unități sau ancillary lipsă).
    - **Detecție Bucle și Erori Script M2TW / M2TWEOP:** Grupează blocurile repetate de aserțiune/excepție și cadrele lor M2TW într-un singur avertisment cu context numerotat; păstrează detectarea mesajelor repetitive independente, neconcordanțelor de facțiuni din `export_descr_buildings.txt` și log-urilor supradimensionate (`>10.000` linii).
    - **Filtrare Inteligentă pentru Wine Debug (`fixme:`):** Grupează automat spam-ul de compilare a shaderelor Wine/DXVK (`fixme:d3dcompiler:`) într-o notă informativă fără a penaliza scorul de stabilitate, reamintind dezactivarea modului Debug din Lutris după verificarea DLL-urilor.
- **Copiere cu un Clic și Export Markdown:** Butoane individuale de **Copy** pentru fiecare comandă sau variabilă, plus **Export Markdown (Discord / GitHub)** și descărcare în format `.txt`.
- **Interfață Bilingvă și Teme Vizuale:** Comutare instantanee între **RO / EN** și între temele **Medieval Dark** și **Standard Dark**.
- **Context erori + numere de linie**: fiecare eroare afișează 3 linii înainte/după și linia exactă din log (`L10`, `L13–L14` etc.).
- **Timeline evenimente**: toate erorile critice/avertismentele ordonate după linie, cu gruparea erorilor VRAM consecutive (`L13–L14`).
- **Stack Traceback complet**: extrage blocurile complete `stack traceback:` pentru Lua / M2TWEOP.
- **🤖 Copy AI Prompt**: generează un briefing compact structurat (Environment + Stats + Critical + Context + Tracebacks + Warnings + Question), gata de lipit în orice AI (ChatGPT / Claude / Gemini / Qwen).
- **Durata sesiunii și rata logului**: calculează automat durata și `linii/min` din timestamp-uri (`spam / bolnav`, `normal / sănătos`, `excelent / curat`). Logurile parțiale (timestamp-uri care nu încep de la pornirea jocului) sunt raportate ca durată minimă (≥ X min), fără estimare de rată.
- **Detecție GPU îmbunătățită**: fallback pentru `Device properties:` și semnături generice `AMD Radeon / NVIDIA / Intel`.
- **Stability Score echilibrat**: când nu există erori critice recunoscute, penalizarea avertismentelor e plafonată la -30; scorul reflectă doar semnalele detectate și nu dovedește stabilitatea jocului.

## 🚀 Cum se utilizează

1. Deschide aplicația web live (sau descarcă `index.html` și rulează-l local în orice browser).
2. Încarcă fișierul `system.log.txt` (din folderul `logs/` al modului) sau lipește log-ul din Lutris (**Show logs**).
3. Apasă **Analizează Log** pentru a vedea Scorul de Stabilitate, problemele detectate și pașii de rezolvare.
4. Apasă **Export Markdown (Discord / GitHub)** pentru a copia un rezumat curat (fără căi personale) pe care îl poți trimite pe Discord, pe forumuri sau într-un asistent AI.

## 🔗 Contribuții în Comunitate

- **Propunere funcționalitate Lutris:** [lutris/lutris#7033](https://github.com/lutris/lutris/issues/7033) — Diagnosticare post-mortem și instalare automată a dependențelor per profil
- **Ghid și Benchmark-uri pe Forumul Lutris:** [Legacy 32-bit Strategy Games & Massive M2TW Mods on Linux](https://forums.lutris.net/t/feature-request-add-a-built-in-pre-configuration-profile-for-legacy-32-bit-strategy-games-e-g-medieval-ii-total-war-massive-mods/25818)

---

## Changelog

### v5.9 (31.12.2026)

* **Grupare erori Lua identice:** Grupează excepțiile Lua repetitive (`fișier:linie`) în secțiunile Timeline și Stack Traceback în loc să afișeze zeci de intrări duplicate.
* **Iconiță corectă (`🟠`) în Timeline:** Evenimentele Lua interceptate (non-fatale pe M2EX) primesc bulină portocalie (`🟠`) în loc de roșu (`🔴`).
* **Filtru extins pentru bătălii M2EX:** Include avertismentele standard M2EX din bătălii și campanie (`act_attack.cpp`, `world.cpp`, `army.cpp`, `pc_textures.cpp`) în filtrul rapid de zgomot.

### v5.8 (31.12.2026)

* **Detecție motor M2EX (x64) și Mod activ:** Recunoaște log-urile M2EX pe 64 de biți, calea modului și cadrele de stivă hex.
* **Detecție Nested Mod (`mods/ModA/mods/ModB`):** Marchează informativ bannerele lipsă din jocul de bază fără penalizare de scor.
* **Diagnosticare Lua și ImGui:** Separă excepțiile Lua interceptate (non-fatale) de crash-urile C++ și grupează erorile ImGui.
* **Filtru zgomot motor (`🧹`):** Ascunde sau afișează avertismentele normale M2TW/M2EX dintr-un singur click.
* **Calibrare rată sesiuni scurte:** Recunoaște rafalele normale de pornire sub 3 minute sau 2.500 de linii.

### v5.7 (16.12.2026)

- Procese Wine (PID-uri): linie nouă Processes în secțiunea de mediu — listează fiecare proces Wine găsit în log-urile Lutris (ex. 0138, 0140); la procese multiple apare o notă informativă (fără penalizare de scor) care explică faptul că erorile de tip „crash la pornire" pot aparține unui alt proces decât cel care a rulat sesiunea de joc.
- Corecția duratei sesiunii: timestamp-urile M2TW din system.log reprezintă ora locală, nu uptime-ul; sesiunile complete afișează acum durata reală și rata (linii/min), iar fragmentele lipite rămân afișate ca >= fără rată.
- Detectarea erorilor Lua corespunde acum formatului standard Lua `[string "file.lua"]:N:`.
- Numărul erorilor critice din promptul AI este aliniat cu evenimentele listate.
- Prompturile AI includ atributul `[SOURCE]` pentru versiunea analizatorului.
- Împărțirea în linii a codului inline nu mai rupe tokenii la caractere arbitrare.
- Blocurile repetate de aserțiune/excepție M2TW sunt grupate cu mesajul anterior și context brut limitat.

