// All wording, in one object. To add a language, copy S and translate the text. Leave keys and functions alone.
// Functions receive p (control values), r (model results) and F (number formatters from app.js).
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const v = (s, sub) => `<i>${s}</i>${sub ? `<sub>${sub}</sub>` : ''}`;
const eq = s => `<p class="eq">${s}</p>`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

export const S = {
  title: 'Diodes, op amps and transistors in ten circuits',
  intro: 'Ten problems from a circuit-simulation textbook, worked as electronics. Guess first, then move a slider and watch the circuit respond. You need basic algebra and Ohm’s law. You do not need PSPICE or MATLAB.',
  safety: 'For learning only. Do not use this lesson to build or repair equipment. Mains circuits can kill, capacitors stay charged after power is removed, and a battery charged without proper control can catch fire.',
  nav: 'Problems', prev: 'Previous', next: 'Next', skip: 'Skip to the problem',
  predictH: 'Predict', theoryH: 'Why it happens', workH: 'Work it through', bookH: 'Compared with the book', checkH: 'Check',
  workNote: 'These numbers follow the controls above.',
  reset: 'Reset to the book’s values', right: 'Yes.', wrong: 'Not quite.', atBook: 'At the book’s values', now: 'Now', quantity: 'Quantity',
  startLine: 'The controls are at the book’s values. Move one.', resetLine: 'Back at the book’s values.', noChange: 'nothing here moves', became: (name, word) => ` The ${name} is now <b>${word}</b>.`, ghost: 'At the book’s values', ref: 'From the book:',
  up: 'up', down: 'down', back: 'back where it was', moved: 'The controls are where you left them.',
  changed: (name, dir, ups, downs, same) => `<b>${name} ${dir}</b>, so ` +
    ([ups.length && `${list(ups)} up`, downs.length && `${list(downs)} down`].filter(Boolean).join(', and ') || S.noChange) + (same.length && (ups.length || downs.length) ? `. No change in ${list(same)}.` : '.'),
  numbers: 'Show the plotted numbers', plotHelp: 'Point at the plot, or select it and press the arrow keys, to read values.', off: 'off', on: 'on', none: 'None',
  figNote: 'Drawn on one test board. Parts are not to scale. The capacitor’s size and the resistors’ colour bands follow their values.',
  end: 'That is the last problem. All ten came down to the same step: find the voltage and current that satisfy the device and the circuit at once.',
  footer: 'Problems restated from J. O. Attia, <cite>PSPICE and MATLAB for Electronics: An Integrated Approach</cite>, 2nd edition (CRC Press, 2010). An unofficial study aid, not endorsed by the author or publisher.',
  figureAlt: (title, line) => `Drawing of the circuit for “${title}”. ${line}`,
};

