const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1] +
    '\nwindow.__test = { analyzeLog, buildAiPrompt, setLanguage: lang => { currentLang = lang; } };';
const elements = new Map();
function element(id) {
    if (!elements.has(id)) {
        elements.set(id, {
            addEventListener() {},
            classList: { add() {}, remove() {}, toggle() {} },
            style: {},
            scrollIntoView() {},
            textContent: '',
            innerHTML: '',
            value: '',
            placeholder: ''
        });
    }
    return elements.get(id);
}
const document = {
    body: { classList: { toggle() {} } },
    getElementById: element,
    querySelectorAll: () => [],
    createElement: () => element('created'),
    title: ''
};
const context = { document, console, URL, Blob, setTimeout, clearTimeout };
context.window = context;
vm.runInNewContext(script, context, { filename: 'index.html' });
context.__test.setLanguage('en');

function analyze(text) {
    context.__test.analyzeLog(text, 'regression.log');
    return context.lastAnalysis;
}

function assertionBlock(message = 'Assertion failed: synthetic test condition') {
    return [
        ...(message ? [message] : []),
        'at src/core/system/assert.cpp (477): Core::RetailAssertLog+187',
        'at src/game/romans_seh.cpp (61): WinMainExceptionHandled+11',
        'at src/game/romans.cpp (698): WinMain+AEA'
    ];
}

function test(name, fn) {
    fn();
    console.log(`ok - ${name}`);
}

test('101 repeated M2TW frames form one diagnostic warning and one score penalty', () => {
    const lines = [
        'Log context begins',
        'Loading campaign',
        'Current directory: /home/alex/games/medieval2',
        'Before assertion',
        ...Array.from({ length: 101 }, () => assertionBlock()).flat()
    ];
    const analysis = analyze(lines.join('\n'));
    assert.equal(analysis.repeatedDiagnostics.length, 1);
    assert.equal(analysis.repeatedDiagnostics[0].count, 101);
    assert.equal(analysis.warnings.filter(w => /Repeated diagnostic block/.test(w)).length, 1);
    assert.equal(analysis.timeline.filter(e => e.type === 'REPEATED DIAGNOSTIC').length, 1);
    assert.equal(analysis.score, 95);
    assert.match(element('globalStatusSection').innerHTML, /No recognized critical errors detected/);
    assert.doesNotMatch(element('globalStatusSection').innerHTML, /game is stable/i);
    const prompt = context.__test.buildAiPrompt();
    assert.match(prompt, /\[REPEATED DIAGNOSTIC CONTEXT\]/);
    assert.match(
        prompt,
        /Associated error message at L5 \(repeated 101x\)/
    );
    assert.match(prompt, /Representative raw block:[\s\S]*L5: Assertion failed: synthetic test condition/);
    assert.match(prompt, /Context before first occurrence:[\s\S]*L4: Before assertion/);
    assert.match(prompt, /Current directory: \/home\/user\/games\/medieval2/);
    assert.match(prompt, /first at L5; last at L405/);
    assert.match(prompt, /Timeline warning events: 1/);
    assert.match(prompt, /Analyzer warning groups: 1/);
    assert.doesNotMatch(prompt, /0 individual event/);
});

test('repeated stack without a recognizable message reports unavailable origin', () => {
    const lines = Array.from({ length: 101 }, () => assertionBlock(''));
    const analysis = analyze(lines.join('\n'));
    assert.equal(analysis.repeatedDiagnostics.length, 1);
    assert.equal(analysis.repeatedDiagnostics[0].precedingMessage, null);
    assert.match(analysis.warnings[0], /originating message could not be determined/i);
    assert.match(
        context.__test.buildAiPrompt(),
        /Origin unavailable: no identifiable associated assertion\/exception message was found/
    );
});

test('Romanian repeated-diagnostic warning stays localized and does not label frames as a crash', () => {
    context.__test.setLanguage('ro');
    const analysis = analyze(Array.from({ length: 101 }, () => assertionBlock()).flat().join('\n'));
    assert.equal(analysis.criticals.length, 0);
    assert.match(analysis.warnings[0], /Bloc diagnostic repetat/);
    assert.match(analysis.warnings[0], /nu este confirmat drept cauză/);
    assert.doesNotMatch(analysis.warnings[0], /crash|harmless/i);
    context.__test.setLanguage('en');
});

test('unrelated repeated messages remain separate warning groups', () => {
    const lines = [
        ...Array(101).fill('Repeated independent message A'),
        ...Array(101).fill('Repeated independent message B')
    ];
    const analysis = analyze(lines.join('\n'));
    assert.equal(analysis.repeatedMessages.length, 2);
    assert.equal(analysis.warnings.filter(w => /Repeated message/.test(w)).length, 2);
    assert.equal(analysis.timeline.filter(e => e.type === 'REPEATED MESSAGE').length, 2);
    assert.equal(analysis.score, 90);
    assert.equal((context.__test.buildAiPrompt().match(/Repeated non-stack-frame message:/g) || []).length, 2);

    analyze([
        ...Array(101).fill('Repeated sample A'),
        ...Array(101).fill('Repeated sample B'),
        ...Array(101).fill('Repeated sample C'),
        ...Array(101).fill('Repeated sample D')
    ].join('\n'));
    assert.equal((context.__test.buildAiPrompt().match(/Repeated non-stack-frame message:/g) || []).length, 3);
});

