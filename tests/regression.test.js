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
    assert.equal(analysis.score, 90);
    assert.match(element('globalStatusSection').innerHTML, /No recognized critical errors detected/);
    assert.doesNotMatch(element('globalStatusSection').innerHTML, /game is stable/i);
    const prompt = context.__test.buildAiPrompt();
    assert.match(prompt, /\[REPEATED DIAGNOSTIC CONTEXT\]/);
    assert.match(prompt, /Possible trigger \/ preceding message at L5 \(repeated 101x\)/);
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
    assert.match(context.__test.buildAiPrompt(), /Origin unavailable: no identifiable preceding assertion\/exception message was found/);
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
    assert.equal(analysis.score, 80);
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

console.log('All regression tests passed.');
