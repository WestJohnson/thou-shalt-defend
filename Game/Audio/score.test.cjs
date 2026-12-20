'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');
const path = require('node:path').join(__dirname, 'score.js');
const sandbox = vm.createContext({}); // No document, network or wall-clock timers.
if (fs.existsSync(path)) vm.runInContext(fs.readFileSync(path, 'utf8'), sandbox);
const score = vm.runInContext('typeof BattleScore === "undefined" ? null : BattleScore', sandbox);
const step = .12, bar = 16 * step;

// Record what reaches the audio graph, without exporting internals of the score.
function recording() {
  const sources = [], pending = new Set(), output = {};
  function param(value) {
    const events = [];
    function set(v, t) { events.push([v, t]); return this; }
    return {value, events, setValueAtTime:set, linearRampToValueAtTime:set, exponentialRampToValueAtTime:set};
  }
  const node = {connect(to) { this.to = to; return to; }, disconnect() { this.to = null; }};
  const ctx = {
    currentTime:0,
    createBuffer(channels, length, rate) {
      const data = new Float32Array(length);
      return {duration:length/rate, getChannelData:() => data};
    },
    createGain:() => ({...node, gain:param(1)}),
    createBufferSource:() => ({...node, playbackRate:param(1),
      start(t) {
        this.time = t; this.scheduled = ctx.currentTime;
        const rate = this.playbackRate.events[0]?.[0] ?? this.playbackRate.value;
        if (this.loop) this.midi = Math.round(69 + 12 * Math.log2(rate / this.buffer.duration / 440));
        sources.push(this); pending.add(this);
      },
      stop(t) { this.end = t; }
    })
  };
  const player = score.create(ctx, output);
  function advance(time) {
    ctx.currentTime = time;
    for (const src of pending) if (src.end <= time) {
      pending.delete(src); src.onended?.();
    }
  }
  function play(seconds, side=0, night=0, final=false) {
    const start = ctx.currentTime;
    for (let i = 0; i/60 < seconds; ++i) {
      advance(start + i/60); player.update(side, night, final);
    }
    advance(start + seconds);
    return sources;
  }
  return {player, ctx, output, sources, pending, advance, play};
}

test('scouting and pause resume the musical phrase, not the opening call', () => {
  const r = recording();
  r.play(10.1);
  const position = r.player.stop();
  assert.ok(position?.tick > 80 && position.tick < 87, 'Lost score position');
  const next = score.create(r.ctx, r.output, position);
  next.update(0,0,false);
  r.advance(10.35);
  assert.ok(next.stop().tick > position.tick);
});

test('irregular frames never queue more than 150 ms or replay missed beats', () => {
  const r = recording();
  for (const t of [2.33, 2.33, 2.41, 2.5, 2.58, 125.15, 125.15, 125.21]) {
    r.advance(t);
    const count = r.sources.length;
    r.player.update(0, 0, false);
    assert.ok(r.sources.length - count <= 10, 'catch-up burst');
  }
  assert.ok(r.sources.some(n => n.scheduled >= 125));
  for (const n of r.sources) assert.ok(n.time >= n.scheduled && n.time <= n.scheduled + .15);
  const events = r.sources.filter(n => n.loop).map(n => `${n.time}:${n.midi}`);
  assert.equal(new Set(events).size, events.length);
});

test('stop fades the playing mix, cancels queued attacks and releases the graph', () => {
  const r = recording();
  r.play(.85);
  const active = [...r.pending].filter(n => n.time <= .85), queued = [...r.pending].filter(n => n.time > .85);
  assert.ok(active.length && queued.length);
  assert.equal(typeof r.player.stop, 'function');
  const bus = active[0].to.to;
  assert.equal(bus.to, r.output);
  const count = r.sources.length;
  r.player.stop();
  r.player.stop();
  const [level, time] = bus.gain.events.at(-1);
  assert.ok(level === 0 && time >= .865 && time <= .9);
  assert.ok(active.every(n => n.end <= .9));
  assert.ok(queued.every(n => n.end <= .85));
  r.play(2);
  assert.equal(r.sources.length, count);
  assert.equal(r.pending.size, 0);
  assert.ok(r.sources.every(n => n.to === null), 'including notes ended before stop');
  assert.equal(bus.to, null);
});