test('ordinary short stack does not trigger a repeated-loop warning', () => {
    const analysis = analyze(assertionBlock().join('\n'));
    assert.equal(analysis.repeatedDiagnostics.length, 0);
    assert.equal(analysis.repeatedMessages.length, 0);
    assert.equal(analysis.warnings.filter(w => /Repeated diagnostic|Repeated message/.test(w)).length, 0);
});

test('large-log warning is emitted once, separately from grouped repetition', () => {
    const analysis = analyze(Array.from({ length: 10001 }, (_, i) => `unique log line ${i}`).join('\n'));
    assert.equal(analysis.warnings.filter(w => /Abnormally large log/.test(w)).length, 1);
});

test('full-session duration remains wall-clock span and fragments remain lower bounds', () => {
    const full = analyze([
        '18:00:00.000 system log start',
        '18:00:00.000 first event',
        '18:02:00.000 last event'
    ].join('\n')).sessionRate;
    assert.equal(full.durationMin, 2);
    assert.equal(full.fragment, false);
    assert.ok(full.linesPerMin > 0);

    const partial = analyze([
        '18:00:00.000 event from an existing session',
        '18:02:00.000 later event'
    ].join('\n')).sessionRate;
    assert.equal(partial.durationMin, 2);
    assert.equal(partial.fragment, true);
    assert.equal(partial.linesPerMin, null);
});

test('missing DLL and Lua detections remain active', () => {
    const dll = analyze('err:module:import_dll Library mfc140.dll (needed by game.exe) not found');
    assert.ok(dll.missingDlls.includes('mfc140.dll'));
    assert.ok(dll.criticals.some(item => /Missing Wine DLLs/.test(item)));

    const lua = analyze('mods/script.lua:42: attempt to index a nil value (global "x")');
    assert.ok(lua.contexts.lua.length > 0);
    assert.ok(lua.criticals.some(item => /Lua Runtime Exception/.test(item)));
});

test('real M2TW stack tails and variants form one diagnostic family', () => {
    function effectBlock(unitDbLine) {
        return [
            '18:07:18.068 [core.assert] [fatal] ERROR: src\\game\\special_ability\\AreaEffects.cpp(170)',
            'ERROR: Failed to find effect (ae_holy_inspiration).',
            'at   src/core/system/assert.cpp (477): Core::RetailAssertLog+187',
            'at   src/game/special_ability/areaeffects.cpp (170): SpecialAbilities::AreaEffectDB::FindEffectNode+18D',
            `at   src/game/unit_db.cpp (${unitDbLine}): UNIT_DB::pr_create+225`,
            'at   f:/1/s/src/vctools/crt/vcstartup/src/startup/exe_common.inl (288): static int __scrt_common_main_seh()+109',
            'at 0x00006FFFFFE81649 (File and line number not available): (Function name unavailable)',
            'at 0x00006FFFFFF00E0F (File and line number not available): (Function name unavailable)'
        ];
    }

    const lines = [
        ...Array.from({ length: 120 }, () => effectBlock(4454)).flat(),
        ...Array.from({ length: 60 }, () => effectBlock(4466)).flat(),
        ...Array.from({ length: 25 }, () => effectBlock(4500)).flat()
    ];

    const analysis = analyze(lines.join('\n'));

    assert.equal(analysis.repeatedDiagnostics.length, 1);

    const group = analysis.repeatedDiagnostics[0];
    assert.equal(group.count, 205);
    assert.equal(group.precedingMessageCount, 205);
    assert.equal(group.variantCount, 3);
    assert.equal(group.frameCount, 6);

    // Headerul, mesajul și toate cadrele au fost consumate o singură dată.
    assert.equal(analysis.repeatedMessages.length, 0);
    assert.equal(
        analysis.warnings.filter(w => /Repeated diagnostic block/.test(w)).length,
        1
    );
    assert.doesNotMatch(analysis.warnings[0], /undefined/);
    assert.equal(analysis.score, 95);

    const prompt = context.__test.buildAiPrompt();
    assert.match(prompt, /Associated assertion header at L1/);
    assert.match(prompt, /Associated error message at L2 \(repeated 205x\)/);
    assert.match(
        prompt,
        /Stack variants grouped under the same assertion\/message family: 3/
    );
    assert.doesNotMatch(prompt, /Repeated non-stack-frame message/);
});

