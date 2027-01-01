// All wording, in one object, so another language can be added without touching the logic.
// Functions take (o, i) in result rows and (i, o) in worked steps: i = current inputs, o = the model's outputs.
const n = (v, d = 3) => { if (v === 0) return '0'; const a = Math.abs(v); const s = a >= 10 ** d ? Math.round(v).toLocaleString('en-US') : String(+v.toPrecision(d)); return s.replace('-', '−'); };
const fx = (v, d) => { const s = v.toFixed(d); return (Number(s) === 0 ? (0).toFixed(d) : s).replace('-', '−'); };
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const rt = a => `<span class="root">√<span>${a}</span></span>`;
const v = s => `<i>${s}</i>`;
const len = m => m >= 1000 ? n(m / 1000) + ' km' : m >= 1 ? n(m) + ' m' : m >= 0.01 ? n(m * 100) + ' cm' : n(m * 1000) + ' mm';
const watts = w => w === 0 ? '0 W' : w >= 1 ? n(w) + ' W' : w >= 1e-3 ? n(w * 1e3) + ' mW' : w >= 1e-6 ? n(w * 1e6) + ' µW' : w >= 1e-9 ? n(w * 1e9) + ' nW' : n(w * 1e12) + ' pW';
const vswrText = x => x >= 99 ? 'over 99' : x < 1.0005 ? '1' : fx(x, x < 10 ? 2 : 0);
const cx = (r, x) => `${n(r)} ${x < 0 ? '−' : '+'} j${n(Math.abs(x))} Ω`;
const pc = (x, d = 1) => fx(x * 100, d) + '%';
const pct = x => x < 0.001 ? n(x * 100, 2) + '%' : pc(x);
const zr = i => `${n(i.r)}${i.x ? ` ${i.x < 0 ? '−' : '+'} j${Math.abs(i.x)}` : ''}`;