test('classic script plays the dotted Order call over a low D and sampled drums', () => {
  assert.equal(typeof score?.create, 'function', 'BattleScore.create must be available to the next script');
  const r = recording(), notes = r.play(bar - .16);
  const high = notes.filter(n => n.midi >= 62);
  assert.deepEqual(high.map(n => n.midi), [62,69,69,72,69,65,64]);
  assert.deepEqual(high.map(n => Math.round((n.time-high[0].time)/step)), [0,3,4,6,9,12,14]);
  assert.ok(notes.some(n => n.midi === 38));
  assert.ok(new Set(notes.filter(n => !n.loop).map(n => n.buffer)).size >= 3);
  for (const n of notes) {
    assert.ok(n.buffer.getChannelData(0).some(v => Math.abs(v) > .1));
    assert.ok(n.end > n.time && n.end - n.time <= bar);
  }
});

function bars(events) {
  const byBar = [];
  for (const n of events) {
    const tick = Math.round((n.time-events[0].time)/step);
    assert.ok(Math.abs(n.time-events[0].time-tick*step) < 1e-8, 'tick drift');
    (byBar[Math.floor(tick/16)] ??= []).push(n);
  }
  return byBar;
}

test('24-bar form answers, develops and reprises the call, then loops on time', () => {
  const music = bars(recording().play(25*bar - .16));
  const lead = music[0].find(n => n.midi === 62).buffer;
  const melody = music.map(notes => notes.filter(n => n.buffer === lead).map(n => n.midi));
  assert.deepEqual(melody[4].slice(0,4), [74,72,69,65], 'descending reply');
  assert.deepEqual(melody[12].slice(0,3), melody[0].slice(0,3));
  assert.notDeepEqual(melody[12], melody[0]);
  assert.ok(new Set(melody.map(String)).size >= 20);
  assert.ok(new Set(music.map(notes => Math.min(...notes.filter(n => n.loop).map(n => n.midi)))).size >= 5);
  assert.ok(new Set(music.flat().filter(n => n.loop).map(n => n.buffer)).size >= 3, 'inner harmony');
  assert.equal(music.length, 25);
  assert.equal(music[0].length, music[24].length);
  music[0].forEach((n, i) => {
    const repeat = music[24][i];
    assert.equal(n.buffer, repeat.buffer);
    assert.equal(n.midi, repeat.midi);
    assert.ok(Math.abs(repeat.time-n.time-24*bar) < 1e-8);
  });
});

test('Order, Grove and Free Cities state the theme in distinct keys, voices and rhythms', () => {
  const openings = [0,1,2].map(side => recording().play(2*bar - .16, side));
  const soloists = openings.map(notes => notes.find(n => n.loop && n.midi >= 60));
  assert.deepEqual(soloists.map(n => n.midi), [62,60,64]);
  const timbres = soloists.map(n => String(n.buffer.getChannelData(0)));
  assert.equal(new Set(timbres).size, 3);
  const accents = openings.map(notes => notes.filter(n => !n.loop).map(n => n.time).join());
  assert.equal(new Set(accents).size, 3);
});

test('night gives each faction a minor IV, a changed call and a half-time backbeat', () => {
  for (const [side, key] of [62,60,64].entries()) {
    const [day, night] = [0,1].map(light => bars(recording().play(3*bar - .16, side, light)));
    const high = notes => notes.filter(n => n.midi >= key).map(n => n.midi - key);
    assert.notDeepEqual(high(day[0]), high(night[0]));
    assert.ok(high(day[2]).includes(9));
    assert.ok(high(night[2]).includes(8) && !high(night[2]).includes(9));
    const drums = notes => notes.filter(n => !n.loop).length;
    assert.ok(drums(night[0]) < drums(day[0]));
  }
});