test('M2EX startup preamble before the launch marker does not imply a fragment', () => {
    const preamble = Array.from({ length: 12 }, (_, index) =>
        `18:06:47.${String(index).padStart(3, '0')} ` +
        `[core.options] [warning] startup option ${index}`
    );

    const full = analyze([
        ...preamble,
        '18:06:48.286 [system.rpt] [info] ==== system log start, build date: test ===',
        '18:06:48.286 [system.rpt] [info] Mod: mods/Silmarillion_Total_War',
        '18:06:53.720 [system.rpt] [info] first session event',
        '18:25:35.981 [system.log] [info] close_game'
    ].join('\n')).sessionRate;

    assert.equal(full.durationMin, 18.8);
    assert.equal(full.fragment, false);
    assert.equal(full.multiSessions, false);
    assert.ok(full.linesPerMin > 0);

    // Fără marker de pornire, intervalul rămâne doar o limită inferioară.
    const partial = analyze([
        '18:00:00.000 event without a confirmed session start',
        '18:02:00.000 later event'
    ].join('\n')).sessionRate;

    assert.equal(partial.durationMin, 2);
    assert.equal(partial.fragment, true);
    assert.equal(partial.linesPerMin, null);
});

// ---------------- v6.0 ----------------

const clock = seconds => {
    const pad = (n, w = 2) => String(n).padStart(w, '0');
    return `03:${pad(Math.floor(seconds / 60))}:${pad(Math.floor(seconds % 60))}.000`;
};

function m2exSession(bodyCount, minutes, makeLine) {
    return [
        `${clock(0)} [system.rpt] [info] ==== system log start, build date: test ===`,
        `${clock(0)} [system.rpt] [info] M2EX x64`,
        `${clock(0)} [system.rpt] [info] Mod: mods/Divide_and_Conquer_EUR`,
        ...Array.from({ length: bodyCount }, (_, i) => makeLine(i, clock(i * minutes * 60 / bodyCount))),
        `${clock(minutes * 60)} [system.log] [info] close_game`
    ].join('\n');
}

const imguiDummy = (i, time) =>
    `${time} [script.hooks] [error] ImGui reported a recoverable error while a script drew: [${i}] [imgui-error] In window 'cardcheck': Code uses SetCursorPos()/SetCursorScreenPos() to extend window/parent boundaries.\n` +
    'Please submit an item e.g. Dummy() afterwards in order to grow window/parent boundaries.';

const imguiPop = (i, time) =>
    `${time} [script.hooks] [error] ImGui reported a recoverable error while a script drew: [${i}] [imgui-error] In window 'swapBG_1a': Missing PopStyleColor()`;

const allHtml = () => [...elements.values()].map(e => e.innerHTML).join('\n');

test('v6: long noisy session with clean exit is a flood risk, not a crash', () => {
    const analysis = analyze(m2exSession(21000, 15, (i, time) => imguiDummy(i, time) + `\n${time} [script.log] [info] turn step ${i}`));
    assert.equal(analysis.criticals.length, 0);
    assert.equal(analysis.isLongSessionRisk, true);
    assert.ok(analysis.score >= 55 && analysis.score <= 75, `score ${analysis.score}`);
});

test('v6: clean session after the fix scores 100', () => {
    const analysis = analyze(m2exSession(400, 6, (i, time) => `${time} [script.log] [info] event ${i}`));
    assert.equal(analysis.criticals.length, 0);
    assert.equal(analysis.isLongSessionRisk, false);
    assert.equal(analysis.score, 100);
});

test('v6: ImGui errors are counted once, with windows and a fix recommendation', () => {
    const analysis = analyze(m2exSession(40, 2, (i, time) => (i < 30 ? imguiDummy(i, time) : imguiPop(i, time))));
    assert.equal(analysis.totalImguiCount, 40);
    const html = allHtml();
    assert.match(html, /cardcheck<\/code> \(30x\)/);
    assert.match(html, /swapBG_1a<\/code> \(10x\)/);
    assert.match(html, /ImGui\.Dummy\(0, 0\)/);
});

test('v6: snapshots compare score, lines, groups and per-minute rates', () => {
    const before = context.buildSnapshotFromAnalysis(
        analyze(m2exSession(100, 10, (i, time) => imguiDummy(i, time))), 'before');
    const after = context.buildSnapshotFromAnalysis(
        analyze(m2exSession(20, 2, (i, time) => `${time} [script.log] [info] event ${i}`)), 'after');
    const diff = context.compareSnapshots(before, after);

    assert.equal(diff.scoreDelta, after.stats.stabilityScore - before.stats.stabilityScore);
    assert.equal(diff.linesDelta, after.stats.totalLines - before.stats.totalLines);
    assert.ok(diff.resolved.some(g => g.key === 'IMGUI:StackMismatch' && g.count === 100));
    assert.equal(diff.added.length, 0);
    assert.equal(context.perMinute(100, before), '10');

    const prompt = context.buildDiffAiPrompt(diff);
    assert.match(prompt, /Between "before"/);
    assert.match(prompt, /Session duration \(min\): 10 -> 2/);
});

console.log('All regression tests passed.');