S.problems = {
  thermistor: {
    nav: 'Thermistor', title: 'Reading temperature with a thermistor', ref: 'Example 3.4, pages 87 to 89',
    setup: '<p>A thermistor is a resistor whose value falls steeply as it warms. This one is 25 kΩ at 298 K (25 °C). It sits in series with a fixed 25 kΩ resistor across 10 V, and a meter reads the voltage across it. What does the meter show as the temperature rises?</p>',
    predict: { q: 'The thermistor goes from 300 K to 350 K. What happens to the meter reading?', options: ['It rises by about half', 'It falls a little, by about 10%', 'It falls to about a quarter'], answer: 2,
      why: 'From about 4.8 V it drops to about 1.2 V. The thermistor loses most of its resistance in 50 degrees, so the fixed resistor takes most of the 10 V.' },
    controls: { T: 'Temperature', B: 'Material constant β', RS: 'Fixed resistor R<sub>S</sub>', VS: 'Supply' },
    outputs: { RT: 'thermistor resistance', V: 'meter reading', I: 'current', slope: 'fall per degree' },
    fig: { rs: 'RS', rt: 'Thermistor', block: 'Heated block', out: 'Meter' },
    plot: [{ title: 'Voltage across the thermistor', x: 'Temperature, K', y: 'V', series: ['This circuit'], dots: 'Book, table 3.10 (PSPICE)' }],
    theory: `<p>Heat frees charge carriers in the thermistor, so its resistance falls exponentially:</p>${eq(`${v('R', 'T')} = ${v('R', 'O')} exp[ β ( ${frac('1', v('T'))} − ${frac('1', v('T', 'O'))} ) ]`)}
      <p>${v('R', 'O')} is the resistance at the reference temperature ${v('T', 'O')}, and β, in kelvin, says how steep the curve is. The two resistors share the supply in proportion to their size:</p>${eq(`${v('V')} = ${v('V', 'S')} ${frac(v('R', 'T'), `${v('R', 'S')} + ${v('R', 'T')}`)}`)}
      <p>The reading responds most strongly where ${v('R', 'T')} is close to ${v('R', 'S')}. You choose ${v('R', 'S')} to put that sensitive point at the temperature you care about.</p>`,
    work: (p, r, F) => [`Thermistor: 25 kΩ × exp[${p.B} × (1/${p.T} − 1/298)] = <b>${F.ohm(r.RT)}</b>`, `Current: ${F.v(p.VS)} ÷ (${F.ohm(p.RS)} + ${F.ohm(r.RT)}) = <b>${F.a(r.I)}</b>`, `Meter: ${F.a(r.I)} × ${F.ohm(r.RT)} = <b>${F.v(r.V)}</b>`],
    book: '<p>The book’s answer is a PSPICE run. At 300 K it prints 4.734 V and this lesson gives 4.776 V. The formula and the parts are the same. The difference is rounding: the simulation listing writes 1/298 as 0.00336, and 1/298 is 0.0033557. Put 0.00336 into this model and it reproduces the whole table.</p>',
    check: { q: 'You want the best sensitivity near 350 K, where this thermistor is about 3.4 kΩ. Which fixed resistor do you choose?', options: ['250 kΩ', '25 kΩ', '3.3 kΩ'], answer: 2,
      whys: ['With 250 kΩ the thermistor gets about 1% of the supply, so there is little voltage left to change.', 'At 350 K the thermistor is far smaller than 25 kΩ, so most of the voltage sits on the fixed resistor.', 'With the two resistances about equal, a change in either moves the reading most.'] },
    link: 'a junction whose voltage also depends on temperature',
  },
  diode: {
    nav: 'Diode and temperature', title: 'A diode as it warms up', ref: 'Example 6.2, pages 220 to 222',
    setup: '<p>A 5 V supply feeds a 1N4009 diode through three resistors: 50 kΩ and 20 kΩ divide the supply, and 50 kΩ leads to the diode. The current is only about 15 µA. The meter reads the voltage across the diode while its temperature goes from 0 to 100 °C.</p>',
    predict: { q: 'The diode warms from 20 °C to 50 °C. What happens to the voltage across it?', options: ['It falls by about 70 mV', 'It stays at 0.7 V', 'It rises by about 70 mV'], answer: 0,
      why: 'It falls about 2.3 mV for each degree. That is steady enough to use a plain diode as a thermometer.' },
    controls: { TC: 'Diode temperature', VS: 'Supply', R3: 'Resistor R3' },
    outputs: { V: 'diode voltage', I: 'diode current', Is: 'saturation current', rd: 'dynamic resistance' },
    fig: { d: 'Diode', out: 'Meter' },
    plot: [{ title: 'Diode voltage against temperature', x: 'Temperature, °C', y: 'V', series: ['This circuit'], dots: 'Book, table 6.2 (PSPICE)' }],
    theory: `<p>A forward-biased diode follows the diode equation:</p>${eq(`${v('i', 'D')} = ${v('I', 'S')} [ exp( ${frac(v('v', 'D'), `${v('n')} ${v('V', 'T')}`)} ) − 1 ]`)}${eq(`${v('V', 'T')} = ${frac(`${v('k')} ${v('T')}`, v('q'))}`)}
      <p>${v('V', 'T')} is the thermal voltage, about 25.9 mV at 27 °C, from Boltzmann’s constant ${v('k')}, the absolute temperature ${v('T')} and the electron’s charge ${v('q')}. ${v('I', 'S')} is the saturation current, a tiny leakage, and ${v('n')} is a constant between 1 and 2 (1 here). Turn it round and the voltage is ${v('n')} ${v('V', 'T')} ln(${v('i', 'D')}/${v('I', 'S')}): ten times the current adds only 60 mV.</p>
      <p>Warming raises ${v('V', 'T')}, which alone would raise the voltage. But ${v('I', 'S')} grows far faster, about 17% per degree near room temperature in this model, and that wins. The voltage falls.</p>`,
    work: (p, r, F) => [`Divider seen by the diode: ${F.v(p.VS)} × 20/(50 + 20) = <b>${F.v(r.Vth)}</b>, behind ${F.ohm(r.Rth)}`, `Thermal voltage at ${p.TC} °C: <b>${F.v(r.Vt)}</b>`, `Saturation current at ${p.TC} °C: <b>${F.a(r.Is)}</b>`, `The current that fits both the resistors and the diode: <b>${F.a(r.I)}</b>`, `Diode voltage: ${F.v(r.Vt)} × ln(${F.a(r.I)} ÷ ${F.a(r.Is)}) = <b>${F.v(r.V)}</b>`],
    book: `<p>The book’s answer is a PSPICE run. This model uses the same diode parameters (saturation current 0.1 pA, series resistance 4 Ω) and PSPICE’s default law for saturation current against temperature. It matches all eleven rows of table 6.2 within 0.1 mV.</p>
      <p>Two things on these pages do not fit that table. Equation 6.6 raises the saturation current by 7.2% per degree. Used here, it gives a fall of about 0.5 mV per degree, not the 2.3 mV the book finds. And figure 6.2 swaps the names of R2 and R3 compared with the simulation listing. The drawing here follows the listing, because that produced the printed numbers.</p>`,
    check: { q: 'You raise the supply so that the diode current is ten times larger, at the same temperature. The diode voltage…', options: ['rises by about 60 mV', 'rises tenfold', 'does not change at all'], answer: 0,
      whys: ['Voltage follows the logarithm of current, and one decade costs about 60 mV at room temperature.', 'That is how a resistor behaves. A diode’s voltage follows the logarithm of its current.', 'It changes a little. This is why “0.7 V” is a useful estimate but not a constant.'] },
    link: 'using one-way flow to turn alternating current into charge',
  },
  charger: {
    nav: 'Battery charger', title: 'Charging a battery through one diode', ref: 'Example 6.3, pages 223 to 225',
    setup: '<p>A sine source with a 16 V peak at 60 Hz charges a 12 V battery through a 50 Ω resistor and a 1N4448 diode. Current can flow only while the source is above the battery voltage plus the diode’s drop. Find the peak current, the average current, and the charge delivered in 50 ms.</p>',
    predict: { q: 'The source swings above 12 V on each positive peak. For how much of each cycle does current flow?', options: ['Half of it', 'About a fifth of it', 'Three quarters of it'], answer: 1,
      why: 'About 76° out of 360°. The source has to climb past 12.6 V before anything happens, and it is above that only near its peak.' },
    controls: { Vm: 'Source peak', VB: 'Battery voltage', R: 'Series resistor R' },
    outputs: { peak: 'peak current', avg: 'average current', charge50: 'charge in 50 ms', angle: 'conduction angle', piv: 'reverse voltage on the diode' },
    fig: { src: 'Source', peak: 'peak volts', d: 'Diode', dial: 'Conducting, out of 360°', batt: 'Battery', avg: 'Average current' },
    plot: [{ title: 'Current into the battery, two cycles', x: 'Time, ms', y: 'mA', series: ['This circuit'], dots: 'Book, table 6.3 (PSPICE)' }],
    theory: `<p>While the diode conducts, the resistor sets the current:</p>${eq(`${v('i')} = ${frac(`${v('v', 'S')} − ${v('V', 'B')} − ${v('v', 'D')}`, v('R'))}`)}
      <p>${v('v', 'S')} is the source at that instant, ${v('V', 'B')} the battery voltage and ${v('v', 'D')} the diode’s drop, near 0.7 V. The rest of the time the current is zero. This is a half-wave rectifier with a battery as the load.</p>
      <p>Small changes in the source or battery matter a lot, because the current depends on the small gap between them. On the negative peak the diode must block the source and the battery added together.</p>`,
    work: (p, r, F) => [`Gap at the peak: ${F.v(p.Vm)} − ${F.v(p.VB)} = <b>${F.v(p.Vm - p.VB)}</b>`, r.peak > 1e-5 ? `Peak current: roughly (${F.v(p.Vm - p.VB)} − 0.7 V) ÷ ${F.ohm(p.R + 2)}. Solving for the diode’s real drop gives <b>${F.a(r.peak)}</b>` : 'The source never gets far enough above the battery, so <b>no useful current flows</b>', `Average over a full cycle: <b>${F.a(r.avg)}</b>`, `Charge in 50 ms (three cycles): ${F.a(r.avg)} × 0.05 s = <b>${F.c(r.charge50)}</b>`, `Worst reverse voltage: ${F.v(p.Vm)} + ${F.v(p.VB)} = <b>${F.v(r.piv)}</b>`],
    book: '<p>The book’s answers come from a PSPICE run, sampled every 0.5 ms: 63.27 mA peak, 8.670 mA average and 437.8 µC. This model uses the same diode (saturation current 0.1 pA, 2 Ω in series) and steps about 20 times finer: 63.41 mA, 8.79 mA and 439.7 µC. Coarse samples miss the exact top of the pulse. They also put some of the plotted points off the curve: the book prints 2.06 mA at 6 ms, when its source is only 0.33 V above the battery, too little to drive this diode. The book’s charge divided by 50 ms is 8.76 mA, so its average, taken as a plain mean of the samples, is also slightly low.</p>',
    note: 'A real 12 V battery needs a charger that limits voltage and current. This circuit limits neither.',
    check: { q: 'Added question, using the values of problem 6.4 on page 249 (18 V peak, 12 V battery, 100 Ω). The book prints no answer. Treat the diode as ideal. What is the conduction angle?', options: ['About 96°', 'About 180°', 'About 42°'], answer: 0,
      whys: ['Conduction starts when 18 sin θ = 12, at 41.8°, and ends at 138.2°. The difference is 96.4°.', 'That would be true with no battery. Here the source must pass 12 V first.', '41.8° is where conduction starts, not how long it lasts.'] },
    link: 'using both halves of the cycle, and storing charge between peaks',
  },
  rectifier: {
    nav: 'Smoothing capacitor', title: 'Smoothing a bridge rectifier', ref: 'Example 6.4, pages 226 to 230',
    setup: '<p>A transformer steps 120 V, 60 Hz mains down to about 17.7 V peak. Four 1N4150 diodes in a bridge turn both halves of the wave the same way up, and a 100 µF capacitor holds the output between peaks while a 10 kΩ load drains it. Find the average output and the ripple, and how the load changes them.</p>',
    predict: { q: 'The load resistance falls from 10 kΩ to 1 kΩ, so the load draws ten times the current. The ripple…', options: ['grows several times larger', 'shrinks to a tenth', 'stays the same, as the capacitor has not changed'], answer: 0,
      why: 'Between peaks the capacitor alone supplies the load. Ten times the current drains it almost ten times as far.' },
    controls: { RL: 'Load R<sub>L</sub>', C: 'Capacitor C', full: 'Second pair of diodes' },
    outputs: { avg: 'average output', pp: 'peak-to-peak ripple', rms: 'rms ripple', Iload: 'load current', Ipeak: 'peak diode current' },
    fig: { tx: 'Transformer', secv: '17.7 V peak', four: 'Bridge diodes', one: 'Two diodes left', out: 'Output', ripple: 'Ripple' },
    plot: [{ title: 'Output and rectified source, two mains cycles', x: 'Time, ms', y: 'V', series: ['Output', 'Rectified source'] }],
    theory: `<p>Near each peak the diodes conduct and refill the capacitor. Then the source drops away, the diodes switch off, and the load drains the capacitor. If the droop is small, it is close to</p>${eq(`Δ${v('V')} ≈ ${frac(v('I', 'load'), `${v('f', 'refill')} ${v('C')}`)}`)}
      <p>${v('I', 'load')} is the load current, ${v('C')} the capacitance and ${v('f', 'refill')} the number of refills a second: 120 for the bridge on 60 Hz mains, 60 with two diodes removed. In the bridge the current always passes through two diodes, so the output peaks about two diode drops below the secondary.</p>
      <p>A bigger capacitor smooths better, but the refill then comes as a shorter, sharper pulse. Watch the peak diode current.</p>`,
    work: (p, r, F) => [`Load current: ${F.v(r.avg)} ÷ ${F.ohm(p.RL)} = <b>${F.a(r.Iload)}</b>`, `Time between refills: <b>${F.s(r.gap)}</b>`, `Estimated droop: ${F.a(r.Iload)} × ${F.s(r.gap)} ÷ ${F.f(p.C)} = <b>${F.v(r.estimate)}</b>`, `Stepping the whole circuit through time gives <b>${F.v(r.pp)}</b>${r.pp < r.estimate * 0.98 ? '. It is less, because each refill starts before the full gap has passed' : ''}`, ...(r.pp > 0.25 * r.hi ? ['The droop is now a large part of the output, so the estimate is rough. Trust the stepped value.'] : [])],
    book: `<p>The book’s answers come from a PSPICE run. This model keeps its transformer ratio, coupling and diode parameters (saturation current 0.01 pA, 1 Ω in series), but leaves out the transformer’s small leakage inductance. The averages are close: 16.15 V here against about 16.08 V read from figure 6.10, at 10 kΩ.</p>
      <p>The ripple does not agree. Figure 6.10 shows about 0.11 V rms at 10 kΩ, and this model gives 0.036 V. The book’s own table 6.4 suggests why: the output falls steadily from 5 ms to 20 ms, with no refill at the mains peak near 12.5 ms. The run seems to have stepped over some peaks, which would exaggerate the ripple and explain the zigzag in figure 6.10. The rate of fall in the table, 0.08 V every 5 ms, matches this model.</p>`,
    note: 'The primary is at mains voltage, which can kill. A charged capacitor can also shock or burn after the plug is out.',
    check: { q: 'You remove two of the four diodes, so only one half of the wave gets through, with the same capacitor and load. The ripple is about…', options: ['the same', 'half as large', 'twice as large'], answer: 2,
      whys: ['The capacitor now waits a whole mains cycle between refills, not half of one.', 'Fewer refills make the ripple worse.', 'The gap between refills doubles, so the droop roughly doubles. Try it with the switch.'] },
    link: 'holding the output steady even when the source and load move',
  },
  zener: {
    nav: 'Zener regulator', title: 'Holding 12 V with a zener diode', ref: 'Example 6.7, pages 235 to 237',
    setup: '<p>An 18 V source feeds a load through a 400 Ω resistor. A 1N4742 zener diode, which breaks down near 12 V, sits across the load, facing backwards. Find the output voltage as the load goes from 1 kΩ to 51 kΩ.</p>',
    predict: { q: 'The load goes from 1 kΩ to 51 kΩ, so it takes far less current. Where does the spare current go?', options: ['Nowhere. The source just supplies less', 'Into the zener diode', 'Back into the source'], answer: 1,
      why: 'The output barely moves, so the current through the 400 Ω resistor barely moves. What the load gives up, the zener takes.' },
    controls: { RL: 'Load R<sub>L</sub>', VS: 'Source', RS: 'Series resistor R<sub>S</sub>' },
    outputs: { V: 'output voltage', IS: 'source current', IL: 'load current', IZ: 'zener current', PZ: 'zener power' },
    fig: { z: 'Zener', out: 'Meter', heat: 'Zener heat', over: 'Over its 1 W' },
    plot: [{ title: 'Output against load resistance', x: 'Load, Ω (log scale)', y: 'V', series: ['This circuit'], dots: 'Book, table 6.7 (PSPICE)' }],
    theory: `<p>Below its breakdown voltage a reverse-biased zener passes almost nothing. Above it, current rises steeply with very little extra voltage. The slope is the dynamic resistance:</p>${eq(`${v('r', 'Z')} = ${frac(`Δ${v('V', 'Z')}`, `Δ${v('I', 'Z')}`)}`)}
      <p>Here that is about 11 to 20 Ω, so a change of several milliamps moves the output by only a tenth or two of a volt. The currents always add up: the source current is the load current plus the zener current.</p>
      <p>There are limits at both ends. If the load takes all the current, the zener falls out of breakdown and the circuit is just two resistors. And the zener destroys itself above a maximum current:</p>${eq(`${v('I', 'ZM')} = ${frac(v('P', 'Z'), v('V', 'Z'))}`)}<p>where ${v('P', 'Z')} is its rated power. A 1N4742 is a 1 W part (from its data sheet, not the book).</p>`,
    work: (p, r, F) => [`Without the zener the output would be ${F.v(p.VS)} × ${F.ohm(p.RL)} ÷ (${F.ohm(p.RS)} + ${F.ohm(p.RL)}) = <b>${F.v(r.Vopen)}</b>${r.regulating ? ', above 12 V, so the zener conducts' : '. That is not enough to drive the zener, so <b>it does not regulate</b>'}`, `Source current: (${F.v(p.VS)} − ${F.v(r.V)}) ÷ ${F.ohm(p.RS)} = <b>${F.a(r.IS)}</b>`, `Load current: ${F.v(r.V)} ÷ ${F.ohm(p.RL)} = <b>${F.a(r.IL)}</b>`, `Zener current: the difference, <b>${F.a(r.IZ)}</b>`, `Zener power: ${F.v(r.V)} × ${F.a(r.IZ)} = <b>${F.w(r.PZ)}</b>${r.PZ > 1 ? '. <b>That is over its 1 W rating. A real one would burn out</b>' : ''}`],
    book: '<p>The book’s answer is a PSPICE run, and this model uses the same zener: breakdown at 12 V and 5 µA, with 9 Ω in series. It matches all eleven rows of table 6.7 to within a millivolt, from 12.181 V at 1 kΩ to 12.331 V at 51 kΩ.</p>',
    check: { q: 'With the book’s values, which case is hardest on the zener?', options: ['A short circuit across the load', 'A 1 kΩ load', 'No load connected at all'], answer: 2,
      whys: ['A short takes the output to 0 V. The zener is off, though the 400 Ω resistor then has all 18 V across it.', 'The load takes 12 mA here, which spares the zener.', 'With no load, all of the source current goes through the zener.'] },
    link: 'a part that amplifies',
  },
  inverting: {
    nav: 'Op-amp gain', title: 'An op amp that runs out of room', ref: 'Example 7.1, pages 257 to 259',
    setup: '<p>A 741 op amp runs from +15 V and −15 V. The signal reaches its inverting input through R1, and R2 feeds the output back to the same input. Find the gain, the largest output, and the range of inputs it can amplify faithfully.</p><p>The controls start at R1 = 1 kΩ. The book’s text says 2 kΩ, but its simulation used 1 kΩ (see “Compared with the book”).</p>',
    predict: { q: 'With a gain of −5, the input swings to 4 V. What does the output do?', options: ['It swings to 20 V, upside down', 'It flattens near 14.6 V', 'It drops to zero to protect itself'], answer: 1,
      why: 'The output cannot go beyond the supplies. It flattens a little short of 15 V, and the tops of the wave are lost.' },
    controls: { Vin: 'Input peak', R1: 'Input resistor R1', R2: 'Feedback resistor R2', VCC: 'Supplies ±' },
    outputs: { gain: 'gain (size only)', peak: 'output peak', vinMax: 'largest clean input', lost: 'output lost to clipping' },
    fig: { out: 'Output peak' }, traces: ['Input', 'Output'],
    plot: [{ title: 'Output against input', x: 'Input, V', y: 'Output, V', series: ['This circuit'], dots: 'Book, table 7.1 (PSPICE)' }],
    theory: `<p>The op amp multiplies the difference between its two inputs by a huge factor. With feedback, it moves the output until that difference is almost nothing. The + input is grounded, so the − input also sits at 0 V. The input current ${v('V', 'IN')}/${v('R', '1')} has nowhere to go but through ${v('R', '2')}, and so</p>${eq(`${frac(v('V', 'O'), v('V', 'IN'))} = − ${frac(v('R', '2'), v('R', '1'))}`)}
      <p>The gain depends on two resistors, not on the op amp. The minus sign means the output is upside down.</p>
      <p>All this holds only while the output can reach the value it needs. A 741 stops a little short of its supplies. Past that point the output clips and the − input no longer sits at 0 V.</p>`,
    work: (p, r, F) => [`Gain: −${F.ohm(p.R2)} ÷ ${F.ohm(p.R1)} = <b>${F.num(r.ideal)}</b>`, `Output it needs: ${F.num(r.ideal)} × ${F.v(p.Vin)} = <b>${F.v(r.want)}</b> at the peak`, `Output it can reach: ${F.v(p.VCC)} − 0.39 V = <b>±${F.v(r.limit)}</b>`, r.clipped ? `The need is larger, so the wave <b>clips at ${F.v(r.limit)}</b>` : 'The need fits, so the wave is <b>clean</b>', `Largest clean input: ${F.v(r.limit)} ÷ ${F.num(Math.abs(r.gain))} = <b>${F.v(r.vinMax)}</b>`],
    book: `<p>The book’s answers come from a PSPICE run with its library model of the 741. It gives a gain of −4.9995, limits of ±14.61 V and a clean input range of ±2.92 V. This lesson matches those three. It uses a much simpler op amp: an open-loop gain of 200,000 (a typical data-sheet figure), and an output that stops 0.39 V short of the supply, set from the book’s 14.61 V. At other supply voltages that 0.39 V is an assumption. Real 741s often stop 1 to 2 V short.</p>
      <p>The problem text gives R1 as 2 kΩ, which would make the gain −2.5. The simulation listing has 1 kΩ, and the printed answers belong to 1 kΩ. Set R1 to 2 kΩ to see the difference.</p>`,
    check: { q: 'You need a gain of −10 and a 2 V peak input, on ±15 V supplies. What happens?', options: ['It works, with a 20 V output', 'It clips', 'It works if you double both resistors'], answer: 1,
      whys: ['20 V is beyond the ±15 V supplies.', 'It would need 20 V and has about 14.6 V. Lower the gain, shrink the input, or raise the supplies.', 'Doubling both leaves the ratio, and so the gain and the clipping, the same.'] },
    link: 'the same feedback, and what it does to speed',
  },
  noninverting: {
    nav: 'Gain and bandwidth', title: 'Trading gain for bandwidth', ref: 'Example 7.2, pages 260 to 262',
    setup: '<p>The signal now goes to the + input of a 741, with R1 = 1 kΩ to ground and R2 = 9 kΩ from the output. At low frequency the gain is 10. Find the frequency where the gain has dropped by 3 dB, and the frequency where it has fallen to 1.</p>',
    predict: { q: 'You raise R2 so that the low-frequency gain goes from 10 to 100. What happens to the bandwidth?', options: ['It drops to about a tenth', 'It stays the same', 'It grows tenfold'], answer: 0,
      why: 'Gain times bandwidth stays near 1 MHz for a 741. Ten times the gain leaves a tenth of the bandwidth.' },
    controls: { R2: 'Feedback resistor R2', f: 'Signal frequency' },
    outputs: { mid: 'low-frequency gain', gain: 'gain at this frequency', f3: 'bandwidth (−3 dB)', funity: 'unity-gain frequency', open: 'op amp’s own gain here' },
    fig: { out: 'Gain here' }, traces: ['Input', 'Output'],
    plot: [{ title: 'Gain against frequency', x: 'Frequency, Hz (log scale)', y: 'dB', series: ['With feedback', 'Op amp alone'], dots: 'Book, table 7.2 (PSPICE)' }],
    theory: `<p>Here the feedback holds the − input equal to the + input, and the low-frequency gain is</p>${eq(`${frac(v('V', 'O'), v('V', 'IN'))} = 1 + ${frac(v('R', '2'), v('R', '1'))}`)}
      <p>A 741 is deliberately slow. Its own gain, the open-loop gain, starts near 200,000 but falls in proportion to frequency from a few hertz up. Feedback can hold the circuit’s gain steady only while the open-loop gain is well above it. On the plot, the flat line runs until it meets the falling one. So</p>${eq(`gain × bandwidth ≈ 1 MHz`)}
      <p>Gains are often given in decibels: 20 log<sub>10</sub>(gain). Ten times is 20 dB, one is 0 dB, and −3 dB is a factor of 0.707.</p>`,
    work: (p, r, F) => [`Low-frequency gain: 1 + ${F.ohm(p.R2)} ÷ 1 kΩ = <b>${F.num(r.G)}</b>, or ${F.db(r.G)}`, `Bandwidth, from the rule: 1 MHz ÷ ${F.num(r.G)} = <b>${F.hz(1e6 / r.G)}</b>`, `Bandwidth, from the full model: <b>${F.hz(r.f3)}</b>${r.G < 4 ? '. The op amp’s second lag stretches the response at low gain' : ''}`, `At ${F.hz(p.f)} the op amp alone has a gain of ${F.num(r.open)}, and the circuit has <b>${F.num(r.gain)}</b>, or ${F.db(r.gain)}`],
    book: `<p>The book’s table is a PSPICE run with its library 741. This lesson uses a simpler op amp with two lags. Its gain-bandwidth of 0.993 MHz and second lag at 1.727 MHz were fitted to two rows of table 7.2, at 100 kHz and 1 MHz. The other rows then agree within 0.03 dB up to 40 MHz, and within 0.3 dB at 100 MHz.</p>
      <p>The book reports a 3 dB frequency of 100 kHz and a unity-gain frequency of 1 MHz. Those are the nearest points of a sweep with five points per decade. The table itself is only 2.79 dB down at 100 kHz and already at −0.96 dB at 1 MHz. Between the points, the crossings are near 105 kHz and 915 kHz.</p>`,
    check: { q: 'You need a gain of 100 with 50 kHz of bandwidth from 741s. What works?', options: ['One 741 with a gain of 100', 'Two stages with a gain of 10 each', 'One 741 with larger resistors in the same ratio'], answer: 1,
      whys: ['One stage at a gain of 100 has only about 10 kHz.', 'Each stage has about 105 kHz. Two in a row have about 68 kHz, still enough.', 'The same ratio gives the same gain, and so the same 10 kHz.'] },
    link: 'opening up the amplifier to set one transistor’s operating point',
  },
  mosfet: {
    nav: 'MOSFET bias', title: 'Steadying a MOSFET with a source resistor', ref: 'Example 8.5, pages 314 to 316, with example 8.2, pages 303 to 305',
    setup: '<p>Two 9 MΩ resistors hold the gate of an n-channel MOSFET (2N4351) at half of a 10 V supply. The drain connects through 8 kΩ, and the source through R<sub>S</sub>. Find the drain current as R<sub>S</sub> goes from 5 kΩ to 10 kΩ.</p>',
    predict: { q: 'R<sub>S</sub> doubles from 5 kΩ to 10 kΩ. The drain current…', options: ['halves exactly', 'falls, but by less than half', 'does not change, as the gate voltage is fixed'], answer: 1,
      why: 'It falls from 0.358 mA to 0.203 mA. As the current drops, the source voltage drops too, which turns the MOSFET on a little harder and makes up part of the loss.' },
    controls: { RS: 'Source resistor R<sub>S</sub>', RD: 'Drain resistor R<sub>D</sub>', VT: 'Threshold voltage', VDD: 'Supply' },
    outputs: { ID: 'drain current', VGS: 'gate-source voltage', VDS: 'drain-source voltage', gm: 'transconductance', region: 'region' },
    regions: { cutoff: 'cut off', triode: 'triode', saturation: 'saturation' },
    fig: { gate: 'Gate', link: 'wire' },
    plot: [{ title: 'Where the transistor and the bias resistor agree', x: 'Gate-source voltage, V', y: 'mA', series: ['Transistor', 'Bias line'], dots: 'Book, table 8.3 (PSPICE)' }],
    theory: `<p>No current flows until the gate-source voltage passes the threshold ${v('V', 'T')}. Above it, with enough voltage left across the transistor (${v('V', 'DS')} ≥ ${v('V', 'GS')} − ${v('V', 'T')}), it is in saturation and</p>${eq(`${v('I', 'D')} = ${v('k', 'n')} (${v('V', 'GS')} − ${v('V', 'T')})<sup>2</sup> (1 + λ${v('V', 'DS')})`)}
      <p>${v('k', 'n')} depends on the transistor’s size and material, and λ is a small correction. The resistors give a second relation, where ${v('V', 'G')} is the gate voltage:</p>${eq(`${v('V', 'GS')} = ${v('V', 'G')} − ${v('I', 'D')} ${v('R', 'S')}`)}
      <p>The circuit settles where the curve and the straight line cross. ${v('R', 'S')} is a form of feedback: if the current tries to rise, the source voltage rises and closes the gate a little. Move the threshold, as if you had picked another transistor from the box, and see how little the current moves when ${v('R', 'S')} is large.</p>
      <p>If ${v('V', 'DS')} gets too small, the transistor enters the triode region and acts more like a resistor than a current source.</p>`,
    work: (p, r, F) => [`Gate: ${F.v(p.VDD)} × 9/(9 + 9) = <b>${F.v(r.VG)}</b>. The gate draws no current`, r.region === 'cutoff' ? `That is not above the threshold of ${F.v(p.VT)}, so <b>the transistor is off</b>` : `Curve and line cross at ${v('V', 'GS')} = <b>${F.v(r.VGS)}</b>, which is ${F.v(r.ov)} above the threshold`, `Drain current: (${F.v(r.VG)} − ${F.v(r.VGS)}) ÷ ${F.ohm(p.RS)} = <b>${F.a(r.ID)}</b>`, `Left across the transistor: ${F.v(p.VDD)} − ${F.a(r.ID)} × ${F.ohm(p.RD + p.RS)} = <b>${F.v(r.VDS)}</b>`, `Region: <b>${S.problems.mosfet.regions[r.region]}</b>${r.region === 'triode' ? `. The drain resistor takes too much voltage` : ''}`],
    book: '<p>The book’s answers come from PSPICE runs. This model uses the same transistor (threshold 2.24 V, 125 µA/V² for a channel 59 µm wide and 10 µm long, λ = 0.005 per volt). It matches all six drain currents in table 8.6 and the conducting rows of table 8.3 to within one unit in the last printed digit. When the transistor is off, PSPICE prints 5 pA, a tiny leak it adds to help its arithmetic. This model gives zero. The book prints the part name both as M2N4351 and M2N4531.</p>',
    check: { q: 'You replace R<sub>S</sub> with a wire and drop the gate voltage to get the same current. What have you lost?', options: ['Steadiness when the transistor or temperature changes', 'The ability to turn the MOSFET on', 'Nothing'], answer: 0,
      whys: ['Without R<sub>S</sub>, nothing pushes back when the threshold shifts, and the current follows the full square law.', 'It still turns on, as long as the gate is above the threshold.', 'The current is right only for that one transistor at that one temperature.'] },
    link: 'the same trick for a bipolar transistor',
  },
  bjt: {
    nav: 'BJT bias', title: 'A bias point that ignores the transistor', ref: 'Example 8.3, pages 308 to 310, with example 8.1, pages 298 to 301',
    setup: '<p>A 2N2222 transistor runs from 10 V. RB1 = 40 kΩ and RB2 = 10 kΩ set the base voltage, RE = 1 kΩ is in the emitter lead and RC = 6 kΩ in the collector lead. Three 2N2222s from one lot have current gains β of 100, 125 and 150. How much does the collector current change between them?</p>',
    predict: { q: 'You swap a transistor with β = 100 for one with β = 150. The collector current rises by…', options: ['50%', 'about 15%', 'about 3%'], answer: 2,
      why: 'It goes from 1.257 mA to 1.292 mA. The emitter resistor sets the current, and the transistor hardly gets a say.' },
    controls: { bf: 'Current gain β', RE: 'Emitter resistor R<sub>E</sub>', RB1: 'Base resistor R<sub>B1</sub>', RC: 'Collector resistor R<sub>C</sub>' },
    outputs: { IC: 'collector current', IB: 'base current', VBE: 'base-emitter voltage', VCE: 'collector-emitter voltage', region: 'region' },
    regions: { active: 'active', saturation: 'saturated' },
    fig: { base: 'Base', link: 'wire' },
    plot: [{ title: 'Transistor curve at this base current, and the load line', x: 'Collector-emitter voltage, V', y: 'mA', series: ['Transistor', 'Load line'] }],
    theory: `<p>In its active region a bipolar transistor passes a collector current β times its base current. But β varies between parts and with temperature, so a good circuit does not depend on it. With the base resistors reduced to a voltage ${v('V', 'BB')} behind a resistance ${v('R', 'B')}:</p>${eq(`${v('I', 'C')} = ${frac(`${v('V', 'BB')} − ${v('V', 'BE')}`, `${v('R', 'B')}/β + ${v('R', 'E')} (β + 1)/β`)}`)}
      <p>${v('V', 'BE')} is about 0.63 V here. When ${v('R', 'E')} is much larger than ${v('R', 'B')}/β, β nearly drops out. To see β take over, set ${v('R', 'C')} to 500 Ω and ${v('R', 'E')} to 200 Ω, then move β from end to end: the current now changes by more than half.</p>
      <p>Saturation is the other limit. The supply can push at most ${v('V', 'CC')}/(${v('R', 'C')} + ${v('R', 'E')}) through the resistors. Ask for more and ${v('V', 'CE')} collapses to a tenth of a volt or so, and the transistor stops amplifying.</p>`,
    work: (p, r, F) => [`Base divider: 10 V × 10 kΩ ÷ (${F.ohm(p.RB1)} + 10 kΩ) = <b>${F.v(r.VBB)}</b> behind <b>${F.ohm(r.RB)}</b>`, `Compare ${v('R', 'E')} = ${F.ohm(p.RE)} with ${v('R', 'B')}/β = <b>${F.ohm(r.RB / p.bf)}</b>`, r.region === 'active' ? `Collector current, from the equation with ${v('V', 'BE')} = ${F.v(r.VBE)}: <b>${F.a(r.hand)}</b>. The full model gives <b>${F.a(r.IC)}</b>` : `The equation asks for ${F.a(r.hand)}, but the resistors allow at most ${F.a(r.ICmax)}. The transistor is <b>saturated</b> at ${F.a(r.IC)}`, `Collector-emitter voltage: <b>${F.v(r.VCE)}</b>`],
    book: `<p>The book’s answers come from PSPICE runs. This model uses the same transistor (β = 100, saturation current 3.295 × 10<sup>−14</sup> A, Early voltage 200 V) and gives the same 1.257, 1.278 and 1.292 mA for β of 100, 125 and 150. It also matches the book’s sensitivities to RB1, RB2, RE, RC, the supply and β.</p>
      <p>One detail: equation 8.1 corrects the current with the collector-emitter voltage, but the printed table 8.2 fits a correction with the collector-base voltage. This model follows the table. The two differ by about 0.3%.</p>`,
    check: { q: 'Example 8.9 (page 326) biases a 2N2222 from 10 V with two 100 kΩ base resistors, RE = 1.5 kΩ and RC = 8 kΩ. The book’s plot shows a gain of only about 2. Why so low? (The explanation is this lesson’s, not the book’s.)', options: ['The base resistors are too large to pass any signal', 'The transistor is saturated', 'β is too small'], answer: 1,
      whys: ['They load the signal very little. Large base resistors usually help here.', 'The bias asks for about 2.2 mA, but 10 V across 9.5 kΩ allows only 1.05 mA. The collector sits next to the emitter with no room to swing.', 'With the transistor in saturation, a larger β would not help.'] },
    link: 'sending a signal through, and feeding some of it back',
  },
  feedback: {
    nav: 'Feedback amplifier', title: 'A transistor amplifier with feedback', ref: 'Example 8.11, pages 332 to 334, with section 8.7',
    setup: '<p>A common-emitter amplifier with a 2N2222 runs from 15 V. Capacitors pass the signal and block the bias voltages. A resistor RF carries part of the output back to the input. For a 1 mV, 1 kHz source, find the gain and the input resistance as RF goes from 1 to 10 kΩ. The controls start at 5 kΩ, one row of the book’s table.</p>',
    predict: { q: 'With feedback connected, you swap in a transistor with twice the β. Compared with the same swap without feedback, the gain changes…', options: ['much less', 'by the same amount', 'much more'], answer: 0,
      why: 'Going from β = 100 to 200 raises the gain by about 7% without feedback, and by about 2% with it. You give up gain and get predictability.' },
    controls: { RF: 'Feedback resistor R<sub>F</sub>', on: 'Feedback', bf: 'Current gain β', RL: 'Load R<sub>L</sub>', f: 'Signal frequency' },
    outputs: { gain: 'gain', Rin: 'input resistance', Iin: 'current from the 1 mV source', fL: 'lower cutoff', spread: 'gain rise if β doubles from 100' },
    fig: { out: 'Output', none: 'No feedback', rf: 'RF' },
    plot: [{ title: 'Gain against frequency', x: 'Frequency, Hz (log scale)', y: 'Gain', series: ['With feedback', 'Without feedback'] },
      { title: 'Gain against feedback resistor', x: 'Feedback resistor, Ω (log scale)', y: 'Gain', series: ['This circuit'], dots: 'Book, table 8.12 (PSPICE)' }],
    theory: `<p>If an amplifier has gain ${v('A')} and a fraction ${v('B')} of its output is subtracted from its input, the result is</p>${eq(`${v('A', 'f')} = ${frac(v('A'), `1 + ${v('B')}${v('A')}`)}`)}
      <p>(The book writes β for this fraction too. This lesson uses ${v('B')} so you don’t mix it up with the transistor’s current gain.) When ${v('B')}${v('A')} is much larger than 1, the gain is close to 1/${v('B')}: set by resistors, not by the transistor.</p>
      <p>The collector voltage is upside down compared with the base, so the current through ${v('R', 'F')} opposes the input. A smaller ${v('R', 'F')} means more feedback and less gain. It also makes the amplifier’s input draw more current, so the input resistance falls.</p>
      <p>At low frequency the capacitors stop passing the signal and the gain drops. Feedback pushes that lower cutoff down. At high frequency a real transistor’s own capacitances cut the gain. The book’s transistor model leaves them out, so neither its simulation nor this plot shows an upper limit.</p>`,
    work: (p, r, F) => [`Bias: collector current <b>${F.a(r.q.IC)}</b>, so the transconductance is ${F.a(r.q.IC)} ÷ 25.9 mV = <b>${F.sie(r.gm)}</b>`, `Collector load: 5 kΩ in parallel with ${F.ohm(p.RL)} = <b>${F.ohm(5e3 * p.RL / (5e3 + p.RL))}</b>`, `Without feedback, at this frequency: gain <b>${F.num(r.open.gain)}</b>`, p.on ? `With ${F.ohm(p.RF)} of feedback: gain <b>${F.num(r.gain)}</b>. The most it could be, R<sub>F</sub> ÷ 150 Ω, is ${F.num(p.RF / 150)}` : 'Feedback is disconnected, so that is the gain', `Input resistance, including the 150 Ω source resistor: 1 mV ÷ ${F.a(r.Iin)} = <b>${F.ohm(r.Rin)}</b>`],
    book: `<p>The book’s answers come from a PSPICE run. This model solves the same circuit with the same transistor (β = 100, saturation current 3.295 × 10<sup>−14</sup> A, Early voltage 200 V) and matches all ten rows of table 8.12 within 0.05%: a gain of 22.28 and an input current of 4.644 µA at 5 kΩ.</p>
      <p>The book measures input resistance at the signal source, so its values (184 to 253 Ω) include the 150 Ω source resistor. Beyond it, the amplifier itself presents only 35 to 104 Ω.</p>`,
    check: { q: 'Feedback cuts this amplifier’s gain from about 114 to 22. What does the designer get in return?', options: ['A larger output swing', 'A gain that depends mainly on resistors', 'A higher input resistance'], answer: 1,
      whys: ['The swing is limited by the supply and the bias point, as before.', 'Resistors are cheap, accurate and steady. β is none of these.', 'With this connection the input resistance falls. Other ways of connecting feedback raise it.'] },
    link: '',
  },
};
export const ORDER = ['thermistor', 'diode', 'charger', 'rectifier', 'zener', 'inverting', 'noninverting', 'mosfet', 'bjt', 'feedback'];
