'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const names = require('../names.json');
const {Battle, rosters, stages} = require('../battle.cjs');
const ids = [...Array(40).keys(), 45, 46];
const defenders = rosters.flat();
const invaders = new Set(rosters.flatMap((_, side) => stages.flatMap((_, chapter) =>
  new Battle(side, chapter).plan.map(e => e.id))));

test('one distinct, dry one-shot prompt per playable or scheduled combat ID', () => {
  const combat = new Set([...defenders.map(([id]) => id), ...invaders]);
  assert.deepEqual([...combat].sort((a, b) => a - b), ids);
  const file = path.join(__dirname, 'effects.json');
  assert.ok(fs.existsSync(file), 'missing effects.json prompt bank');
  const entries = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(entries.map(e => e.id).sort((a, b) => a - b), ids);
  const motifs = new Set();
  for (const {id, name, prompt, ...extra} of entries) {
    assert.deepEqual(extra, {});
    assert.equal(name, names[id]);
    assert.match(prompt, /^[ -~]{1,200}$/);
    for (const word of ['single', 'close', 'dry', 'immediate attack', 'one second', 'no speech', 'no background']) {
      assert.ok(prompt.toLowerCase().includes(word), `${name}: ${word}`);
    }
    motifs.add(prompt.toLowerCase().replace(name.toLowerCase(), '').split('.')[0]);
  }
  assert.equal(motifs.size, ids.length);
});

const vm = require('node:vm');
function load() {
  const file = path.join(__dirname, 'effects.js');
  assert.ok(fs.existsSync(file), 'missing effects.js classic script');
  return vm.runInNewContext(`${fs.readFileSync(file, 'utf8')}\n;UnitSfx`, {}, {filename:file});
}

// Node has no Web Audio device. Capture the actual mono PCM passed to the
// source and its scheduling calls, not a second implementation of the synth.
function capture() {
  const out = {}, starts = [];
  const ctx = {
    currentTime: 2, sampleRate: 48000,
    createBuffer(channels, length, sampleRate) {
      assert.equal(channels, 1);
      assert.ok(sampleRate >= 22050 && sampleRate <= 48000);
      const data = new Float32Array(length);
      return {sampleRate, length, duration:length / sampleRate,
        getChannelData(index) { assert.equal(index, 0); return data; }};
    },
    createBufferSource() {
      return {
        connect(target) { assert.equal(this.output, undefined); this.output = target; },
        start(time) { starts.push(this); this.startTime = time; },
        stop(time) { this.stopTime = time; }
      };
    }
  };
  return {ctx, out, starts};
}

function peak(data, from=0, to=data.length) {
  let max = 0;
  for (let i = from; i < to; i++) max = Math.max(max, Math.abs(data[i]));
  return max;
}

function render(sfx, device, id, kind, when=2.375) {
  const {ctx, out, starts} = device;
  const key = `${names[id]} ${kind}`;
  sfx.play(ctx, out, id, kind, when);
  assert.equal(starts.length, 1, key);
  const source = starts.pop();
  const {buffer, startTime, stopTime} = source;
  assert.equal(source.output, out, key);
  assert.equal(startTime, Math.max(ctx.currentTime, when), key);
  assert.ok(!source.loop && buffer.duration > 0 && buffer.duration <= 1, key);
  assert.ok(Math.abs(stopTime - startTime - buffer.duration) < .00001, key);
  const data = buffer.getChannelData(0);
  assert.ok(Math.abs(data[0]) < .00001 && Math.abs(data.at(-1)) < .00001, key);
  const max = peak(data);
  assert.ok(max > .018 && max <= .08, `${key} peak ${max}`);
  assert.ok(peak(data, 0, Math.ceil(buffer.sampleRate * .01)) > .004, `${key} late onset`);
  return data;
}

test('Brother Bonk schedules a book impact with a separate halo rebound on the supplied bus', () => {
  const device = capture();
  const data = render(load(), device, 4, 'shot');
  const frames = data.length;
  assert.ok(peak(data, Math.floor(.3 * frames), Math.floor(.5 * frames)) > .008, 'missing halo');
  assert.ok(peak(data, Math.floor(.22 * frames), Math.floor(.28 * frames)) < .005, 'no space after thump');
});

