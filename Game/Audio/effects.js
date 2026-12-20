'use strict';
// The caller owns the context, bus and scheduling. Synthesize a dry mono hit
// into a single Web Audio buffer so overlapping attacks need one source each.
const UnitSfx = (() => {
  const rate = 24000, ms = rate / 1000;

  function synth(ctx, id, kind) {
    const mix = new Float32Array(rate);
    let stretch = 1, pitch = 1, level = .058;
    let end = 0, seed = 0x178a652b ^ id;

    // Layers: onset and length (ms), start and end (Hz), weight, articulation.
    // The pitch settles faster than the body; a little FM gives the leading
    // edge of a strike extra partials without brightening its whole decay.
    function tone(at, length, from, to, weight, bite=0, rise=2) {
      const offset = Math.round(at * ms * stretch), n = Math.round(length * ms * stretch);
      from *= pitch; to *= pitch;
      end = Math.max(end, offset + n);
      let phase = 0;
      for (let i = 0; i < n; i++) {
        const t = 1 - i / n, decay = t * t * t;
        const env = Math.min(1, i / (rise * ms)) * decay;
        phase += (to + (from - to) * decay) * (2 * Math.PI / rate);
        mix[offset+i] += weight * env * Math.sin(phase + bite * decay * Math.sin(phase * 2.13));
      }
    }

    // Seeded noise through a sweeping state-variable bandpass. Damping sets
    // the width: narrow for a scrape, broad for paper, grit or a burst of air.
    function noise(at, length, from, to, weight, damping=1.2, rise=1) {
      const offset = Math.round(at * ms * stretch), n = Math.round(length * ms * stretch);
      from *= pitch; to *= pitch;
      end = Math.max(end, offset + n);
      const start = Math.tan(Math.PI * from / rate), finish = Math.tan(Math.PI * to / rate);
      let band = 0, low = 0;
      for (let i = 0; i < n; i++) {
        seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
        const t = 1 - i / n, g = finish + (start - finish) * t * t;
        const v = (band + g * (seed / 2147483648 - low)) / (1 + g * (g + damping));
        low += 2 * g * v;
        band = 2 * v - band;
        mix[offset+i] += weight * v * Math.min(1, i / (rise * ms)) * t * t;
      }
    }

    // Play the gesture in real time. Then shape the player's or invader's
    // own material: tighten hits, let falls sag, leave heal/gain in tune.
    switch (kind) {
      case 'shot': break; // Unadorned attack.
      case 'place':
        tone(0, 118, 196, 92, .62);
        noise(56, 67, 1680, 712, .47);
        stretch = .85; pitch = 1.07; level = .056;
        break;
      case 'gain':
        tone(88, 161, 1039, 1047, .39, .15);
        tone(168, 240, 1560, 1568, .37);
        level = .047;
        break;
      case 'heal':
        tone(33, 340, 645, 660, .35, .13, 51);
        tone(154, 389, 866, 880, .45, 0, 61);
        stretch = 1.1; level = .05;
        break;
      case 'fall':
        noise(13, 305, 1850, 247, .65, .68, 13);
        tone(94, 280, 251, 59, .64, .52);
        stretch = 1.13; pitch = .69; level = .058;
        break;
      case 'kill':
        noise(0, 91, 2440, 390, .54);
        tone(69, 157, 739, 1175, .47, .35);
        stretch = .74; pitch = .83; level = .043;
        break;
      case 'arrival':
        tone(0, 150, 155, 84, .42, .74);
        tone(120, 171, 193, 91, .56, .65);
        stretch = 1.04; pitch = .92; level = .045;
        break;
      case 'enemyHit':
        noise(0, 48, 3160, 710, .68);
        tone(4, 93, 281, 121, .61, .87);
        stretch = .66; pitch = .95; level = .048;
        break;
      case 'breach':
        noise(0, 185, 2290, 380, .83);
        tone(19, 361, 370, 133, .58, 1.24);
        tone(191, 335, 260, 89, .73, 1.56);
        stretch = 1.16; pitch = .79; level = .074;
        break;
      default: return;
    }

    // Order: leather, brass and glass. The spacing of each secondary hit
    // belongs to the character, not to the current battle action.
    switch (id) {
      case 0: // Cinder Seraph: heavy downbeat, hot air, ember spits.
        tone(0, 157, 354, 87, .8, 1.3);
        noise(0, 298, 830, 3900, 1.5, .9, 9);
        noise(67, 26, 5900, 3100, .63);
        noise(114, 41, 4700, 2400, .46);
        break;
      case 1: // All-Seeing Wheel: accelerating teeth on a spinning rim.
        tone(0, 348, 392, 1318, .6, .74, 6);
        noise(0, 214, 1760, 5100, .45, .48);
        for (const at of [12, 71, 111, 138, 156]) tone(at, 26, 2240, 1870, .4, 1.1, 1);
        break;
      case 2: // Fourfold Guardian: four interlocking shield plates.
        for (const [i, at] of [0, 57, 103, 149].entries()) {
          noise(at, 39, 3400, 660, .72);
          tone(at, 120, 464 - 60*i, 201 - 35*i, .7, 1.65);
        }
        tone(152, 240, 712, 695, .33, .8);
        break;
      case 3: // Biblically Accurate Angel: feather rush, splitting glass chord.
        noise(0, 196, 3500, 550, .96, .84);
        tone(4, 339, 688, 740, .58, .2, 12);
        tone(23, 319, 1080, 1109, .39, .26, 12);
        tone(49, 414, 1460, 1482, .26, 0, 14);
        tone(63, 298, 1505, 1492, .23, 0, 10);
        break;
      case 4: // Brother Bonk: pages, leather cover, then the halo catches up.
        noise(0, 49, 3300, 850, .85);
        tone(1, 93, 264, 92, 1, .35);
        tone(82, 176, 1420, 1260, .37, .22);
        break;
      case 5: // Holy Water Sprinkler: narrow jet, then two droplets.
        noise(0, 114, 6200, 2900, 1.24, .85);
        tone(0, 34, 1620, 720, .32, .9);
        tone(39, 66, 718, 1518, .5);
        tone(91, 81, 1230, 2240, .35);
        break;
      case 6: // Collection Plate: coin skips on the rim, plate sings below.
        noise(0, 36, 4200, 2430, .8);
        tone(0, 285, 792, 783, .54, .53);
        tone(2, 126, 1965, 1958, .65, .34);
        tone(66, 97, 2345, 2339, .54, .46);
        tone(105, 215, 2630, 2616, .43);
        break;
      case 7: // Sister Superior: ruler crack and springy flex.
        noise(0, 35, 4800, 680, 1.14);
        tone(1, 63, 534, 249, .79, 1.06);
        tone(32, 137, 193, 392, .56, .47);
        break;
      case 8: // Confessional Booth: panel slam, hollow body, loose latch.
        noise(0, 89, 1520, 310, .93, .67);
        tone(0, 253, 173, 78, 1, .45);
        tone(6, 159, 314, 268, .53);
        for (const at of [83, 107, 156]) tone(at, 46, 1220, 983, .32, 1.86);
        break;
      case 9: // Choir Boys: staggered little organ pipes, no voices.
        noise(0, 217, 2670, 970, .63, .6);
        tone(0, 253, 486, 494, .67, .22, 16);
        tone(19, 273, 613, 622, .52, .16, 14);
        tone(48, 256, 754, 740, .47, .3, 21);
        break;
      case 10: // The Exorcist: swinging censer with chain-link chatter.
        noise(0, 185, 5920, 975, .78, .46);
        for (const at of [14, 32, 75]) tone(at, 91, 2280, 2040, .45, 1.3);
        tone(93, 196, 611, 569, .56, .7);
        break;
      case 11: // Medieval Monk: bead tap, bowl and warm overtone.
        tone(0, 38, 980, 420, .56, 1.03);
        noise(1, 30, 2210, 1145, .5);
        tone(9, 470, 430, 440, .68, .18, 21);
        tone(94, 355, 645, 660, .43, 0, 36);
        break;
      case 12: // Cathedral Bell: clapper, beating bronze and inharmonic rim.
        noise(0, 65, 2700, 520, .91);
        tone(0, 620, 293, 293, .61, .19);
        tone(0, 534, 298, 298, .46);
        tone(1, 441, 714, 710, .38);
        tone(1, 270, 1257, 1257, .3);
        break;
      case 13: // The Inquisitor: iron seal into sizzling wax.
        tone(0, 108, 383, 109, .84, 1.49);
        noise(0, 42, 1820, 908, .88);
        noise(23, 305, 6350, 1900, .78, .58, 16);
        break;
      case 14: // The Popemobile: axle jolt, squeak and loose hubcap.
        tone(0, 131, 232, 89, 1, .23);
        noise(1, 77, 830, 270, .94);
        tone(42, 139, 770, 1430, .4, .56, 13);
        tone(122, 240, 522, 353, .61, 1.34);
        break;

      // Grove: curved pitches, rubbed fibres and uneven organic rhythms.
      case 15: // Thorn Regent: ripping vine and a barbed tip.
        noise(0, 161, 1280, 6700, 1.47, .51, 5);
        tone(0, 85, 362, 883, .58, .85);
        noise(78, 35, 5800, 1210, 1.1);
        tone(80, 98, 616, 245, .69, 1.42);
        break;
      case 16: // The Wolfbound: taut hide followed by chain clicks.
        noise(0, 172, 670, 2120, 1.36, .28);
        tone(0, 157, 142, 263, .67, 2.16, 9);
        tone(99, 51, 1810, 1650, .44, 1.8);
        tone(136, 73, 2028, 1830, .32, 1.63);
        break;
      case 17: // Mildly Intoxicated Druid: tankard and uneven glugs.
        tone(0, 106, 404, 297, .79, .64);
        noise(0, 68, 1550, 910, .64);
        tone(44, 95, 226, 589, .72, .21);
        tone(117, 108, 287, 630, .49);
        tone(153, 87, 195, 345, .54);
        break;
      case 18: // Angry Goat: cloven double stamp and horn scrape.
        tone(0, 68, 382, 172, .89, .61);
        noise(0, 45, 2500, 870, 1.06);
        tone(63, 94, 301, 122, 1, .66);
        noise(67, 131, 3560, 756, .73, .39);
        break;
      case 19: // Sacred Goat: a lighter hoof with a loose neck bell.
        tone(0, 81, 478, 203, .93, .59);
        noise(1, 47, 1930, 790, .71);
        for (const at of [28, 109, 168]) tone(at, 213, 1380, 1372, .5, .78);
        break;
      case 20: // Sacred Oak: root impact, bark split and a trunk resonance.
        tone(0, 306, 186, 69, 1, .43);
        tone(3, 196, 297, 215, .53);
        noise(0, 193, 620, 174, 1.35, .68);
        noise(46, 69, 2640, 490, .89);
        break;
      case 21: // Bog Witch: stopper pops; one big bubble leaves the vial.
        tone(0, 61, 650, 174, .83, .39);
        noise(0, 117, 2240, 700, .89);
        tone(10, 123, 1670, 1651, .26);
        tone(52, 134, 243, 1080, .77, .14, 6);
        break;
      case 22: // Runestone: mineral knock and rising crystal pair.
        noise(0, 78, 1330, 415, .91, .57);
        tone(0, 139, 332, 191, .76, 1.35);
        tone(41, 279, 519, 523, .73, .15, 9);
        tone(142, 310, 779, 784, .56, .27, 13);
        break;
      case 23: // Mushroom Shaman: rubber cap burst and trailing spore dust.
        tone(0, 113, 755, 88, .82, .57);
        noise(4, 50, 2460, 1140, .72);
        noise(52, 286, 1740, 3430, .99, 1, 23);
        break;
      case 24: // Wicker Giant: basket creak over a crushing step.
        tone(0, 242, 205, 67, .94, .96);
        noise(0, 205, 3030, 1010, .8, 1.08);
        for (const at of [23, 47, 99, 114, 166]) noise(at, 56, 1970, 491, .65, .24);
        tone(88, 179, 280, 151, .38, 1.58);
        break;
      case 25: // Forest Nymph: plucked dewdrop blooms into a flute chirp.
        tone(0, 87, 701, 1325, .67);
        noise(1, 182, 3640, 1510, .43, .62);
        tone(23, 353, 574, 660, .54, .1, 28);
        tone(129, 279, 869, 990, .45, 0, 34);
        break;
      case 26: // Werewolf: three claw strokes on a rough low rasp.
        tone(0, 264, 174, 74, .84, 3.22);
        noise(0, 271, 530, 292, 1.38, .34);
        for (const at of [1, 39, 71]) noise(at, 96, 4850, 860, .8, .47);
        break;
      case 27: // Possessed Scarecrow: straw swish, hinge squeal, frost.
        noise(0, 184, 4030, 1700, 1.03, .93);
        tone(12, 196, 621, 314, .58, 1.69, 17);
        tone(79, 83, 2690, 2510, .39, .46);
        break;
      case 28: // Thunder God: branching crack over a rolling low impact.
        noise(0, 118, 5720, 451, 1.1, .82);
        noise(35, 127, 3850, 539, .96);
        tone(0, 382, 185, 52, .93, 1.55);
        noise(23, 451, 513, 142, 2.63, .5, 19);
        tone(144, 269, 119, 61, .42, .61);
        break;
      case 29: // Unreasonably Large Boar: collision, gravel skid and snort.
        tone(0, 211, 167, 59, 1, .71);
        noise(0, 186, 2450, 630, .89);
        noise(82, 223, 890, 226, 1.44, .26, 16);
        tone(98, 159, 122, 159, .48, 2.76);
        break;

      // Free Cities: ratchets, springs, powder and highly official stationery.
      case 30: // Catapult: stop block, recoil and stone rushing away.
        tone(0, 103, 275, 142, .87, .69);
        noise(0, 74, 2240, 451, 1.08);
        tone(23, 239, 393, 187, .64, 1.22);
        noise(67, 215, 1460, 417, 1.43, .41, 12);
        break;
      case 31: // Crossbow: trigger, twanging string, fast bolt hiss.
        noise(0, 25, 4440, 2150, .95);
        tone(4, 153, 523, 280, .77, 1.72);
        tone(6, 86, 1080, 628, .36);
        noise(15, 122, 4800, 1100, .68, .68, 7);
        break;
      case 32: // Gunpowder: paper flash, bang and fizzy sparks.
        noise(0, 82, 5900, 1250, 1.5);
        tone(0, 145, 389, 97, .86, 1.95);
        noise(28, 205, 4710, 6500, .64, .85);
        break;
      case 33: // Scientific Instruments: detent and a glass note locking in.
        tone(0, 34, 1530, 674, .84, 1.12);
        noise(0, 41, 2370, 1140, .84);
        tone(12, 316, 1580, 831, .56, .11, 23);
        tone(115, 229, 1662, 1662, .28);
        break;
      case 34: // Extremely Skeptical Philosopher: quill curl, dot.
        noise(0, 107, 1600, 5400, 1.02, .43);
        noise(51, 123, 4210, 1790, .92, .36, 7);
        tone(0, 104, 666, 968, .32, .54);
        tone(179, 49, 1074, 414, .69, .71);
        noise(179, 33, 2600, 1250, .51);
        break;
      case 35: // Man with a Clipboard: spring clip, check mark, stamp.
        tone(0, 67, 1470, 873, .72, 1.3);
        noise(0, 34, 3780, 1370, 1.07);
        noise(39, 97, 2520, 4840, .85, .58, 8);
        tone(123, 111, 415, 170, .9, .39);
        noise(123, 58, 1810, 893, .71);
        break;
      case 36: // Trebuchet Launcher: dropping stone and high sling release.
        tone(0, 252, 212, 68, .96, .87);
        noise(0, 122, 1690, 354, 1.04);
        tone(43, 272, 174, 815, .56, .47, 23);
        noise(69, 282, 670, 4320, 1.24, .32, 37);
        break;
      case 37: // Field Engineer: rivet strike and short anvil ring.
        noise(0, 57, 3900, 1060, 1.1);
        tone(1, 134, 342, 154, .86, 1.23);
        tone(4, 214, 1118, 1104, .44, .69);
        tone(4, 139, 1816, 1816, .26);
        break;
      case 38: // Medieval Surgeon: forceps, bandage and twin glass chimes.
        tone(0, 47, 2210, 1710, .55, 1.04);
        noise(0, 57, 3120, 1130, .83);
        noise(26, 184, 1570, 2780, .71, .89, 18);
        tone(63, 184, 876, 880, .64, .12);
        tone(117, 235, 1105, 1109, .48, .16);
        break;
      case 39: // The Viking Raider: gritty shield chop and vibrating axe.
        noise(0, 106, 3590, 415, 1.16, .76);
        tone(0, 164, 288, 112, .87, .79);
        tone(35, 270, 761, 649, .54, .94);
        tone(38, 187, 780, 660, .33);
        break;
      case 45: // Windlass Trebuchet: quickening ratchet and rope groan.
        for (const at of [0, 49, 87, 115, 134]) {
          noise(at, 31, 3120, 920, .84);
          tone(at, 43, 693, 463, .47, 1.55);
        }
        tone(149, 260, 241, 98, .93, 1.17);
        noise(150, 183, 1240, 440, 1.12, .38);
        break;
      case 46: // Powder Mortar: muzzle blast, open tube and shell whistle.
        noise(0, 164, 3410, 330, 1.21, .66);
        tone(0, 273, 207, 63, 1, 1.36);
        tone(5, 214, 407, 289, .48);
        tone(89, 301, 1580, 548, .39, .08, 26);
        break;
      default: return;
    }

    const buffer = ctx.createBuffer(1, end, rate), samples = buffer.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < end; i++) peak = Math.max(peak, Math.abs(mix[i]));
    const gain = level / peak;
    for (let i = 0; i < end; i++) samples[i] = mix[i] * gain;
    return buffer;
  }

  // Keep only the combinations actually used. No strong context, bus or
  // source references survive a play call. `when` is absolute context time.
  const banks = new WeakMap();
  function play(ctx, out, id, kind, when=ctx.currentTime) {
    if (!Number.isInteger(id) || typeof kind !== 'string') return;
    let bank = banks.get(ctx);
    if (!bank) banks.set(ctx, bank = new Map());
    const key = id + ':' + kind;
    let buffer = bank.get(key);
    if (!buffer) {
      buffer = synth(ctx, id, kind);
      if (!buffer) return;
      bank.set(key, buffer);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(out);
    const start = Math.max(ctx.currentTime, when);
    source.start(start);
    source.stop(start + source.buffer.duration);
  }
  return {play};
})();
