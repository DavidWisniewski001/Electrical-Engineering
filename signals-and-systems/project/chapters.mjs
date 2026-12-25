// The steps that complete the two books: transforms, circuits, Bode plots, state space, digital filters, correlation, images, wavelets.
export function chapters({ station, calc, plot, range, seg, tries, job, book, book2, eqs, v }) {
  const say = (id, h) => `<p class="say wide" id="${id}"${h ? ` style="min-height:${h}em"` : ""}></p>`, under = (a, b) => `<div class="calc"><h3>${a[0]}</h3><div class="under" style="margin-top:18px"><div>${a[1]}</div><div>${b}</div></div></div>`, table = (rows) => `<table style="margin:10px 0 14px">${rows.map((r, i) => `<tr>${r.map((c) => i ? `<td class="m">${c}</td>` : `<th>${c}</th>`).join("")}</tr>`).join("")}</table>`, btn = (id, t) => `<button type="button" class="btn" id="${id}">${t}</button>`;
  const rules = under(["Causal and stable", `<p>A <b>causal</b> system never answers before the input arrives. Its impulse response is zero before ${v("t = 0")}. Anything that works live has to be causal. Software that already has the whole recording doesn't.</p><p>A system is <b>stable</b> if every bounded input gives a bounded output. You can check that from the impulse response alone: the total area of its size must be finite.</p>${eqs("\\int_{−\\inf}^{\\inf} |h(t)| dt < \\inf")}`], `<p>Why the size and not the plain area? The input can be chosen to work against you. If it is +1 wherever ${v("h")} is positive and −1 wherever it is negative, nothing cancels.</p><p>Fading to zero isn't always enough. ${v("1/t")} fades, but its area keeps growing for ever. ${v("1/t²")} fades fast enough. The live problem below lets you try the powers in between.</p>${book2("section 2-6.")}`);

  const laplace = station("laplace", "Laplace: solve the equation with fractions", `
<p>The Laplace transform turns an equation full of derivatives into a fraction in ${v("s")}. To get back to time, split that fraction into simple pieces. Each piece is one fading exponential.</p>
${eqs("H(s) = \\frac{s + z}{(s + p)(s + q)} ¶ = \\frac{A}{s + p} + \\frac{B}{s + q}")}
<p>This is a <b>partial fraction expansion</b>. The bottom of the fraction decides which exponentials you get. The top only decides how much of each.</p>
<p>To find ${v("A")}, cover up ${v("(s + p)")} and put ${v("s = −p")} into what is left:</p>
${eqs("A = \\frac{z − p}{q − p} ~ ¶ B = \\frac{z − q}{p − q}")}
<p>${v("−z")} is a <b>zero</b>, a value of ${v("s")} that makes the top vanish. Put it on top of a pole and that pole's exponential disappears.</p>
${tries([["la-p=1,la-q=4,la-z=2", "Two parts", "Both positive, one slow and one fast."], ["la-p=1,la-q=8,la-z=0", "Zero at the origin", "The two parts have opposite signs."], ["la-p=2,la-q=2,la-z=3", "Same pole twice", "The parts merge into an exponential multiplied by a straight line."]])}
${job("The slowest pole is the one you wait for. When a motor or a heater takes a long time to settle, look for the exponential with the smallest number in front of t.")}
${book2("sections 3-1 to 3-6.")}`,
`<div class="pl">${plot("p-parts", 320, "The two exponentials and their sum in blue")}</div><div class="panel">${range("la-p", "First pole at −p", .5, 8, .5, 1)}${range("la-q", "Second pole at −q", .5, 8, .5, 4)}${range("la-z", "Zero at −z", 0, 8, .5, 2)}${say("la-say", 4.6)}</div>`, "",
calc("Five rules that save the integral", `<p>You almost never work the Laplace integral out. A short table and a few rules cover nearly everything.</p>
${table([["Signal, from t = 0", "Transform"], ["1", "1 / s"], ["t", "1 / s²"], ["e<sup>−at</sup>", "1 / (s + a)"], ["cos(ωt)", "s / (s² + ω²)"], ["sin(ωt)", "ω / (s² + ω²)"]])}
<p>The red curve is ${v("x(t) = t e<sup>−t</sup>")}, whose transform is ${v("1/(s + 1)²")}. Pick what to do to it and read what happens to the transform.</p>
<p>The slope rule is the one that solves equations. It also brings the starting value in without extra work: ${v("dx/dt")} becomes ${v("s X(s) − x(0)")}.</p>
<p>If the signal has a past as well as a future, the integral runs over all time. You then have to say for which values of ${v("s")} it converges. That is the <b>bilateral</b> transform.</p>
${book2("sections 3-3 and 3-9.")}`,
`<div class="pl">${plot("p-lrule", 270, "The original signal in red and the changed one in blue")}</div><div class="panel"><div class="wide">${seg("lr-r", "Rule", [["delay", "Delay it"], ["fade", "Fade it"], ["slope", "Take the slope"], ["area", "Take the area"], ["fast", "Speed it up"]])}</div>${range("lr-a", "Amount a", .5, 3, .25, 1)}${say("lr-say", 4.6)}</div>`));

  const circuits = station("circuits", "Feedback trades gain for speed and accuracy", `
<p>Draw each system as a box and write its transform inside. Boxes in a row multiply. Boxes side by side add. A box whose output comes back to its own input is a <b>feedback loop</b>.</p>
<p>Follow the loop once around. The box sees the input minus ${v("β")} times the output:</p>
${eqs("Y = G (X − βY) ~ ¶ \\then ~ \\frac{Y}{X} = \\frac{G}{1 + Gβ}")}
<p>Here ${v("G")} is an amplifier with gain ${v("K")} and one slow pole. Closing the loop divides both its gain and its time constant by the same number, ${v("1 + Kβ")}.</p>
<p>When ${v("Kβ")} is large, the answer is close to ${v("1/β")}, whatever ${v("K")} happens to be. You can build an accurate system from an amplifier that isn't.</p>
${tries([["fb-k=1,fb-b=1", "Weak loop", "It only gets halfway to the target."], ["fb-k=30,fb-b=1", "Strong loop", "Close to the target and quick."], ["fb-k=30,fb-b=0", "No feedback", "Thirty times too much, and slow."]])}
${job("A drive's current loop, a tank's level loop and an oven's thermostat all have this shape. The gain you set is K.")}
${book2("sections 4-6 to 4-11.")}`,
`<div class="pl"><svg id="fb-dia" viewBox="0 0 520 150" role="img" aria-label="Block diagram: the input meets a subtraction, passes through G to the output, and returns through β" style="width:100%;font:600 17px Archivo,sans-serif"><g fill="none" stroke="var(--ink)" stroke-width="1.8"><path d="M50 50H112M138 50H200M330 50H470M464 45L470 50L464 55M400 50V118H320M230 118H125V63M120 69L125 63L130 69"/><circle cx="125" cy="50" r="13"/><rect x="200" y="22" width="130" height="56" rx="5"/><rect x="230" y="98" width="90" height="40" rx="5"/></g><g fill="var(--ink)" text-anchor="middle"><text x="36" y="56" style="fill:var(--in)">X</text><text x="490" y="56" style="fill:var(--out)">Y</text><text x="104" y="40">+</text><text x="142" y="80">−</text><text x="265" y="44" id="fb-n1"></text><path d="M218 50H312" stroke="var(--ink)" stroke-width="1.6"/><text x="265" y="70" id="fb-n2"></text><text x="275" y="124" id="fb-n3"></text></g></svg>${plot("p-loop", 230, "Target in red, output of the loop in blue")}</div><div class="panel">${range("fb-k", "Amplifier gain K", 0, 50, .5, 4)}${range("fb-b", "Feedback β", 0, 1, .05, 1)}${range("fb-t", "Amplifier time constant", .5, 3, .25, 1)}${say("fb-say", 4.6)}</div>`, "",
calc("Circuits without differential equations", `<p>Transform the parts of a circuit instead of its equation. Each one then acts like a resistor whose value depends on ${v("s")}. That value is its <b>impedance</b>:</p>
${table([["Part", "Impedance"], ["R", "R"], ["L", "sL"], ["C", "1 / (sC)"]])}
<p>After that, only Ohm's law and voltage dividers are left. A charged capacitor or a coil that already carries current adds a small source for its starting value.</p>
<p>An <b>op amp</b> with feedback holds its input pin at zero volts. The current through ${v("Z<sub>i</sub>")} has nowhere to go except through ${v("Z<sub>f</sub>")}, so</p>
${eqs("H(s) = −\\frac{Z_f}{Z_i}")}
<p>A resistor in the feedback path makes an amplifier. A capacitor makes an integrator, which is the ${v("1/s")} box. With integrators, amplifiers and adders you can build any fraction in ${v("s")}.</p>
<p>The same table works for machines. A mass behaves like a capacitor, a spring like a coil and a damper like a resistor.</p>
${book2("sections 4-1 to 4-5 and 4-7.")}`,
`<div class="pl">${plot("p-opamp", 280, "Input square wave in red and the op amp's output in blue")}</div><div class="panel"><div class="wide">${seg("oa-f", "Feedback part", [["r", "Resistor"], ["c", "Capacitor"], ["rc", "Both"]])}</div>${range("oa-g", "Size of the feedback part", .5, 3, .25, 1)}${say("oa-say")}</div>`));

  const bode = station("bode", "Bode plots: draw a frequency response with a ruler", `
<p>Put frequency on a scale where each step is ten times the last, and gain in <b>decibels</b>, ${v("20 log₁₀|H|")}. The curves almost turn into straight lines.</p>
<p>Decibels turn multiplying into adding. So you can draw each pole and zero alone and add the drawings up.</p>
<p>Each <b>pole</b> bends the line down by 20 dB for every factor of ten in frequency, starting at its corner. Each <b>zero</b> bends it up by the same amount. At a single corner the true curve is 3 dB away from the lines, and that is as far as it gets.</p>
<p>The angle changes too. A pole takes it down by 90° in total and has done half of that at its corner.</p>
${tries([["bd-k=40,bd-p=1,bd-q=5,bd-z=5", "One pole", "Flat, then down 20 dB every factor of ten. The zero and the second pole cancel."], ["bd-k=40,bd-p=1,bd-q=2,bd-z=5", "Two poles", "The second bend doubles the slope."], ["bd-k=0,bd-p=4,bd-q=5,bd-z=1", "Zero first", "The gain climbs, then levels off."]])}
${job("Drive and power supply manuals give loop responses as Bode plots. When the gain crosses 0 dB, the angle should still be well above −180°. The gap is called the phase margin, and a small one means ringing.")}
${book2("sections 6-2 to 6-4.")}`,
`<div class="pl">${plot("p-bmag", 260, "Gain in decibels: straight lines in red, exact curve in blue")}${plot("p-bph", 190, "Angle in degrees")}</div><div class="panel">${range("bd-k", "Low-frequency gain", -20, 60, 5, 40)}${range("bd-p", "First pole", 0, 5, .1, 1)}${range("bd-q", "Second pole", 0, 5, .1, 2)}${range("bd-z", "Zero", 0, 5, .1, 5)}${say("bd-say", 4.6)}</div>`);

  const spectra = station("spectra", "The spectrum of something that happens once", `
<p>A repeating signal has separate bars in its spectrum. Make the period longer and the bars crowd together. A signal that happens only once is the limit of that, and its spectrum is a smooth curve.</p>
${eqs("X(ω) = \\int_{−\\inf}^{\\inf} x(t) e^{−jωt} dt")}
<p>Three things to find with the sliders:</p>
<p><b>Shorter means wider.</b> Squeeze a pulse in time and its spectrum stretches by the same factor. You can't have both narrow.</p>
<p><b>Delay is invisible here.</b> Moving a signal in time leaves the size of its spectrum alone. Only the angles change.</p>
<p><b>Multiplying by a cosine moves the spectrum.</b> Half goes up to the cosine's frequency and half goes down to minus that frequency. Radio depends on this.</p>
${tries([["sx-w=0.5,sx-d=0,sx-f=0", "Short pulse", "Twice as wide in frequency."], ["sx-w=3,sx-d=0,sx-f=0", "Long pulse", "Narrow and tall."], ["sx-w=3,sx-d=0,sx-f=12", "Tone burst", "The spectrum now sits at ±12 rad/s."]])}
${job("Fast switching edges in a drive spread energy up to high radio frequencies. Slowing the edges down narrows the spectrum, and that cuts interference.")}
${book2("sections 5-7 to 5-13.")}`,
`<div class="pl">${plot("p-xt", 200, "The signal over time")}${plot("p-xw", 250, "The size of its spectrum")}</div><div class="panel"><div class="wide">${seg("sx-s", "Shape", [["box", "Block"], ["tri", "Triangle"], ["exp", "Fading"], ["bell", "Bell"]])}</div>${range("sx-w", "Width", .5, 3, .25, 1)}${range("sx-d", "Delay", 0, 2, .25, 0)}${range("sx-f", "Multiply by a cosine at", 0, 20, 1, 0)}${say("sx-say", 4.6)}</div>`, "",
under(["Energy, and the four relatives", `<p>The energy of a signal is the area under its square. You can add it up in time or in frequency and get the same number. That is <b>Parseval's theorem</b>:</p>${eqs("\\int |x(t)|^2 dt ¶ = \\frac{1}{2π} \\int |X(ω)|^2 dω")}<p>So a spectrum tells you how much energy sits in each band. That is how you decide how much bandwidth a channel or an amplifier needs.</p>`], `<p>The Fourier transform is the Laplace transform read along one line, ${v("s = jω")}, as long as that line is safely to the right of every pole.</p><p>A repeating signal can use it as well. Its transform is a row of spikes, one at each harmonic, and the Fourier series amounts set their sizes.</p><p>Sampling in time repeats the spectrum over and over in frequency. When the copies overlap you get the aliasing from the sampling step.</p>${book("sections 9.1 to 9.3.")}`));

  const ztrans = station("ztrans", "The z-transform: Laplace for lists", `
<p>For a list of samples the integral becomes a sum. Each step back in time is one more power of ${v("1/z")}:</p>
${eqs("X(z) = x[0] + x[1] z^{−1} ¶ + x[2] z^{−2} + …")}
<p>Take the list 1, ${v("a")}, ${v("a²")}, … and pick a value of ${v("z")}. If ${v("|z| > |a|")} the terms shrink, and they add up to something simple:</p>
${eqs("\\sum_{n=0}^{\\inf} a^n z^{−n} = \\frac{z}{z − a}")}
<p>If ${v("z")} is too small, the terms grow and the sum has no value. The set of ${v("z")} that works is the <b>region of convergence</b>.</p>
<p>The useful part is what a delay does. One step later is one multiplication by ${v("z<sup>−1</sup>")}. So a difference equation turns into a fraction, and its poles are the ones you dragged around the circle.</p>
${tries([["zt-a=0.8,zt-z=1", "At z = 1", "Here the transform is just the sum of the list."], ["zt-a=0.8,zt-z=0.6", "Too small", "The terms grow. There is no answer."], ["zt-a=1.1,zt-z=1.5", "A growing list", "Even this has a transform, if z is big enough."]])}
${job("The filter blocks inside a PLC or a drive are often written with z⁻¹. Read it as: the value from the previous scan.")}
${book2("sections 7-6 to 7-11.")}`,
`<div class="pl">${plot("p-zsum", 320, "The terms in red and their running total in blue")}</div><div class="panel">${range("zt-a", "List ratio a", -1.2, 1.2, .1, .8)}${range("zt-z", "Chosen z", -2, 2, .1, 1)}${say("zt-say", 4.6)}</div>`, "",
calc("Back to a list", `<p>To undo a z-transform, split it into pieces as before. There is one twist: divide by ${v("z")} first, so that every piece comes out in the shape ${v("z/(z − p)")}. Each piece is then a list ${v("p<sup>n</sup>")}.</p>
${eqs("\\frac{z^2}{(z − p)(z − q)} ¶ = \\frac{p}{p − q} · \\frac{z}{z − p} ¶ − \\frac{q}{p − q} · \\frac{z}{z − q}")}
<p>Long division works too. It gives the samples one at a time without telling you the pattern.</p>
<p>Starting values go in as they did with Laplace. A delayed output ${v("y[n − 1]")} becomes ${v("z<sup>−1</sup> Y(z) + y[−1]")}, so the past arrives as an extra term.</p>
<p>When a list also has values before ${v("n = 0")}, the same fraction can stand for two different lists. The region of convergence says which one is meant.</p>
${book2("sections 7-8, 7-9 and 8-5 to 8-7.")}`,
`<div class="pl">${plot("p-zinv", 290, "The list in blue, with its two parts drawn thin")}</div><div class="panel">${range("zi-p", "Pole p", -1.1, 1.1, .1, .9)}${range("zi-q", "Pole q", -1.1, 1.1, .1, .4)}${say("zi-say", 4.6)}</div>`));

  const state = (fig) => `<section id="state" class="st sys"><div class="wrap"><h2>State space: write down what the system remembers</h2><div class="cols"><div class="text">
<p>Two tanks share a pipe. If you know both water levels now and how the tap is set, you can work out everything that happens next. You don't need to know how they got there.</p>
<p>Those two levels are the <b>state</b>. A system needs one state number for each thing that stores something, such as a tank, a capacitor, a coil or a moving mass.</p>
<p>Write one first-order equation for each level, then stack them into a matrix:</p>
${eqs("q_1′ = −k q_1 + k q_2 + u", "q_2′ = k q_1 − (k + d) q_2", "q′ = A q + B u ~ ¶ y = C q + D u")}
<p>${v("A")} holds the pipes, ${v("B")} says where the input goes in, and ${v("C")} says what you measure. Every linear system fits this one form, with as many inputs and outputs as you like.</p>
<p>The lower picture plots one level against the other. Drag the dot to start from any pair of levels.</p>
${job("Controllers for robots, aircraft and multi-tank plants use this form. When a level can't be measured, software runs the same equations beside the real plant to estimate it.")}
${book("chapters 12 and 13.")}</div><div class="lab"><div class="card iso" data-theme="light" id="figE">${fig}</div>${plot("p-state", 300, "Level of tank 2 against level of tank 1. Drag to choose the starting levels")}<div class="panel">${range("st-u", "Water tap", 0, 10, 1, 4)}${range("st-k", "Pipe between the tanks", .2, 2, .1, .5)}${range("st-d", "Drain", .2, 2, .1, .3)}${range("st-1", "Starting level, tank 1", 0, 100, 1, 80)}${range("st-2", "Starting level, tank 2", 0, 100, 1, 10)}<div class="seg"><button type="button" class="btn" id="st-go">Start again from these levels</button></div>${say("st-say", 6)}</div></div></div>
${under(["The matrix has the poles inside it", `<p>With the tap shut, some starting points behave simply. Both levels then fall by the same share every second, and the path is a straight line to the corner. Each such direction is an <b>eigenvector</b> of ${v("A")}. Its rate is an <b>eigenvalue</b>, and the eigenvalues are the poles:</p>${eqs("\\det(sI − A) = 0")}<p>Any other start is a mixture of these directions.</p>${eqs("H(s) = C (sI − A)^{−1} B + D")}`], `<p>With samples, the same idea is easier still. The next state is one matrix multiplication away:</p>${eqs("q(n + 1) = A q(n) + B x(n)", "y(n) = C q(n) + D x(n)")}<p>Here the state is usually whatever sits in the delay boxes. The first live problem below steps one of these systems by hand.</p><p>The choice of state isn't unique. Mix the state numbers together with any invertible matrix and ${v("A")} changes, but the poles and the output stay the same. Choosing the eigenvectors as the new axes separates the system into independent first-order parts.</p>${book("sections 12.1 to 12.4 and 13.1 to 13.4.")}`)}
`;

  const dtft = station("dtft", "Why a list of numbers filters: add up arrows", `
<p>Send a wave through a list of numbers ${v("h[0], h[1], …")} and each number multiplies a slightly older copy of the wave. Older means turned. So each number is an <b>arrow</b>, turned by ${v("Ω")} more than the last.</p>
<p>Lay the arrows end to end. The distance from start to finish is how much of the wave gets through:</p>
${eqs("H(Ω) = \\sum_n h[n] e^{−jΩn}")}
<p>This is the <b>discrete-time Fourier transform</b> (DTFT). At low frequency the arrows line up and the total is long. At some frequencies they curl into a closed loop and nothing gets through.</p>
<p>Past ${v("Ω = π")} the picture repeats, because a turn of ${v("2π")} is no turn at all. The DTFT is a smooth curve. The DFT is that same curve read at ${v("N")} evenly spaced points.</p>
${tries([["ar-h=a5,ar-w=0", "Steady input", "Five arrows in a straight line."], ["ar-h=a5,ar-w=0.4", "Closed loop", "The arrows return to where they began."], ["ar-h=df,ar-w=0", "Difference", "Two arrows that cancel."]])}
${job("Averaging over exactly one mains cycle removes hum for this reason. The arrows for 50 or 60 Hz make a full circle.")}
${book("sections 8.1 to 8.4.")}`,
`<div class="pz"><div><h4>Arrows, end to end</h4>${plot("p-arrow", 270, "Arrows laid end to end, with the total in blue")}</div><div><h4>Length of the total</h4>${plot("p-dmag", 270, "Response against frequency with the current point marked")}</div></div><div class="panel"><div class="wide">${seg("ar-h", "List", [["a3", "Average of 3"], ["a5", "Average of 5"], ["df", "Difference"], ["sm", "1, 2, 1"]])}</div>${range("ar-w", "Frequency Ω", 0, 1, .01, .2)}${say("ar-say")}</div>`, "",
calc("Fast convolution, and the wrap-around trap", `<p>Computing a DFT directly takes about ${v("N²")} multiplications. The <b>fast Fourier transform</b> splits the list into even and odd samples, transforms each half, and does the same to the halves. That brings it down to about ${v("(N/2) log₂ N")}. For 1024 samples, 1048576 becomes 5120.</p>
<p>So long convolutions are done sideways: transform both lists, multiply, transform back.</p>
<p>There is a trap. The DFT treats every list as a repeating one. If the answer is longer than ${v("N")}, its tail wraps round and lands on the beginning. That is <b>circular convolution</b>. Add zeros to both lists until the whole answer fits.</p>
<p>These are the lists 4, 1, 3, 2 and 5, 0, 3, 2 from the convolution step. The red pieces are wrapped tail.</p>
${book("sections 6.4.6 and 6.5.1.")} ${book2("section 7-16.")}`,
`<div class="pl">${plot("p-circ", 280, "Circular convolution, with wrapped values in red")}</div><div class="panel">${range("cc-n", "DFT length N", 4, 10, 1, 4)}${say("cc-say")}</div>`));

  const clean = station("clean", "Take an echo out of a recording", `
<p>An echo adds a weaker copy of the sound ${v("D")} samples later. As a system, with ${v("g")} for the size of the copy:</p>
${eqs("y[n] = x[n] + g x[n − D]")}
<p>To undo it, turn the equation around. Subtract the echo of what you have already recovered:</p>
${eqs("x[n] = y[n] − g x[n − D]")}
<p>This is <b>deconvolution</b>. The inverse of ${v("H(z)")} is ${v("1/H(z)")}, so zeros become poles. It is stable only if every zero of ${v("H")} is inside the unit circle. Here that means ${v("g < 1")}: the echo must be weaker than the sound.</p>
<p>You don't know ${v("D")} or ${v("g")}. Find them. Get ${v("D")} wrong and you add new echoes instead of removing one.</p>
${tries([["ec-d=9,ec-g=0.3", "Right time, wrong size", "Part of the echo survives."], ["ec-d=8,ec-g=0.6", "One sample off", "Now there is more mess than before."]])}
${job("A phone call through a speaker, a seismic record and a radar in a narrow street all need this. The software finds D by comparing the signal with itself.")}
${book2("sections 8-4 and 8-8.")}`,
`<div class="pl">${plot("p-echo", 190, "The recording with its echo")}${plot("p-dry", 210, "What you recovered, with the original dashed")}</div><div class="panel">${range("ec-d", "Your guess for the delay D", 1, 20, 1, 5)}${range("ec-g", "Your guess for the size g", 0, .95, .05, .3)}${say("ec-say")}</div>`, "",
calc("Lift a signal out of noise", `<p>Random noise spreads itself thinly over every frequency. A repeating signal puts everything it has into a few bars. So take the DFT, delete every bar below a <b>threshold</b>, and transform back.</p>
<p>The signal here is ${v("1 + 4 sin(10πt) + 10 cos(20πt + 0.6435)")}, buried in noise with more power than the signal itself.</p>
<p>Set the threshold too low and noise gets back in. Set it too high and you lose the smaller wave.</p>
<p>If you already know which frequency is unwanted, filter it instead. A zero on the unit circle at that frequency removes it. One such pair for each harmonic makes a <b>comb filter</b>, which takes out a buzz and all of its overtones.</p>
${book2("sections 8-1 to 8-3 and 8-9. The signal is from example 8-18.")}`,
`<div class="pl">${plot("p-nspec", 210, "Spectrum bars with the threshold line")}${plot("p-ntime", 210, "Noisy signal in grey, cleaned signal in blue, true signal in red")}</div><div class="panel">${range("nt-t", "Threshold", 0, 11, .25, 1)}${say("nt-say")}</div>`));

  const digital = station("digital", "Design a digital filter to order", `
<p>The ideal lowpass passes everything up to the cutoff and nothing after it. Its impulse response is ${v("sin(Ω<sub>0</sub>n)/(πn)")}, and it goes on for ever in both directions. No real filter can do that.</p>
<p>So cut out a piece ${v("L")} samples long and delay it until it is causal. That gives an <b>FIR</b> filter: a finite list, no feedback, always stable. It delays every frequency by the same ${v("(L − 1)/2")} samples, so it doesn't change the shape of what it passes.</p>
<p>Cutting abruptly leaves ripple, the same Gibbs horns as before. More length makes the ripple narrower, not lower. Fading the ends with a <b>window</b> lowers it, and the price is a slower drop from passing to blocking.</p>
${tries([["fr-l=21,fr-w=rect", "Cut off sharply", "Steep, but it leaks at about −21 dB."], ["fr-l=21,fr-w=ham", "Faded ends", "Leaks far less and drops more slowly."], ["fr-l=81,fr-w=ham", "Faded and longer", "Steep again. You pay in delay and work."]])}
${job("Audio equipment, power meters and vibration analyzers use FIR filters where the shape of the wave matters. The delay is the cost, so fast control loops usually avoid them.")}
${book2("sections 9-1 and 9-3.")}`,
`<div class="pl">${plot("p-firh", 170, "The list of filter numbers")}${plot("p-firw", 260, "Response in decibels")}</div><div class="panel">${range("fr-l", "Length L", 11, 101, 2, 21)}${range("fr-c", "Cutoff ÷ π", .1, .8, .05, .4)}<div class="wide">${seg("fr-w", "Window", [["rect", "Cut off sharply"], ["ham", "Hamming window"]])}</div>${say("fr-say", 4.6)}</div>`, "",
calc("Or borrow a filter from the smooth world", `<p>A filter with feedback is called <b>IIR</b>, because its response to a tap never quite ends. It needs far fewer numbers than an FIR filter for the same steepness, but the timing of the wave gets bent.</p>
<p>The usual way is to start from a good smooth-time filter, such as a Butterworth, and convert it.</p>
<p><b>Sample its impulse response.</b> The shape in time is kept. The frequency response overlaps itself, as always when you sample, so too much gets through at the top end.</p>
<p><b>Bilinear transform.</b> Replace ${v("s")} using</p>
${eqs("s = \\frac{2}{T} · \\frac{z − 1}{z + 1}")}
<p>Nothing overlaps, and a stable filter stays stable. But the whole frequency axis is squeezed into 0 to ${v("π")}, so the cutoff lands a little low. Designers move it up beforehand, which is called <b>prewarping</b>.</p>
${book2("section 9-4.")}`,
`<div class="pl">${plot("p-iir", 290, "The smooth filter in red and the digital one in blue")}</div><div class="panel"><div class="wide">${seg("ii-m", "Method", [["inv", "Sample the response"], ["bil", "Bilinear"], ["pre", "Bilinear, prewarped"]])}</div>${range("ii-c", "Cutoff × step", .2, 2.4, .1, 1.2)}${say("ii-say")}</div>`));

  const corr = station("corr", "Correlation: find a known shape in noise", `
<p>Radar sends a pulse and listens for its echo. The echo comes back weak and buried in noise. You know exactly what shape to look for, but not when it arrives.</p>
<p>So slide a copy of the pulse along the recording. At each position, multiply what lines up and add:</p>
${eqs("r[n] = \\sum_i y[i + n] x[i]")}
<p>This is <b>correlation</b>. It is convolution without the flip. Where the shapes match, every product is positive and they pile up. Everywhere else they mostly cancel.</p>
<p>A longer pulse piles up more, so it can be found in stronger noise. The same sum, with a signal compared with itself, finds the beat hidden in a heartbeat or the delay of an echo.</p>
${tries([["co-n=0", "No noise", "You can see the echo by eye."], ["co-n=1", "Noise as strong as the echo", "Hard to see above, clear below."], ["co-n=2.5", "Too much", "Now even correlation is often fooled."]])}
${job("Ultrasonic level sensors, cable fault locators and GPS receivers measure distance this way.")}
${book2("sections 9-12 and 9-13.")}`,
`<div class="pl">${plot("p-rx", 200, "The recording")}${plot("p-cor", 210, "Correlation at every shift")}</div><div class="panel">${range("co-n", "Noise", 0, 4, .25, .5)}${range("co-d", "Your guess for the arrival", 0, 104, 1, 20)}<div class="seg"><button type="button" class="btn" id="co-new">New echo</button></div>${say("co-say")}</div>`, "",
calc("Pictures of changing sound", `<p>A single spectrum says which notes were played, but not when. Cut the recording into short overlapping pieces, take a spectrum of each, and stand them side by side. That is a <b>spectrogram</b>.</p>
<p>There is no perfect piece length. Short pieces show when things happen. Long pieces show exactly which frequency it was. You can't have both, for the same reason that short pulses have wide spectra.</p>
<p>Often you don't need every sample. <b>Downsampling</b> keeps one in ${v("D")}, after a lowpass so that nothing folds over. <b>Upsampling</b> puts zeros between samples, and a lowpass then fills them in. Audio converters do both: they raise the rate first so that a simple smooth filter is enough.</p>
${book2("sections 9-2 and 9-5 to 9-10.")}`,
`<div class="pl"><canvas id="p-sgram" class="pix" height="260" role="img" aria-label="Spectrogram: time runs to the right and frequency runs up"></canvas></div><div class="panel"><div class="wide">${seg("sg-x", "Sound", [["sweep", "Rising sweep"], ["notes", "Two close notes, then one"]])}</div>${range("sg-n", "Piece length N", 8, 128, 8, 32)}${say("sg-say", 4.6)}</div>`));

  const image = station("image", "A picture is a signal with two directions", `
<p>Replace “how loud at each moment” with “how bright at each point” and everything still works. The impulse response is now a small square of numbers, a <b>kernel</b>. Convolution slides it over the picture in both directions:</p>
${eqs("y[m, n] = \\sum_i \\sum_j x[i, j] ¶ h[m − i, n − j]")}
<p>Draw on the left picture and watch the right one.</p>
<p><b>Blur</b> averages each point with its neighbours. It is a lowpass filter. <b>Edges</b> subtracts the neighbours, so flat areas give zero and only changes remain. It is a highpass filter. <b>Sharpen</b> adds some of those edges back on.</p>
<p>Pictures have frequencies too. Broad areas are low frequencies. Fine detail and sharp borders are high ones.</p>
${job("A camera that checks parts on a line usually blurs first to calm the noise, then finds edges, then measures between them.")}
${book2("sections 6-1, 10-1, 10-2 and 10-6.")}`,
`<div class="two"><div><h4>Draw here</h4><canvas id="im-in" class="pix pad" width="320" height="320" tabindex="0" role="application" aria-label="Drawing grid, 16 by 16. Drag to draw. With a keyboard, move with the arrows and press Space."></canvas></div><div><h4>What comes out</h4><canvas id="im-out" class="pix" width="320" height="320" role="img" aria-label="The filtered picture"></canvas></div></div><div class="panel"><div class="wide">${seg("im-k", "Kernel", [["blur", "Blur"], ["edge", "Edges"], ["sharp", "Sharpen"], ["one", "Leave alone"]])}</div><div class="wide seg">${btn("im-sq", "Solid square")}${btn("im-fill", "Fill it all")}${btn("im-clr", "Clear it")}</div><table class="kern" id="im-t"></table>${say("im-say")}</div>`, "",
calc("Undo a blur without drowning in noise", `<p>A blurred picture can be sharpened by dividing its spectrum by the blur's spectrum. But a blur almost removes the fine detail, so you divide by numbers close to zero. Any noise up there gets hugely amplified.</p>
<p>The cure is to hold back where the blur left nothing useful. Add a small number ${v("λ²")} to the bottom:</p>
${eqs("X = \\frac{H^{*}}{|H|^2 + λ^2} Y")}
<p>With ${v("λ")} near zero you get noise. With ${v("λ")} too large you get the blur back. Somewhere between is the best you can do. Choosing it well is the idea behind the <b>Wiener filter</b>.</p>
${book2("sections 10-5 and 10-7.")}`,
`<div class="three"><div><h4>Original</h4><canvas id="rs-a" class="pix" width="192" height="192" role="img" aria-label="The original picture"></canvas></div><div><h4>Blurred, with noise</h4><canvas id="rs-b" class="pix" width="192" height="192" role="img" aria-label="The blurred and noisy picture"></canvas></div><div><h4>Restored</h4><canvas id="rs-c" class="pix" width="192" height="192" role="img" aria-label="The restored picture"></canvas></div></div><div class="panel">${range("rs-l", "Caution λ", -4, 0, .1, -3.5)}${say("rs-say", 4.6)}</div>`));

  const wavelet = station("wavelet", "Wavelets: keep the few numbers that matter", `
<p>A Fourier wave goes on for ever, so it is a clumsy way to describe a sudden jump. A <b>wavelet</b> is short. It says both what kind of change there was and where.</p>
<p>The simplest is the <b>Haar</b> wavelet. Take the samples in pairs. Replace each pair with its sum and its difference. Then do the same to the sums, again and again.</p>
<p>Where the signal is flat, the differences are zero. So most of the numbers are zero and you can throw them away. Run the steps backward and you have the signal again.</p>
<p>Choose how many of the 16 numbers to keep. The rest are set to zero before rebuilding.</p>
${tries([["wv-s=steps,wv-k=4", "Steps, 4 kept", "Already close."], ["wv-s=wave,wv-k=2", "Wave, 2 kept", "Haar struggles with smooth shapes."]])}
${job("JPEG 2000 pictures and fingerprint archives are stored this way, with smoother wavelets than Haar. The same trick cleans up noise: small numbers are mostly noise, so drop them.")}
${book2("sections 10-8 to 10-14. The stepped signal is from section 10-9.")}`,
`<div class="pl">${plot("p-wsig", 230, "The signal in red rings and the rebuilt one in blue")}<h4 style="margin-top:8px">The 16 Haar numbers</h4>${plot("p-wcoef", 190, "Haar numbers, with the ones kept in blue")}</div><div class="panel"><div class="wide">${seg("wv-s", "Signal", [["steps", "Steps"], ["ramp", "Ramp"], ["wave", "Wave"]])}</div>${range("wv-k", "Numbers kept", 1, 16, 1, 2)}${say("wv-say", 4.6)}</div>`, "",
calc("Measure less than you think you need", `<p>If only a few numbers matter, why measure all of them? <b>Compressed sensing</b> doesn't. It takes a small number of mixed measurements, each a random sum of everything, and looks for the simplest signal that explains them.</p>
<p>Here 64 values are nearly all zero. Each measurement adds them up with random plus and minus signs. The computer isn't told where the spikes are, or how many there are.</p>
<p>With enough measurements it finds every spike exactly, and it still needs far fewer than 64. With too few, it confidently finds the wrong ones.</p>
${job("An MRI scan can be made shorter this way, because it needs fewer measurements for the same picture.")}
${book2("sections 10-15 to 10-18.")}`,
`<div class="pl">${plot("p-cs", 280, "True spikes as rings and recovered spikes in blue")}</div><div class="panel">${range("cs-m", "Measurements", 4, 64, 2, 8)}${range("cs-k", "Spikes", 1, 8, 1, 4)}<div class="seg"><button type="button" class="btn" id="cs-new">New spikes</button></div>${say("cs-say")}</div>`));
  return { rules, laplace, circuits, bode, spectra, ztrans, state, dtft, clean, digital, corr, image, wavelet };
}
export const CHAPTER_CSS = `.glassb{fill:color-mix(in srgb,var(--out) 5%,var(--card));stroke:var(--anatomy-lo);stroke-width:.7}.glassf{fill:color-mix(in srgb,var(--out) 7%,transparent);stroke:var(--anatomy-hi);stroke-width:1}.rim{fill:none;stroke:var(--anatomy-hi);stroke-width:1.2}.fall{stroke:var(--in);stroke-linecap:round;fill:none}.drip{stroke:var(--out);stroke-linecap:round;fill:none}
#p-state{cursor:grab;touch-action:none}.pix{display:block;width:100%;background:#fff;border:1px solid var(--rule);border-radius:4px;image-rendering:pixelated}#p-sgram{background:var(--card);color:var(--out);height:260px}.pad{touch-action:none;cursor:crosshair}.two,.three{display:grid;gap:14px;padding:14px 14px 0;grid-template-columns:repeat(2,minmax(0,1fr))}.three{grid-template-columns:repeat(3,minmax(0,1fr))}
.kern{width:auto!important;border-collapse:collapse;font-variant-numeric:tabular-nums}.kern td{min-width:52px;padding:6px 8px;text-align:center;border:1px solid var(--rule)}
@media(max-width:600px){.three h4,.two h4{font-size:14px}.three{gap:8px;padding-inline:8px}#figE svg{width:100%;margin:0}}`;