const TEXT = {
  ui: {
    title: 'Antennas in ten problems', start: 'Start', end: 'Recap', problems: 'Problems', go: 'Go to', prev: 'Back', next: 'Next',
    predict: 'Predict', system: 'Try it', theory: 'What is going on', worked: 'Worked with your numbers', check: 'Check', book: 'Where the book differs', recap: 'So far',
    reset: 'Reset to the book’s values', atBook: 'Every control is at its starting value.', now: 'Now', bookCol: 'At start', quantity: 'Quantity',
    up: 'up', down: 'down', same: 'Unchanged', right: 'Yes.', wrong: 'Not quite.', added: 'added, not from the book', limits: 'Limits of this model',
    opens: 'First problem', switched: 'switched', changed: 'changed', so: 'So', nothing: 'No result changed.', skip: 'Skip to the lesson',
  },
  intro: {
    lead: 'An antenna turns the current in a cable into a wave, and a wave back into a current. This lesson follows that energy, from the end of the cable to a beam you can steer.',
    how: 'Each problem asks for a guess first. Then you change the parts and see which results move. You need algebra, square roots and a calculator with a log key.',
    dbTitle: 'Decibels',
    db: 'Antenna work uses decibels (dB) because the numbers are huge and tiny. A power ratio in dB is 10 times its base-10 logarithm: 3 dB is double, 10 dB is ten times, −20 dB is one hundredth. dBi compares an antenna with an imaginary one that radiates equally in every direction.',
    source: 'The problems come from <cite>Antennas: From Theory to Practice</cite> by Yi Huang and Kevin Boyle (Wiley, 2008), restated in new words. Page numbers are the printed ones. Anything added is marked.',
    safety: 'This lesson is for learning. A transmitting antenna can burn, and the field in front of a high-gain one can injure. Masts and wires near power lines kill people, and so does lightning. Have a qualified person check real equipment before it is put up or switched on.',
  },
  outro: {
    lead: 'What the ten problems add up to.',
    points: [
      'A mismatch at the end of the cable sends power back. How much depends on the two impedances and not on the length of a lossless cable.',
      'You can cancel a mismatch with extra pieces of line. The shorter the pieces, the wider the band they work over.',
      'Patterns only settle beyond the far-field distance, which grows with the square of the antenna’s size.',
      'Directivity is about shape. Gain also counts heat. Neither counts the power the cable sent back.',
      'What a dish collects depends on its area. Its beam gets narrower as the frequency rises.',
      'A wire much shorter than a wavelength radiates poorly. A small loop is worse than a dipole made from the same wire.',
      'A balanced antenna on a coaxial cable needs a balun, or the cable radiates too.',
      'Horns, patches and arrays follow the same rule: size in wavelengths sets the beam.',
    ],
    left: 'The lesson leaves out chapter 1 (history, vectors, Maxwell’s equations), most of chapter 3 (reflection, propagation in materials), chapter 6 (computer modelling) and chapter 8 (small, mobile, wideband, RFID and reconfigurable antennas). It also skips helices, Yagi–Uda, log-periodic, slot and lens antennas in chapter 5, and most of the test ranges in chapter 7.',
  },

  mismatch: {
    nav: 'Mismatch', title: 'What does the wrong antenna do to the cable?',
    ref: 'Examples 2.1, 2.4 and 2.6, pages 34 to 40',
    story: ['A 75 Ω resistor stands in for an antenna at the end of a lossless 50 Ω cable. How much of the wave bounces back, and what does the transmitter see through the cable?'],
    predict: { q: 'You make the cable a quarter of a wavelength longer. What happens to the share of power that is reflected?', a: ['It goes up', 'It goes down', 'It stays the same'], right: 2,
      why: 'In a lossless cable the reflected wave keeps its size and only its timing changes. The impedance seen through the cable does change, a lot. Move the length slider and watch both.' },
    inputs: { r: ['R', 'Antenna resistance', 'Ω'], x: ['X', 'Antenna reactance', 'Ω'], z0: ['Z₀', 'Cable impedance', 'Ω'], len: ['l', 'Distance from the antenna', 'λ'] },
    outs: [['mag', 'Size of the reflection |Γ|', o => fx(o.mag, 3)], ['reflected', 'Power reflected', o => pc(o.reflected)], ['rl', 'Return loss', o => o.rl >= 60 ? 'over 60 dB' : fx(o.rl, 2) + ' dB'], ['vswr', 'VSWR', o => vswrText(o.vswr)], ['rin', 'Resistance seen through the cable', o => fx(o.rin, 1) + ' Ω'], ['xin', 'Reactance seen through the cable', o => fx(o.xin, 1) + ' Ω']],
    fig: 'Slotted line', caption: 'A slotted line, the classic tool for measuring this. The pins stand as high as the voltage at each point along one wavelength of cable, and the carriage is where you are looking. The dial reads |Γ|. A matched antenna gives level pins.',
    plot: ['Impedance seen through the cable', 'Distance from the antenna (wavelengths)', 'Ohms'], series: ['resistance', 'reactance'],
    theory: [
      `A cable has a <b>characteristic impedance</b> ${v('Z')}₀: the ratio of voltage to current in a wave travelling along it. If the antenna’s impedance ${v('Z')}<sub>L</sub> is different, the wave cannot deliver both the voltage and the current it carries, so part of it turns back.`,
      ['eq', `Γ = ${frac(`${v('Z')}<sub>L</sub> − ${v('Z')}₀`, `${v('Z')}<sub>L</sub> + ${v('Z')}₀`)}`],
      `Γ (gamma) is the <b>reflection coefficient</b>, the returned voltage over the arriving voltage. |Γ|² is the share of power returned. The two waves add in some places and subtract in others. The highest voltage divided by the lowest is the <b>voltage standing wave ratio</b>, VSWR = (1 + |Γ|) / (1 − |Γ|). The book calls VSWR below 2 a good match for most uses, and below 3 normal for phones.`,
      `At a quarter wavelength the cable turns ${v('Z')}<sub>L</sub> into ${v('Z')}₀² / ${v('Z')}<sub>L</sub>. Example 2.3 uses this to match on purpose: a quarter wave of ${v('Z')}₀ = ${rt('75 × 50')} = 61.2 Ω makes 75 Ω look like 50 Ω.`],
    steps: (i, o) => [
      ['Reflection', `Γ = (${zr(i)} − ${i.z0}) / (${zr(i)} + ${i.z0}), so |Γ| = ${fx(o.mag, 3)}`],
      ['Power returned', `|Γ|² = ${fx(o.mag, 3)}² = ${pc(o.reflected)}`],
      ['Return loss', o.rl >= 60 ? 'No measurable reflection, so the return loss is over 60 dB' : `−20 log |Γ| = ${fx(o.rl, 2)} dB`],
      ['VSWR', o.vswr >= 99 ? 'Nearly everything returns, so VSWR is over 99' : `(1 + ${fx(o.mag, 3)}) / (1 − ${fx(o.mag, 3)}) = ${vswrText(o.vswr)}`],
      ['Seen through the cable', `${cx(o.rin, o.xin)} at ${n(i.len)} λ`]],
    check: { q: 'An antenna shows VSWR 3 at the end of a lossless cable. A colleague suggests cutting 10 cm off the cable to fix it. What will the meter show?', a: ['A lower VSWR', 'The same VSWR', 'A VSWR of 1 if the cut is a quarter wave'], right: 1,
      why: 'Cutting a lossless cable changes the impedance at its end but leaves |Γ|, and so VSWR, where it was. Matching needs something that changes |Γ|.' },
    limits: 'The cable has no loss. A lossy cable shrinks the returning wave, so the match looks better at the transmitter than it is at the antenna.',
  },

  stub: {
    nav: 'Stub matching', title: 'How do you hide a bad antenna impedance?',
    ref: 'Example 2.9, pages 47 to 50, with Figure 4.11, page 125',
    story: ['An antenna of 10 − j100 Ω has to run from a 50 Ω cable at 1 GHz. On its own it returns 85% of the power. The fix is a length of line in front of it and a side branch, called a stub, whose far end is either shorted or left open.', 'The book gives two designs with the same first length, 0.1455 λ: a shorted stub of 0.0325 λ, and an open stub of 0.2825 λ.'],
    predict: { q: 'Both designs are perfect at 1 GHz. Which works over the wider band?', a: ['The short stub', 'The long stub', 'They are the same'], right: 0,
      why: 'The short stub keeps VSWR below 2 over about 5.1% of the frequency and the long one over 2.2%. A longer line shifts phase faster as frequency changes. Use the design buttons to compare them.' },
    inputs: { l1: ['l₁', 'Line from antenna to stub', 'λ'], l2: ['l₂', 'Stub length', 'λ'], end: ['', 'End of the stub', '', { short: 'Shorted', open: 'Open' }], f: ['f', 'Frequency', 'MHz'] },
    presets: [['Design A, shorted', { l1: 0.1455, l2: 0.0325, end: 'short', f: 1000 }], ['Design B, open', { l1: 0.1455, l2: 0.2825, end: 'open', f: 1000 }]],
    outs: [['vswr', 'VSWR on the cable', o => vswrText(o.vswr)], ['delivered', 'Power reaching the antenna', o => pc(o.delivered)], ['gLine', 'Conductance at the stub (wanted: 1)', o => fx(o.gLine, 3)], ['bLine', 'Susceptance before the stub', o => fx(o.bLine, 2)], ['bStub', 'Susceptance the stub adds', o => Math.abs(o.bStub) > 999 ? 'very large' : fx(o.bStub, 2)], ['band', 'Band with VSWR below 2', o => o.matched ? fx(o.band, 1) + '%' : 'none at 1 GHz']],
    fig: 'Stub tuner', caption: 'The tee slides along the line to set l₁, and the branch toward you is the stub. A solid cap means shorted, a hollow end means open. Lengths are to scale: small ticks are 1 cm, and λ is 30 cm at 1 GHz. The dial reads |Γ|.',
    plot: ['VSWR on the cable', 'Frequency (MHz)', 'VSWR'], series: ['now', 'design A'],
    theory: [
      `Side branches add their <b>admittance</b>, which is one over impedance. So work in admittance, measured in units of the cable’s own 1/50 siemens. A match is 1 + j0: a conductance of 1 and no <b>susceptance</b> (the imaginary part).`,
      `First pick ${v('l')}₁ so that the antenna, seen through the line, has conductance 1. Here that leaves an unwanted susceptance of +4.83. Then hang on a stub that supplies −4.83.`,
      ['eq', `${v('b')}<sub>short</sub> = −cot(2π${v('l')}₂) &nbsp;&nbsp; ${v('b')}<sub>open</sub> = tan(2π${v('l')}₂)`],
      `Here ${v('l')}₂ is in wavelengths. A shorted stub under a quarter wave acts like an inductor, and an open one like a capacitor. An open stub between a quarter and a half wave acts like an inductor again, which is why both designs work.`],
    steps: (i, o) => [
      ['Wavelength at 1 GHz', '3 × 10⁸ / 10⁹ = 0.30 m'], ['Cut lengths', `${n(i.l1, 4)} λ = ${fx(o.l1cm, 2)} cm and ${n(i.l2, 4)} λ = ${fx(o.l2cm, 2)} cm`],
      ['At the stub, before adding it', `${fx(o.gLine, 3)} ${o.bLine < 0 ? '−' : '+'} j${fx(Math.abs(o.bLine), 2)}`], ['Stub adds', Math.abs(o.bStub) > 999 ? 'a near short circuit, which returns everything' : `${o.bStub < 0 ? '−' : '+'} j${fx(Math.abs(o.bStub), 2)}, leaving ${fx(o.gLine, 3)} ${o.bLeft < 0 ? '−' : '+'} j${fx(Math.abs(o.bLeft), 2)}`],
      ['Band', o.matched ? `VSWR is below 2 from ${n(o.lo, 4)} to ${n(o.hi, 4)} MHz, or ${fx(o.band, 1)}%` : 'VSWR is above 2 at 1 GHz, so this design has no usable band there']],
    note: 'Page 47 lists admittances of −0.04 and +0.04, and reactances of ±217.9, for the points on the Smith Chart. Those belong to the coil-and-capacitor design in Example 2.8. The stub design on page 49 needs 1.0 + j4.83, which is what this model gives.',
    check: { q: 'You have three stub designs that all match at 1 GHz: 0.03 λ, 0.28 λ and 0.53 λ. Which tolerates the largest error in frequency?', a: ['0.03 λ', '0.28 λ', '0.53 λ'], right: 0,
      why: 'A 1% change in frequency changes the electrical length of each stub by 1%. The shortest one moves the least in absolute terms, so it stays near the right susceptance for longer.' },
    limits: 'The antenna’s impedance is held at 10 − j100 Ω across the band, as in the book. A real one moves with frequency, and the band gets narrower. The lines are filled with air.',
    recap: 'The cable sees an impedance, not an antenna. Matching fixes the power that would come back, over a limited band. What the antenna then does with the power is the next question.',
  },

  farfield: {
    nav: 'Far field', title: 'How far back must you stand to measure a dish?',
    ref: 'Question Q4.7, page 126, with Table 4.1, page 112, and section 7.4.1, pages 264 to 265',
    story: ['A satellite dish 60 cm across works at 12 GHz. You want to measure its gain. The test chamber described on page 268 puts the source antenna 3 m from the antenna under test. Is that far enough?'],
    predict: { q: 'The dish is replaced by one twice as wide. How much further away must the source be?', a: ['Twice as far', 'Four times as far', 'The same distance'], right: 1,
      why: 'The distance goes with the square of the width: 28.8 m becomes 115 m. Set the diameter to 1.2 m to see it.' },
    inputs: { D: ['D', 'Dish diameter', 'm'], f: ['f', 'Frequency', 'GHz'], l: ['l', 'Distance to the source', 'm'] },
    outs: [['lam', 'Wavelength', o => len(o.lam)], ['far', 'Far field begins at', o => len(o.far)], ['phiDeg', 'Phase difference, centre to rim', o => n(o.phiDeg) + '°'], ['err', 'Error in measured gain', o => o.err <= -30 ? 'over 30 dB low' : fx(o.err, 2) + ' dB', true], ['reactive', 'Reactive field ends at', o => len(o.reactive)]],
    fig: 'Test range', caption: 'The source horn rides a rail marked in powers of ten, from 1 m to 300 m. The short post beside the ruler is where the far field begins. The row of pins in front of the dish is pushed back by the curve of the wavefront: level pins mean a flat wave. A pin that lags a full wavelength or more stays at the end of its travel.',
    plot: ['Error in measured gain', 'Distance (m)', 'dB'], series: [],
    theory: [
      'A wave leaves the source as a growing sphere. Far away, the part that meets the dish is almost flat. Close up it is curved, so it reaches the middle of the dish before the rim, and the parts of the dish no longer add in step.',
      ['eq', `${v('l')} ≥ ${frac(`2${v('D')}²`, 'λ')}`],
      `This limit keeps the phase difference between centre and rim below 22.5° (π/8). It applies when the antenna is wider than a wavelength. For small antennas use 3λ. The book’s Table 4.1 names three regions: the <b>reactive near field</b> inside λ/2π, where energy is stored and returned, the <b>radiating near field</b>, and the <b>far field</b>, where the pattern stops changing with distance.`,
      'If the distance will not fit in a building, page 268 offers a compact range, which uses a large reflector to flatten the wave. Pages 270 to 272 cover near-field scanning, which calculates the far field from measurements taken close up.'],
    steps: (i, o) => [
      ['Wavelength', `3 × 10⁸ / (${n(i.f)} × 10⁹) = ${len(o.lam)}`], ['2D²/λ', `2 × ${n(i.D)}² / ${n(o.lam)} = ${len(o.aperture)}`], ['3λ', len(o.wave)],
      ['Far field', `the larger of the two, ${len(o.far)}`], ['Your distance', `${len(i.l)} is ${n(o.ratio)} times that, and the phase difference is ${n(o.phiDeg)}°`]],
    check: { q: 'You keep the 60 cm dish and test it at 24 GHz instead of 12 GHz. What happens to the distance you need?', a: ['It halves', 'It doubles', 'It stays the same'], right: 1, why: 'The wavelength halves, and λ is in the denominator of 2D²/λ. The dish is the same size but twice as many wavelengths across.' },
    limits: 'The book prints no answer to Q4.7. The gain error is added: it assumes a round dish that is lit evenly, and that the only fault is the curved wavefront. It repeats dips and peaks close in, which a real dish blurs.',
  },

  gain: {
    nav: 'Gain', title: 'Where did the watt go?',
    ref: 'Examples 4.1, 4.2 and 4.3, pages 115 to 118',
    story: ['You supply 1 W to a very short antenna. The VSWR at its input is 3, and half of what gets in turns to heat. What is its gain, how much power does it radiate, and how strong does it look from the best direction?'],
    predict: { q: 'You improve the match from VSWR 3 to VSWR 1. What happens to the antenna’s gain?', a: ['It rises', 'It falls', 'It stays the same'], right: 2,
      why: 'Gain is defined from the power the antenna accepts, so the mismatch is left out. The radiated power does rise. Engineers use the name realized gain when mismatch is included.' },
    inputs: { eff: ['ηₑ', 'Radiation efficiency', '%'], vswr: ['', 'VSWR at the input', ''], ps: ['Pₛ', 'Power supplied', 'W'], theta: ['θ', 'Angle from the wire’s axis', '°'] },
    outs: [['accepted', 'Power accepted', o => watts(o.accepted)], ['radiated', 'Power radiated', o => watts(o.radiated)], ['heat', 'Power lost as heat', o => watts(Math.max(0, o.heat))], ['GdBi', 'Gain in the best direction', o => fx(o.GdBi, 2) + ' dBi'], ['dirDb', 'Directivity toward θ', o => o.dirDb <= -40 ? 'null' : fx(o.dirDb, 2) + ' dBi'], ['eirpDb', 'EIRP', o => fx(o.eirpDb, 2) + ' dBW']],
    fig: 'Pattern board', caption: 'The short antenna stands at the centre of a protractor. The black outline is its pattern, by power, and the arm carries a probe at angle θ. The three gauges show each share of the supplied power, from left to right: returned (red), heat, radiated (black). The dials at the front read VSWR, then radiation efficiency.',
    plot: ['Power radiated', 'VSWR at the input', 'Watts'], series: ['now', 'at start'],
    theory: [
      'A very short antenna radiates most at right angles to its wire and nothing off the ends. Its radiated power per unit angle follows sin²θ. Compared with the same power spread evenly over a sphere, the peak is 1.5 times stronger. That ratio is <b>directivity</b>.',
      ['eq', `${v('D')} = 1.5 sin²θ &nbsp;&nbsp;&nbsp; ${v('G')} = η<sub>e</sub>${v('D')} &nbsp;&nbsp;&nbsp; η<sub>m</sub> = 1 − |Γ|²`],
      `<b>Gain</b> ${v('G')} multiplies directivity by the radiation efficiency η<sub>e</sub>, the share of accepted power that leaves as a wave. The matching efficiency η<sub>m</sub> covers what the antenna never accepted.`,
      '<b>EIRP</b>, effective isotropic radiated power, is the power an even radiator would need to look as strong from the best direction. Radio rules often limit it. ERP compares with a half-wave dipole instead and reads 2.15 dB lower.'],
    steps: (i, o) => [
      ['Reflection', `(${n(i.vswr)} − 1) / (${n(i.vswr)} + 1) = ${fx(o.g, 3)}`], ['Accepted', `${n(i.ps)} × (1 − ${fx(o.g, 3)}²) = ${watts(o.accepted)}`], ['Radiated', `${n(i.eff)}% of ${watts(o.accepted)} = ${watts(o.radiated)}`],
      ['Gain', `${n(i.eff / 100)} × 1.5 = ${n(o.G)}, or ${fx(o.GdBi, 2)} dBi`], ['EIRP', `accepted power × gain = ${watts(o.eirp)}, or ${fx(o.eirpDb, 2)} dBW. ERP is ${fx(o.erpDb, 2)} dBW`]],
    note: 'Example 4.3 gives an EIRP of 0.2813 W (−5.5 dBW) and an ERP of −7.65 dBW. It multiplies the radiated power, 0.375 W, by the gain, 0.75, which counts the 50% efficiency twice. Either 0.75 W accepted × gain 0.75, or 0.375 W radiated × directivity 1.5, gives 0.5625 W (−2.50 dBW), and an ERP of −4.65 dBW. The book also prints the gain as −1.24 dBi. It rounds to −1.25.',
    check: { q: 'Antenna A has 6 dBi directivity and 25% efficiency. Antenna B has 2 dBi directivity and 100% efficiency. Both are matched and get the same power. Which looks stronger from its best direction?', a: ['A', 'B', 'They are equal'], right: 1,
      why: '25% is −6 dB, so A has a gain of 0 dBi. B keeps its 2 dBi. A narrow beam does not help if the power became heat first.' },
    limits: 'The sin²θ pattern holds for antennas much shorter than a wavelength.',
  },

  dish: {
    nav: 'Dish and link', title: 'What can a small dish catch from a satellite?',
    ref: 'Question Q5.13, page 212, with Equations 4.29, 5.78 and 5.79, pages 121 and 177',
    story: ['A home satellite dish is about 40 cm across and has an aperture efficiency of about 70% at 12 GHz. What is its directivity?', 'To turn that into a link, the lesson adds a satellite 38,000 km away with an EIRP of 50 dBW (100 kW). Those two values are typical and are not from the book.'],
    predict: { q: 'Same dish, same satellite EIRP, but the frequency doubles. What happens to the received power?', a: ['It falls to a quarter', 'It rises four times', 'It stays the same'], right: 2,
      why: 'The path loss grows by 6 dB and so does the dish’s directivity, and they cancel. The wave spreads the same way at any frequency, and the dish catches it with the same area.' },
    inputs: { dia: ['2a', 'Dish diameter', 'm'], eta: ['ηₐₚ', 'Aperture efficiency', '%'], f: ['f', 'Frequency', 'GHz'], eirp: ['', 'Satellite EIRP', 'dBW'], r: ['r', 'Distance', 'km'] },
    outs: [['DdBi', 'Directivity', o => fx(o.DdBi, 1) + ' dBi'], ['Ae', 'Effective aperture', o => n(o.Ae) + ' m²'], ['hpbw', 'Half-power beamwidth', o => n(o.hpbw) + '°'], ['loss', 'Path loss', o => fx(o.loss, 1) + ' dB'], ['prDbm', 'Received power', o => fx(o.prDbm, 1) + ' dBm']],
    fig: 'Link model', caption: 'A table model. The satellite rides a rail marked in powers of ten, the black lines show the beam’s true angle, and the gauge shows received power from −130 to −20 dBm. Dish size is compressed: a dish four times as wide is drawn twice as wide. The dial reads aperture efficiency.',
    plot: ['Change with frequency', 'Frequency (GHz)', 'dB, relative to 12 GHz'], series: ['directivity', 'minus path loss', 'received power'],
    theory: [
      `The satellite’s power spreads over a sphere of area 4π${v('r')}². The dish scoops up a patch of it. The patch it uses well is its <b>effective aperture</b> ${v('A')}<sub>e</sub>, the real area times the aperture efficiency. The rest is lost to feed spillover, uneven lighting and the shadow of the feed.`,
      ['eq', `${v('D')} = ${frac('4π', 'λ²')} ${v('A')}<sub>e</sub> &nbsp;&nbsp;&nbsp; ${v('P')}<sub>r</sub> = ${v('P')}<sub>t</sub>${v('G')}<sub>t</sub>${v('G')}<sub>r</sub> (${frac('λ', `4π${v('r')}`)})²`],
      'The second is the <b>Friis formula</b>, and working through it in dB is a <b>link budget</b>: EIRP, minus path loss, plus receive gain. Path loss contains the wavelength only because of how gain is defined. Doubling the distance always costs 6 dB.',
      `A narrower beam comes with the higher directivity: about 70°λ/2${v('a')}. The dish must then be aimed that much better.`,
      'The same formula measures gain (section 7.5, pages 272 to 273). Send between two antennas a known distance apart and solve for the gains. With three unknown antennas, test them in pairs.'],
    steps: (i, o) => [
      ['Wavelength', `3 × 10⁸ / (${n(i.f)} × 10⁹) = ${len(o.lam)}`], ['Effective aperture', `${n(i.eta)}% of π × ${n(i.dia / 2)}² = ${n(o.Ae)} m²`], ['Directivity', `4π × ${n(o.Ae)} / ${n(o.lam)}² = ${n(o.D)}, or ${fx(o.DdBi, 1)} dBi`],
      ['Path loss', `20 log (4π × ${n(i.r)} km / λ) = ${fx(o.loss, 1)} dB`], ['Received', `${n(i.eirp)} − ${fx(o.loss, 1)} + ${fx(o.DdBi, 1)} + 30 = ${fx(o.prDbm, 1)} dBm, or ${watts(o.pr)}. The 30 turns dBW into dBm`]],
    note: 'Equation 7.21, for measuring gain with three antennas, is printed without its square root: multiplying two of its starting equations and dividing by the third gives the square of a gain, so G₁ is the root of P₁₂P₁₃ / (P₂₃P<sub>S</sub>L). Page 273 also defines efficiency as directivity over gain. It is gain over directivity.',
    check: { q: 'Two identical antennas face each other. The path loss is 40 dB and the received power is 20 dB below the transmitted power. What is the gain of each?', a: ['20 dBi', '10 dBi', '60 dBi'], right: 1,
      why: '−20 = −40 + 2G, so G is 10 dBi. This is the two-antenna gain measurement of section 7.5.2.' },
    limits: 'The dish is treated as loss-free, so its gain equals its directivity, and it points straight at the satellite. Rain, air and cable losses are left out. The book prints no answer to Q5.13.',
    recap: 'Chapter 4 gives you the vocabulary: field regions, pattern, directivity, gain, aperture, and the Friis formula that joins two antennas. The next problems look at real antennas, starting with a piece of wire.',
  },

  wire: {
    nav: 'Short wires', title: 'Can three centimetres of wire be an antenna?',
    ref: 'Example 5.1, pages 135 to 137, with sections 5.1.2 and 5.1.3, pages 137 to 143',
    story: ['A dipole of copper wire is 3 cm long and 2 mm thick. At 1 GHz it is a tenth of a wavelength. Find its impedance and its radiation efficiency, then do it again at 100 MHz.', 'You can also bend the same wire into a loop, or stand half of it on a metal ground plane as a monopole.'],
    predict: { q: 'Bend the 3 cm dipole into a loop, still at 1 GHz. What happens to its radiation resistance?', a: ['It drops about a hundredfold', 'It halves', 'It doubles'], right: 0,
      why: 'It falls from about 2 Ω to about 0.02 Ω. In a small loop, current on one side flows opposite to the current on the other, and their waves nearly cancel.' },
    inputs: { type: ['', 'Shape', '', { dipole: 'Dipole', monopole: 'Monopole', loop: 'Loop' }], L: ['2l', 'Length of wire', 'cm'], d: ['d', 'Wire diameter', 'mm'], f: ['f', 'Frequency', 'MHz'] },
    outs: [['Rr', 'Radiation resistance', o => n(o.Rr) + ' Ω'], ['RL', 'Loss resistance', o => n(o.RL) + ' Ω'], ['X', 'Reactance', o => fx(o.X, Math.abs(o.X) < 100 ? 1 : 0) + ' Ω'], ['eff', 'Radiation efficiency', o => pct(o.eff)], ['GdBi', 'Gain', o => fx(o.GdBi, 2) + ' dBi'], ['delivered', 'Accepted from a 50 Ω cable, unmatched', o => pct(o.delivered)]],
    fig: 'Wire on a stand', caption: 'The wire is drawn to scale against the ruler, with small ticks every 2 mm. The pins beside a straight wire show the current along it, strongest at the feed. The gauge splits the accepted power into radiated (black) and heat (red). The monopole uses half the wire length, and the ground plane mirrors it. The dial reads frequency.',
    plot: ['Radiation efficiency', 'Frequency (MHz)', '%'], series: ['dipole and monopole', 'loop'],
    theory: [
      `The antenna’s input resistance has two parts. The <b>radiation resistance</b> ${v('R')}<sub>r</sub> stands for power that leaves as a wave. The <b>loss resistance</b> ${v('R')}<sub>L</sub> stands for heat in the copper. At high frequency the current keeps to a thin skin, 2.1 µm deep at 1 GHz, so the metal inside does not help.`,
      ['eq', `η<sub>e</sub> = ${frac(`${v('R')}<sub>r</sub>`, `${v('R')}<sub>r</sub> + ${v('R')}<sub>L</sub>`)}`],
      ['eq', `${v('R')}<sub>dipole</sub> ≈ 20(${frac(`π·2${v('l')}`, 'λ')})² &nbsp;&nbsp; ${v('R')}<sub>loop</sub> ≈ 20π²(${frac(v('C'), 'λ')})⁴`],
      `${v('C')} is the length of wire round the loop. Halve the frequency and the dipole’s radiation resistance falls 4 times, but the loop’s falls 16 times. The loss falls much more slowly.`,
      'A <b>monopole</b> works because metal acts as a mirror. The ground plane supplies an image of the missing half. Impedance halves, and directivity doubles because all the power goes into the upper half of space.',
      'The usual choice is a half-wave dipole: about 73 Ω, almost no reactance and 2.15 dBi. A quarter-wave monopole gives about 37 Ω, a VSWR of 1.35 on a 50 Ω cable.'],
    steps: (i, o) => [
      ['Size in wavelengths', `${n(i.L)} cm / ${len(o.lam)} = ${n(o.electrical)}`],
      ['Radiation resistance', i.type === 'loop' ? `20π² × ${n(o.electrical)}⁴ = ${n(o.Rr)} Ω` : `20 × (π × ${n(o.electrical)})²${i.type === 'monopole' ? ' / 2' : ''} = ${n(o.Rr)} Ω`],
      ['Skin depth', `${n(o.skin * 1e6)} µm`], ['Loss resistance', `${n(o.RL)} Ω`], ['Efficiency', `${n(o.Rr)} / (${n(o.Rr)} + ${n(o.RL)}) = ${pct(o.eff)}, or ${fx(o.effDb, 2)} dB`], ['Impedance', cx(o.Rin, o.X)]],
    note: 'Page 135 prints a radiation resistance of 1.93 Ω at 1 GHz, but its own Equation 5.13 gives 1.97 Ω, so the efficiency is 98.03% and not 97.97%. At 100 MHz the book’s 60.99% comes from rounded resistances. The unrounded figure is 61.10%, and both are −2.14 dB. Page 144 calls b in the loop reactance formula the diameter of the wire. The usual form of that formula uses the radius, and so does this model.',
    check: { q: 'A 433 MHz key fob uses a small wire loop. Which change does most for its radiation resistance?', a: ['Wire twice as thick', 'A loop twice as long round the edge', 'Silver plating'], right: 1,
      why: 'Radiation resistance goes with the fourth power of the loop’s length, so doubling it gives 16 times. Thicker wire and silver only lower the loss.' },
    limits: 'The formulas hold for wire shorter than about a quarter wavelength (a third for the loop), so the sliders stop there. The loss formula is the book’s and assumes the same current all along the wire. In a real short dipole the current tapers to zero at the ends, and the loss is about a third as big.',
  },

  balun: {
    nav: 'Balun', title: 'Why is the cable radiating too?',
    ref: 'Section 5.4.2, pages 205 to 206, with Question Q5.7, page 212',
    story: ['A dipole has two equal halves. A coaxial cable does not: its outer conductor has an outside surface that is one more path for current. Join them directly and some of the current meant for one arm runs back down the outside of the cable, which becomes part of the antenna.', 'Q5.7 asks for a balun for a 433 MHz antenna. The lesson uses a sleeve balun on a half-wave dipole of 73 Ω: a metal tube a quarter wavelength long around the cable, joined to it at the bottom and open at the top.'],
    predict: { q: 'You fit a sleeve that is a quarter wavelength long at 433 MHz. What does current trying to run down the outside of the cable meet?', a: ['A short circuit', 'A very high impedance', 'A 50 Ω load'], right: 1,
      why: 'The sleeve is shorted at the bottom. A quarter wave of line turns a short into an open circuit at the top, so the current has almost nowhere to go. It is the same quarter-wave rule as in the first problem.' },
    inputs: { fit: ['', 'Balun', '', { none: 'None', sleeve: 'Sleeve' }], mm: ['l', 'Sleeve length', 'mm'], f: ['f', 'Frequency', 'MHz'], zs: ['Zₛ', 'Sleeve line impedance', 'Ω'] },
    outs: [['leakDb', 'Current on the outside of the cable', o => fx(o.leakDb, 1) + ' dB'], ['leak', 'Share of one arm’s current', o => pct(o.leak)], ['Xabs', 'Impedance at the top of the sleeve', (o, i) => i.fit === 'none' ? 'no sleeve' : o.Xabs > 1e4 ? 'over 10 kΩ' : n(o.Xabs) + ' Ω'], ['quarter', 'Quarter wavelength in air', o => fx(o.quarter, 0) + ' mm']],
    fig: 'Dipole and balun', caption: 'The red rings show unwanted current on the outside of the cable. They are bigger when there is more. The pointer on the side ruler marks a quarter wavelength below the feed, so a sleeve that ends level with it is the right length. The dial reads the share of current on the outside. The dipole’s arms are shortened to fit.',
    plot: ['Current on the outside of the cable', 'Frequency (MHz)', 'dB'], series: ['now', 'no balun'],
    theory: [
      '<b>Balun</b> is short for balanced to unbalanced. It joins an antenna with two equal halves to a cable with one inner and one outer conductor.',
      'The sleeve and the outside of the cable form a second coaxial line. Its bottom end is shorted, so its top end shows:',
      ['eq', `${v('X')} = ${v('Z')}<sub>s</sub> tan(${frac(`2π${v('l')}`, 'λ')})`],
      'At a quarter wavelength the tangent goes to infinity. Off that frequency it drops quickly, so a sleeve is a narrowband part. A higher sleeve impedance (a wider tube) helps a little. At half a wavelength the sleeve does nothing at all.',
      'The book’s other option is a ferrite bead on the cable. It blocks the current over an octave or more, but it works mostly below 1 GHz and can be lossy.'],
    steps: (i, o) => [
      ['Quarter wavelength', `3 × 10⁸ / (${n(i.f)} × 10⁶) / 4 = ${fx(o.quarter, 1)} mm`],
      ['Sleeve length', i.fit === 'none' ? 'No sleeve is fitted' : `${n(i.mm)} mm is ${n(o.turns)} λ`], ['At its open end', i.fit === 'none' ? 'Nothing blocks the current' : `${n(i.zs)} × tan(360° × ${n(o.turns)}) = ${o.Xabs > 1e4 ? 'over 10 kΩ' : fx(o.X, 0) + ' Ω'}`],
      ['Share on the outside', `36.5 / √((36.5 + 100)² + X²) = ${pct(o.leak)}`]],
    check: { q: 'You measure an antenna’s pattern, and it changes each time you move the feed cable. What is the likely cause?', a: ['The cable has too much loss', 'Current on the outside of the cable', 'The VSWR is too low'], right: 1,
      why: 'If the cable carries current on its outside it radiates, so moving it changes the pattern. A balun or a choke at the feed point is the first thing to try.' },
    limits: 'The split of current is a simplified model, added and not from the book. It treats one arm as 36.5 Ω and the outside of the cable as a fixed 100 Ω. The real value depends on the cable’s length and route. The sleeve is filled with air. Q5.7 itself refers to the 3 cm dipole of Q5.6, which would need a matching network as well.',
  },

  horn: {
    nav: 'Horn', title: 'How big is a 20 dBi horn?',
    ref: 'Example 5.5, pages 171 to 174',
    story: ['Horns with a known gain are the rulers of antenna measurement. Design one with a directivity of 20 dBi at 10 GHz, fed by a WR-90 waveguide, a rectangular metal pipe 22.86 × 10.16 mm inside.'],
    predict: { q: 'You ask for 3 dB more, twice the directivity. What happens to the length of the best horn?', a: ['It grows about 1.4 times', 'It roughly doubles', 'It stays the same'], right: 1,
      why: 'The opening grows by about 1.4 each way, but the length follows the square of the width, so it about doubles. Change the directivity to 23 dBi and watch the length.' },
    inputs: { gain: ['D', 'Directivity wanted', 'dBi'], f: ['f', 'Frequency', 'GHz'], method: ['', 'Opening width A from', '', { solve: 'Equation 5.70', guess: 'First guess' }] },
    outs: [['A', 'Opening width A', o => fx(o.A, 2) + ' mm'], ['B', 'Opening height B', o => fx(o.B, 2) + ' mm'], ['RH', 'Length from the side walls', o => fx(o.RH, 2) + ' mm'], ['RE', 'Length from the top and bottom', o => fx(o.RE, 2) + ' mm'], ['hpH', 'Beamwidth, side to side', o => fx(o.hpH, 1) + '°'], ['hpE', 'Beamwidth, up and down', o => fx(o.hpE, 1) + '°']],
    fig: 'Standard-gain horn', caption: 'To scale, with small ticks every 5 mm and large ones every 25 mm. A red collar at the throat shows the mismatch when the side walls and the top and bottom need different lengths. The dial reads the directivity you asked for.',
    plot: ['Length of the best horn', 'Directivity (dBi)', 'mm'], series: [],
    theory: [
      'Directivity needs area, so the waveguide is flared. A sudden flare fails: the wave reaches the edges of the opening later than the middle, and the edges add out of step. A slow flare works and makes the horn long. The <b>optimum horn</b> is the best compromise: the highest directivity for its length.',
      ['eq', `${v('D')} = ${frac('4π', 'λ²')} × 0.51 ${v('AB')}`],
      ['eq', `${v('A')} = ${rt(`3λ${v('R')}₁`)} &nbsp;&nbsp;&nbsp; ${v('B')} = ${rt(`2λ${v('R')}₂`)}`],
      `${v('R')}₁ and ${v('R')}₂ are the distances from the opening back to where the sloping walls would meet. The 3 and the 2 allow the edge to lag by 3/8 of a wavelength across the width and 1/4 across the height. The field fades towards the side walls, so more lag does less harm there.`,
      'All four walls must also start at the same waveguide. That last condition fixes A, through a fourth-power equation that is solved by trial.'],
    steps: (i, o) => [
      ['Directivity as a ratio', `10<sup>${n(i.gain)}/10</sup> = ${n(o.D)}`], ['Wavelength', `${n(o.lam)} mm`],
      ['Opening width', i.method === 'solve' ? `A⁴ − 22.86A³ + ${n(o.k1)}A = ${n(o.k0 / 1e8, 4)} × 10⁸ gives A = ${fx(o.A, 2)} mm` : `0.45 × ${n(o.lam)} × √${n(o.D)} = ${fx(o.A, 2)} mm`],
      ['Opening height', `B = Dλ² / (4π × 0.51 × A) = ${fx(o.B, 2)} mm`], ['Slant distances', `R₁ = A²/3λ = ${fx(o.R1, 2)} mm and R₂ = B²/2λ = ${fx(o.R2, 2)} mm`],
      ['Do the walls meet?', Math.abs(o.gap) < 0.05 ? `Yes. Both lengths are ${fx(o.RH, 2)} mm` : `No. ${fx(o.RH, 2)} mm and ${fx(o.RE, 2)} mm differ by ${fx(Math.abs(o.gap), 2)} mm`]],
    note: 'All the printed dimensions agree with the model. Page 172 prints the coefficient of A as 214020 in one line and 21402 in the next. The first is right. Page 173 finds that the first guess gives lengths of 168.21 and 162.73 mm. The second follows from Equation 5.67 for B. Equation 5.69, which the book’s steps name, makes the two lengths equal for any A, so it cannot test the guess.',
    check: { q: 'You shorten an optimum horn but keep the same opening. What happens?', a: ['Nothing, the area is the same', 'The gain falls, because the edges lag more', 'The gain rises, because the walls lose less'], right: 1,
      why: 'A steeper flare makes the path to the edge longer than the path to the middle. The area is still there, but its parts add out of step.' },
    limits: 'The beamwidths are rules of thumb from page 171. Metal losses are left out. They are small in a horn.',
  },

  patch: {
    nav: 'Patch', title: 'Can you print an antenna on a circuit board?',
    ref: 'Example 5.7, pages 189 to 191',
    story: ['Design a rectangular patch for Bluetooth at 2.45 GHz on a board 1.588 mm thick with a relative permittivity of 2.2. Then connect it to a 50 Ω track.'],
    predict: { q: 'You switch to a ceramic-filled board with a permittivity of 10.2. What happens to the patch?', a: ['Smaller, with a narrower band', 'Smaller, with a wider band', 'Larger, with a narrower band'], right: 0,
      why: 'The wave is slower in the denser board, so half a wavelength is shorter. More of the field stays trapped under the patch, so it radiates less for the energy it stores, and the band shrinks.' },
    inputs: { f: ['f', 'Frequency', 'GHz'], er: ['εᵣ', 'Board permittivity', ''], d: ['d', 'Board thickness', 'mm'], feed: ['', 'Connection', '', { line: 'Quarter-wave track', inset: 'Inset' }] },
    outs: [['L', 'Patch length L', o => fx(o.L, 2) + ' mm'], ['W', 'Patch width W', o => fx(o.W, 2) + ' mm'], ['Za', 'Resistance at the edge', o => fx(o.Za, 0) + ' Ω'], ['WT', 'Width of the quarter-wave track', o => o.WT < 0.01 ? 'under 0.01 mm' : fx(o.WT, 2) + ' mm'], ['x0', 'Inset depth', o => fx(o.x0, 2) + ' mm'], ['band', 'Band with VSWR below 2', o => pc(o.band, 2)]],
    fig: 'Patch board', caption: 'The copper is to scale: small ticks are 2 mm, large ones 10 mm. The board’s thickness is drawn three times too large. The black arches mark the field that spills from the two edges that radiate.',
    thin: 'The quarter-wave track is now thinner than 0.1 mm, which the book gives as the routine etching limit. Use the inset.',
    plot: ['Band with VSWR below 2', 'Board thickness (mm)', '%'], series: ['now', 'at start'],
    theory: [
      'The patch is a piece of line half a wavelength long, open at both ends. The field spills out past those two ends, and the spilled parts point the same way seen from above. They radiate like two slots, straight up from the board.',
      ['eq', `${v('W')} = ${frac('λ', '2')} ${rt(`2/(ε<sub>r</sub> + 1)`)} &nbsp;&nbsp;&nbsp; ${v('L')} = ${frac('λ', `2${rt('ε<sub>reff</sub>')}`)} − 2Δ${v('L')}`],
      `ε<sub>reff</sub> is the <b>effective permittivity</b>, a little below ε<sub>r</sub> because some of the field is in air. Δ${v('L')} is the extra length the spilled field adds at each end, so the copper is cut shorter.`,
      `The resistance is high at the edge and zero in the middle. So there are two ways to reach 50 Ω: a quarter-wave track of impedance ${rt(`50${v('Z')}<sub>a</sub>`)}, or a notch that connects further in, where the resistance has dropped by cos²(π${v('x')}₀/${v('L')}).`],
    steps: (i, o) => [
      ['Wavelength in air', `300 / ${n(i.f)} = ${fx(o.lam, 2)} mm`], ['Width', `${fx(o.lam, 2)} / 2 × √(2 / ${n(i.er + 1)}) = ${fx(o.W, 2)} mm`], ['Effective permittivity', fx(o.ee, 4)], ['End extension', `${fx(o.dL, 3)} mm at each end`],
      ['Length', `${fx(o.lam, 2)} / (2√${fx(o.ee, 4)}) − 2 × ${fx(o.dL, 3)} = ${fx(o.L, 2)} mm`], ['Edge resistance', `90 × ${n(i.er)}² / ${n(i.er - 1)} × (L/W)² = ${fx(o.Za, 1)} Ω`],
      ...(i.feed === 'line' ? [['Quarter-wave track', `√(50 × ${fx(o.Za, 1)}) = ${fx(o.ZT, 1)} Ω, which is ${o.WT < 0.01 ? 'under 0.01' : fx(o.WT, 2)} mm wide and ${fx(o.LT, 2)} mm long`]] : [['Inset', `${fx(o.L, 2)} / π × arccos √(50 / ${fx(o.Za, 1)}) = ${fx(o.x0, 2)} mm`]]),
      ['Band', `${pc(o.band, 2)}, or ${fx(o.bandMHz, 0)} MHz`]],
    note: 'Page 189 gives √(50 × 254) as 122.69 Ω. It is 112.7 Ω, so the matching track is 0.79 mm wide and not 0.615 mm. The slip carries into the inset on page 190, where 122.69 is also used in place of the 254 Ω edge resistance. Equation 5.97 with 254 Ω gives 14.32 mm and not 11.32 mm. At 11.32 mm this model sees about 104 Ω. The book’s 4.367 mm for the 50 Ω track gives 49.9 Ω. 4.346 mm gives 50.0 Ω.',
    check: { q: 'You need about 80 MHz of band around 2.45 GHz. The patch in this problem gives about 25 MHz. What is the most direct fix?', a: ['A thinner board', 'A thicker board', 'A board with higher permittivity'], right: 1,
      why: '80 MHz is 3.3%. The band grows in proportion to board thickness, so a thicker board with low permittivity helps. The other two make it worse.' },
    limits: 'The edge resistance and band are the book’s approximate formulas for thin boards and assume no loss in the board. The directivity is about 6.6 (8.2 dBi) for a patch narrower than a wavelength. Real patches come out slightly lower.',
  },

  array: {
    nav: 'Phased array', title: 'How do you turn a beam without moving anything?',
    ref: 'Section 5.3.2.1 and Figure 5.45, pages 194 to 196',
    story: ['Ten equal antennas stand in a row, half a wavelength apart. Each is fed 45° ahead of the one before it. Where does the beam point?'],
    predict: { q: 'You set the phase step to zero and widen the spacing from half a wavelength to a full wavelength. What appears?', a: ['A single, narrower beam', 'Extra beams as strong as the main one', 'No beam at all'], right: 1,
      why: 'With a full wavelength between neighbours, the waves also line up along the row, at ±90°. These copies are called grating lobes.' },
    inputs: { N: ['N', 'Number of antennas', ''], d: ['d', 'Spacing', 'λ'], phi: ['φ₀', 'Phase step', '°'] },
    outs: [['beam', 'Beam angle', o => o.visible ? fx(o.beam, 1) + '°' : 'no full beam'], ['hpbw', 'Half-power beamwidth', o => fx(o.hpbw, 1) + '°'], ['DdBi', 'Directivity', o => fx(o.DdBi, 1) + ' dBi'], ['grating', 'Grating lobes', o => String(o.grating)], ['length', 'Length of the row', o => n(o.length) + ' λ']],
    fig: 'Phased array', caption: 'Each dial shows the phase fed to the antenna above it. The black outline on the protractor is the pattern in field strength, and the arm points along the main beam. The spacing shrinks on the drawing when a long row would not fit.',
    plot: ['Pattern of the row', 'Angle from straight ahead (°)', 'dB'], series: [],
    theory: [
      `Take two neighbours and look from an angle θ. The wave from one has a head start of ${v('d')} sinθ, plus whatever phase you fed it. The waves add fully when the two cancel:`,
      ['eq', `${frac(`2π${v('d')}`, 'λ')} sinθ + φ₀ = 0`],
      ['eq', `θ = −arcsin(${frac(`λφ₀`, `2π${v('d')}`)})`],
      `Away from that angle the ${v('N')} waves drift out of step. Their sum is the <b>array factor</b>, sin(${v('N')}Ψ/2) / (${v('N')} sin(Ψ/2)), where Ψ is the total phase step seen from θ. More antennas make it fall away faster, so the beam is narrower.`,
      'The first side lobe is about 13 dB down when all the antennas are fed equally. Feeding the outer ones less lowers it and widens the beam. The pattern of the real antenna used multiplies this one.',
      'With electronic phase shifters the beam moves in microseconds. Turning a large antenna takes seconds.'],
    steps: (i, o) => [
      ['Sine of the beam angle', `−(${n(i.phi)}) / (360 × ${n(i.d)}) = ${fx(-i.phi / 360 / i.d, 3)}`], ['Beam direction', o.visible ? `${fx(o.beam, 2)}°` : 'A sine cannot exceed 1, so no angle brings all the waves into step'],
      ['Half-power points', `${fx(o.lo, 1)}° and ${fx(o.hi, 1)}°, so ${fx(o.hpbw, 1)}° wide`], ['Directivity', `${n(o.D)}, or ${fx(o.DdBi, 1)} dBi, for antennas that radiate equally all round`],
      ['Grating lobes', o.grating ? `${o.grating}, at ${o.beams.filter(b => !o.visible || Math.abs(b - o.beam) > 0.01).map(b => fx(b, 0) + '°').join(' and ')}` : 'none']],
    note: 'Page 194 gives the angle as 14.3°, from 45°/π. That skips the arcsine in Equation 5.106. The exact angle is 14.5°, and it is negative with the book’s sign convention, as Figure 5.45 shows. The two forms part company at larger angles: a 120° step gives 41.8°, where the short form gives 38.2°.',
    check: { q: 'A radar steers its beam to 60° either side with one antenna every 0.9 λ. Operators see false targets on the far side. What would you change?', a: ['More antennas at the same spacing', 'Closer spacing, near half a wavelength', 'More transmitter power'], right: 1,
      why: 'At 0.9 λ, steering the beam brings a grating lobe into view, and it sees targets in the wrong direction. At half a wavelength no full grating lobe fits until the beam itself reaches ±90°.' },
    limits: 'The antennas do not affect each other here. In a real row they couple, which changes their impedance and the pattern (section 5.3.4).',
    recap: 'Chapter 5 is one idea in many shapes. Wires, horns, patches and rows of antennas all shape a current, and the size of that current in wavelengths sets the beam.',
  },
};