// A gain-independent rhythm fingerprint, not a byte hash: changing the seed
// or transposing a generic beep should not count as a new performance.
function contour(data) {
  const bins = [];
  for (let i = 0; i < data.length; i += 480) {
    let energy = 0;
    for (let j = i; j < Math.min(data.length, i + 480); j++) energy += data[j] ** 2;
    bins.push(Math.sqrt(energy));
  }
  const max = Math.max(...bins);
  return bins.map(x => Math.round(12 * x / max).toString(16)).join('').replace(/0+$/, '');
}

function brightness(data) {
  let energy = 0, edges = 0;
  for (let i = 1; i < data.length; i++) {
    energy += data[i] ** 2;
    edges += (data[i] - data[i-1]) ** 2;
  }
  return Math.sqrt(edges / energy);
}

test('each combatant has a distinct attack rhythm; spray, bell and wood differ in texture', t => {
  const sfx = load(), device = capture();
  const shots = new Map(ids.map(id => [id, render(sfx, device, id, 'shot')]));
  const shapes = new Map();
  for (const [id, data] of shots) {
    const shape = contour(data);
    assert.ok(!shapes.has(shape), `${names[id]} shares ${shape} with ${names[shapes.get(shape)]}`);
    shapes.set(shape, id);
  }
  const spray = shots.get(5), bell = shots.get(12), oak = shots.get(20);
  assert.ok(brightness(spray) > 2 * brightness(oak), 'spray lacks high-frequency detail');
  assert.ok(bell.length > 2 * spray.length, 'bell needs a sustained tail');
  t.diagnostic(`${shapes.size} distinct normalized attack envelopes`);
});

const kinds = ['place','shot','gain','heal','fall','kill','arrival','enemyHit','breach'];

test('each event has its own articulation without masking the unit; offline mix has headroom', t => {
  const sfx = load(), device = capture();
  const gestures = new Map(kinds.map(kind => [kind, new Set()]));
  let loudest = 0, longest = 0, total = 0, minRms = Infinity;
  for (const id of ids) {
    const signatures = new Set();
    for (const kind of kinds) {
      const data = render(sfx, device, id, kind);
      const signature = `${contour(data)}:${brightness(data).toFixed(2)}`;
      assert.ok(!signatures.has(signature), `${names[id]}: indistinguishable ${kind}`);
      signatures.add(signature);
      gestures.get(kind).add(signature);
      let sum = 0;
      for (const sample of data) sum += sample * sample;
      minRms = Math.min(minRms, Math.sqrt(sum / data.length));
      loudest = Math.max(loudest, peak(data));
      longest = Math.max(longest, data.length / 24000);
      total++;
    }
  }
  for (const [kind, shapes] of gestures) assert.equal(shapes.size, ids.length, kind);
  assert.ok(minRms > .001, 'inaudibly thin transient');
  // Stronger than sampling a particular chord: even twelve coincident peaks
  // of the loudest voice cannot clip at unity gain before resampling.
  assert.ok(12 * loudest < 1);
  t.diagnostic(`${total} PCM renders: longest ${longest.toFixed(3)}s, min RMS ${minRms.toFixed(5)}, peak ${loudest.toFixed(4)}, 12-voice bound ${(12*loudest).toFixed(4)}`);
});

test('repeated attacks reuse PCM within a context, never the scheduled source or another bus', () => {
  const sfx = load(), a = capture(), b = capture();
  sfx.play(a.ctx, a.out, 31, 'shot');
  const first = a.starts.pop();
  assert.equal(first.startTime, a.ctx.currentTime);
  a.out = {};
  sfx.play(a.ctx, a.out, 31, 'shot', 0);
  const next = a.starts.pop();
  assert.equal(next.output, a.out);
  assert.equal(next.startTime, a.ctx.currentTime);
  assert.notEqual(first, next);
  assert.ok(first.buffer === next.buffer, 'crossbow PCM resynthesized on second shot');
  sfx.play(b.ctx, b.out, 31, 'shot');
  assert.ok(b.starts.pop().buffer !== first.buffer, 'retained PCM across contexts');
});

test('non-combat IDs and unrelated or missing events do not produce a generic sound', () => {
  const sfx = load(), {ctx, out, starts} = capture();
  sfx.play(ctx, out, 4, 'arrival');
  starts.pop();
  for (const id of [40,41,42,43,44,47,-1,undefined,'4']) sfx.play(ctx, out, id, 'arrival');
  for (const kind of ['wave', 'income', undefined]) sfx.play(ctx, out, 4, kind);
  assert.equal(starts.length, 0);
});
