## Linux Gaming Log Analyzer v6.0

### 🇷🇴 Română

**Noutăți**
- Detecție „Clean Exit”; pe M2EX, assert-urile `[fatal]` dintr-o sesiune închisă curat sunt tratate ca non-fatale.
- Excepțiile Lua și erorile ImGui sunt grupate, fără dublare, cu recomandări de fix.
- Stability Score revizuit și avertisment de risc pentru sesiuni lungi.
- Layout pe două coloane, snapshot-uri cu Export/Import `.json`, comparație A → B și prompt AI.
- Mod Simplificat și filtru extins de zgomot M2TW/M2EX.

**Îmbunătățiri**
- Avertismentul ImGui arată ferestrele care produc erorile.
- Comparația afișează durata sesiunilor și aparițiile pe minut.
- Buton `⇄` pentru inversarea snapshot-urilor.
- Coloana din dreapta are scroll propriu și bară discretă.
- Mesaj mai precis despre riscul de crash (scriere masivă pe disc sau umplerea memoriei).

**Remedieri**
- Erorile ImGui nu mai sunt numărate aproape dublu.
- Filtrul de zgomot se aplică și la mesajele repetate, timeline și Top 3.
- Același assert nu mai este salvat de două ori în snapshot.

> Notă: snapshot-urile salvate anterior păstrează cifrele vechi. Analizează din nou logurile înainte de comparație.

### 🇬🇧 English

**New**
- Clean Exit detection; on M2EX, `[fatal]` asserts in a cleanly closed session are treated as non-fatal.
- Lua exceptions and ImGui errors are grouped without duplicates, with fix suggestions.
- Revised Stability Score and a long-session risk warning.
- Two-column layout, snapshots with `.json` export/import, A → B comparison and AI prompt.
- Simplified Mode and an extended M2TW/M2EX noise filter.

**Improvements**
- The ImGui warning names the windows causing the errors.
- The comparison shows session duration and occurrences per minute.
- `⇄` button to swap snapshots.
- The right column scrolls on its own, with a subtle scrollbar.
- More accurate crash-risk wording (heavy disk writes or memory filling up).

**Fixes**
- ImGui errors are no longer counted almost twice.
- The noise filter now also applies to repeated messages, the timeline and Top 3.
- The same assert is no longer saved twice in a snapshot.

> Note: previously saved snapshots keep the old numbers. Re-analyze your logs before comparing.
