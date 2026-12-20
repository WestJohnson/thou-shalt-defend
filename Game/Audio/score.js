// The Bell and the Briar — 4/4, 125 BPM. One tick is a sixteenth note.
const BattleScore = (() => {
  'use strict';
  const step = .12, rate = 32000, cycle = 128, tau = Math.PI * 2;
  const banks = new WeakMap();

  // Short 16-bit one-shots and single-cycle instrument loops, shared across resumes.
  function instruments(ctx) {
    if (banks.has(ctx)) return banks.get(ctx);
    function sample(length, shape) {
      const buffer = ctx.createBuffer(1, length, rate), data = buffer.getChannelData(0);
      let peak = 0;
      for (let i = 0; i < length; i++) {
        data[i] = shape(i / rate, i / length);
        peak = Math.max(peak, Math.abs(data[i]));
      }
      for (let i = 0; i < length; i++) data[i] = Math.round(32767 * data[i] / peak) / 32768;
      return buffer;
    }
    const wave = (...partials) => sample(cycle, (_, phase) => partials.reduce(
      (sum, amp, h) => sum + amp * Math.sin(tau * phase * (h + 1)), 0));
    let seed = 17, last = 0;
    function noise() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    }
    const kit = {
      // Order horn, Grove flute, Free Cities reed. The last two lean off the beat.
      parts: [
        {key:62, lead:wave(1,.48,.29,.13,.09,.06,.04), drums:[0,8]},
        {key:60, lead:wave(1,.13,.08,0,.025), drums:[0,6,10]},
        {key:64, lead:wave(1,.05,.41,.02,.17,.06,.09), drums:[0,7,10]}
      ],
      harp: wave(1,.18,-.26,.025,.15,0,-.08,.04),
      bell: wave(1,.08,0,.28,0,0,.13,0,.05),
      bass: wave(1,.33,.21,.04,.08),
      kick: sample(8000, t => Math.sin(tau * (56*t + 3.1*(1-Math.exp(-49*t)))) * Math.exp(-19*t)),
      tom: sample(6400, t => Math.sin(tau * (128*t + 1.2*(1-Math.exp(-42*t)))) * Math.exp(-24*t)),
      snare: sample(6400, t => (noise() + .64*Math.sin(tau*187*t)) * Math.exp(-26*t)),
      hat: sample(2400, t => {
        const n = noise(), edge = n - last;
        last = n;
        return edge * Math.exp(-73*t);
      })
    };
    banks.set(ctx, kit);
    return kit;
  }

  // Written in D. Each bar pairs a triad with [tick, offset from D4, duration].
  const Dm = [0,3,7], Bb = [-4,0,3], G = [5,9,12];
  const A = [-5,-1,2], F = [3,7,10], C = [-2,2,5];
  const form = [
    // Gate call: dotted leap, repeated fifth, delayed fall.
    [Dm, [[0,0,3],[3,7,1],[4,7,2],[6,10,3],[9,7,2],[12,3,2],[14,2,2]]],
    [Bb, [[0,0,4],[5,3,1],[6,5,2],[8,3,3],[11,0,1],[12,-4,2],[14,0,2]]],
    [G,  [[0,5,3],[3,12,1],[4,12,2],[6,14,3],[9,12,2],[12,9,2],[14,7,2]]],
    [A,  [[0,11,4],[4,9,2],[6,7,2],[8,2,4],[13,5,1],[14,7,2]]],
    // The bell answers in descending thirds, then climbs back up.
    [F,  [[0,12,2],[2,10,2],[4,7,3],[7,3,1],[8,5,2],[10,7,5]]],
    [C,  [[0,5,3],[3,2,1],[4,-2,4],[9,0,1],[10,2,2],[12,5,2],[14,10,2]]],
    [Dm, [[0,7,2],[3,7,1],[4,3,2],[6,0,4],[10,2,2],[12,3,2],[14,7,2]]],
    [A,  [[0,5,2],[2,2,2],[4,-1,3],[7,-5,5],[14,2,1],[15,7,1]]],
    // Cloister: open up space for the harp.
    [Bb, [[0,8,6],[6,7,2],[8,3,6]]],
    [F,  [[2,3,2],[4,7,4],[8,10,5],[13,7,1],[14,5,2]]],
    [G,  [[0,9,6],[6,12,2],[8,14,4],[12,12,2],[14,9,2]]],
    [A,  [[0,7,5],[6,5,2],[8,2,4],[14,-1,2]]],
    // Turn the original leap up to the octave on its return.
    [Dm, [[0,0,3],[3,7,1],[4,7,2],[6,10,1],[7,12,3],[10,10,2],[12,7,4]]],
    [C,  [[0,5,3],[3,2,1],[4,5,2],[6,10,3],[9,14,2],[12,12,2],[14,10,2]]],
    [Bb, [[0,8,3],[3,7,1],[4,3,2],[6,0,3],[9,3,2],[12,5,2],[14,3,2]]],
    [A,  [[0,2,3],[3,5,1],[4,7,4],[8,11,3],[11,12,1],[12,14,2],[14,11,2]]],
    // High procession, then the low pickup back into the call.
    [G,  [[0,12,4],[4,9,2],[6,5,2],[8,9,4],[12,12,2],[14,14,2]]],
    [Dm, [[0,15,5],[5,14,1],[6,12,2],[8,7,3],[11,10,1],[12,12,4]]],
    [F,  [[0,10,3],[3,7,1],[4,3,2],[6,7,4],[10,10,2],[12,15,4]]],
    [C,  [[0,14,4],[4,12,2],[6,10,2],[8,5,4],[13,2,1],[14,5,2]]],
    [Bb, [[0,3,3],[3,0,1],[4,-4,2],[6,0,4],[10,3,2],[12,8,4]]],
    [G,  [[0,5,2],[2,9,2],[4,12,3],[7,14,1],[8,12,3],[12,9,4]]],
    [Dm, [[0,7,3],[3,3,1],[4,0,4],[8,7,2],[10,10,2],[12,12,3]]],
    [A,  [[0,11,3],[3,7,1],[4,2,4],[9,5,1],[10,2,2],[12,-1,3]]]
  ];

  // At vespers stretch the call, lower the Dorian sixth and let the bells ring.
  const vespers = [[0,0,4],[4,7,2],[6,8,2],[8,7,4],[12,3,2],[14,2,2]];
  const modal = (pitch, night) => night && pitch === 9 ? 8 : pitch;

  function create(ctx, out, position) {
    const kit = instruments(ctx), live = new Map(), bus = ctx.createGain();
    bus.connect(out);
    let next = position?.tick ?? 0, origin, stopped = false, lift = position?.lift ?? 0;
    function play(buffer, t, level, midi, length) {
      const src = ctx.createBufferSource(), amp = ctx.createGain();
      src.buffer = buffer;
      // WebKit can round a start one sample before its first gain event.
      // A unity default would pass the drum transient at full scale.
      amp.gain.value = 0;
      let duration = buffer.duration;
      if (midi !== undefined) {
        src.loop = true;
        src.playbackRate.value = 440 * 2 ** ((midi-69)/12) * buffer.duration;
        duration = length * step - .012;
        amp.gain.setValueAtTime(0, t);
        amp.gain.linearRampToValueAtTime(level, t + .009);
        const sustain = buffer === kit.harp || buffer === kit.bell ? .10 : .60;
        amp.gain.exponentialRampToValueAtTime(level * sustain, t + duration - .035);
      } else {
        amp.gain.setValueAtTime(level, t);
      }
      amp.gain.linearRampToValueAtTime(0, t + duration);
      src.connect(amp);
      amp.connect(bus);
      live.set(src, t);
      src.onended = () => {
        src.onended = null;
        src.disconnect();
        amp.disconnect();
        live.delete(src);
        if (stopped && !live.size) bus.disconnect();
      };
      src.start(t);
      src.stop(t + duration);
    }
    function update(side, night, finalWave) {
      if (stopped) return;
      const now = ctx.currentTime;
      origin ??= now + .016 - next * step;
      // Keep phase across long frame stalls, without firing old ticks in a burst.
      next = Math.max(next, Math.ceil((now - origin) / step));
      while (origin + next * step < now + .15) {
        const bar = Math.floor(next / 16) % form.length, tick = next % 16;
        const t = origin + next++ * step, [chord, melody] = form[bar];
        const {key, lead, drums} = kit.parts[side];
        const bridge = bar >= 8 && bar < 12, halfTime = night || bridge;
        const phrase = night && bar === 0 ? vespers : melody;
        // Count from the wave, not the loop. Drum pickups, then a counterline,
        // then the high octave; the original pulse stays locked to the battle.
        lift = finalWave ? Math.min(33, lift + 1) : 0;
        if (lift && tick % 4 === 3) play(kit.tom, t, tick % 8 === 3 ? .011 : .007);
        if (lift > 16 && tick % 4 === 1) {
          const degree = [2,1,0,1][(tick - 1) / 4];
          play(kit.harp, t, .008, key + modal(chord[degree], night), 2);
        }
        for (const [at, pitch, length] of phrase) if (at === tick) {
          const note = key + modal(pitch, night);
          play(lead, t, (tick % 4 ? .014 : .017) + lift * .0001, note, length);
          if (lift > 32) play(kit.bell, t, .005, note + 12, length);
        }

        const root = key - 24 + (chord[0] + 12) % 12;
        if (tick === 0 || tick === 8) play(kit.bass, t, .018, root, halfTime ? 6 : 4);
        if (tick === 6 || tick === 12) play(kit.bass, t, .014, root + 7, 2);
        if (tick % 4 === 2 || (bridge && tick % 4 === 0)) {
          const degree = [0,1,2,1,0,2,1,2][tick / 2];
          const note = key + modal(chord[degree], night);
          if (night) play(kit.bell, t, .006, tick % 8 === 2 ? note : note - 12, 5);
          else play(kit.harp, t, .009, note - 12, 3);
        }
        if (bridge ? !tick : drums.includes(tick)) play(kit.kick, t, .020);
        if (halfTime ? tick === 8 : tick % 8 === 4) play(kit.snare, t, night ? .009 : .013);
        if (tick % (night ? 8 : 4) === 2) play(kit.hat, t, .006);
        if (bar % 4 === 3 && (tick === 14 || tick === 15)) play(kit.snare, t, .008);
      }
    }
    function stop() {
      if (stopped) return;
      stopped = true;
      const now = ctx.currentTime, end = now + .032;
      // Requeue unplayed pickups after the pause instead of losing them or
      // starting the entire arrangement again whenever the player scouts.
      const tick = origin === undefined ? next : Math.max(0, Math.ceil((now-origin)/step));
      const bookmark = {tick, lift:Math.max(0, lift-Math.max(0,next-tick))};
      if (!live.size) { bus.disconnect(); return bookmark; }
      bus.gain.setValueAtTime(1, now);
      bus.gain.linearRampToValueAtTime(0, end);
      for (const [src, start] of live) {
        if (start <= now) src.stop(end);
        else {
          src.stop(now);
          src.onended(); // Do not depend on an ended event for a cancelled start.
        }
      }
      return bookmark;
    }
    return {update, stop};
  }
  return {create};
})();