test('final wave builds in layers across the loop without restarting the score', () => {
  const base = bars(recording().play(28*bar - .16));
  const r = recording();
  r.play(23*bar - .16);
  r.play(4*bar, 0, 0, true);
  const battle = bars(r.play(bar));
  const extra = battle.map((notes, i) => notes.length - base[i].length);
  assert.equal(extra[22], 0);
  assert.ok(extra[23] > 0, 'marching pulse starts');
  assert.ok(extra[24] > extra[23], 'counterline joins');
  assert.ok(extra[25] > extra[24], 'octave reinforcement joins');
  assert.ok(extra[26] > extra[24], 'lift holds');
  assert.equal(extra[27], 0);
  for (let i=23; i<=26; ++i) {
    const highest = notes => Math.max(...notes.filter(n => n.loop).map(n => n.midi));
    if (i >= 25) assert.equal(highest(battle[i]), highest(base[i]) + 12);
    for (const n of base[i]) assert.ok(battle[i].some(b => b.time === n.time && b.midi === n.midi));
  }
});

// Optional macOS check: node Audio/score.test.cjs --render. No game build, files,
// speakers or downloads. Drive the real WebKit audio clock in 80 ms slices.
async function render() {
  const rate = 48000, results = [];
  for (const side of [0,1,2]) for (const night of [0,1]) {
    const ctx = new OfflineAudioContext(1, 52 * rate, rate);
    const music = BattleScore.create(ctx, ctx.destination), frames = [];
    music.update(side, night, false);
    for (let i=1; i<=640; ++i) frames.push(ctx.suspend(i * .08));
    const output = ctx.startRendering();
    for (const frame of frames) {
      await frame;
      if (ctx.currentTime >= 51.2) music.stop();
      else music.update(side, night, ctx.currentTime >= 42);
      await ctx.resume();
    }
    const samples = (await output).getChannelData(0);
    function rms(from, to) {
      let sum = 0;
      for (const x of samples.subarray(Math.round(from*rate), Math.round(to*rate))) sum += x*x;
      return Math.sqrt(sum / ((to-from)*rate));
    }
    let peak = 0;
    for (const x of samples) peak = Math.max(peak, Math.abs(x));
    results.push({side,night,peak,normal:rms(0,42),seam:rms(46,46.25),final:rms(46.5,51),tail:rms(51.25,52)});
  }
  return results;
}

if (process.argv.includes('--render')) test('WebKit: mix headroom, loop, lift and silent tail', () => {
  const script = `${fs.readFileSync(path, 'utf8')}
    window.done = '';
    (${render})().then(v => window.done = JSON.stringify(v), e => window.done = String(e) + e.stack);
    window.done;`;
  const host = `function run(argv) {
    ObjC.import('AppKit'); ObjC.import('WebKit');
    const config = $.WKWebViewConfiguration.alloc.init;
    config.websiteDataStore = $.WKWebsiteDataStore.nonPersistentDataStore;
    const web = $.WKWebView.alloc.initWithFrameConfiguration($.NSMakeRect(0,0,10,10), config);
    function evaluate(source) {
      let value = null;
      web.evaluateJavaScriptCompletionHandler(source, (v,e) => { value = v.js ?? e.description.js; });
      while (value === null) $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(.04));
      return value;
    }
    let result = evaluate(argv[0]);
    while (!result) result = evaluate('window.done');
    return result;
  }`;
  const text = require('node:child_process').execFileSync('osascript',
    ['-l','JavaScript','-e',host,script], {encoding:'utf8',timeout:90000});
  assert.ok(text.startsWith('['), text);
  const results = JSON.parse(text);
  console.table(results);
  assert.equal(results.length, 6);
  for (const mix of results) {
    assert.ok(mix.peak < .10 && mix.normal > .004 && mix.seam > .004);
    assert.ok(mix.final > mix.normal);
    assert.equal(mix.tail, 0);
  }
});
