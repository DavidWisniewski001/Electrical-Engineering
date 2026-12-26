// Seven more steps: energy, phase, a motor, the FFT, sampling rates and bits, a heartbeat, and waves in pictures.
export function chapters2({ station, calc, plot, range, seg, tries, job, book2, eqs, v }) {
  const say = (id, h) => `<p class="say wide" id="${id}"${h ? ` style="min-height:${h}em"` : ""}></p>`, under = (a, b) => `<div class="calc"><h3>${a[0]}</h3><div class="under" style="margin-top:18px"><div>${a[1]}</div><div>${b}</div></div></div>`, btn = (id, t) => `<div class="seg"><button type="button" class="btn" id="${id}">${t}</button></div>`, pic = (id, t, n) => `<div><h4>${t}</h4><canvas id="${id}" class="pix" width="192" height="192" role="img" aria-label="${n}"></canvas></div>`;

  const energy = station("energy", "Energy for things that end, power for things that don't", `
<p>Put a voltage across a 1 Ω resistor. The heat it makes each second is the voltage squared. Add that up over all time and you have the signal's <b>energy</b>:</p>
${eqs("E = \\int_{−\\inf}^{\\inf} x(t)^2 dt")}
<p>A pulse ends, so its energy is a finite number. A sine wave never ends, so its energy is infinite. For that you use the <b>average power</b>, the energy of one stretch divided by its length:</p>
${eqs("P = \\frac{1}{T} \\int_0^{T} x(t)^2 dt")}
<p>A signal has one or the other. If the energy is finite, the average power over all time is zero. If the average power isn't zero, the energy is infinite.</p>
<p>The square root of the average power is the <b>RMS</b> value. It is the steady voltage that would make the same heat. For a sine wave of size ${v("A")} it is ${v("A/√2")}.</p>
${tries([["en-s=pulse,en-a=2,en-w=1", "A pulse", "The blue area stops growing. That number is the energy."], ["en-s=sine,en-a=2,en-w=2", "A sine wave", "The area grows for ever, but its average settles."], ["en-s=pulse,en-a=4,en-w=1", "Twice the height", "Four times the energy."]])}
${job("A 480 V supply swings to about 679 V. Heating and wire size go by the RMS value. Insulation and surge ratings go by the peak.")}
${book2("section 1-5.")}`,
`<div class="pl">${plot("p-enx", 190, "The signal")}${plot("p-enp", 210, "Its square, with the area so far and the running average")}</div><div class="panel"><div class="wide">${seg("en-s", "Signal", [["pulse", "Pulse"], ["fade", "Fading"], ["sine", "Sine"], ["sq", "Square wave"]])}</div>${range("en-a", "Size", .5, 5, .1, 2)}${range("en-w", "Length or period", .25, 5, .25, 1)}${range("en-t", "Watch until", 1, 20, 1, 6)}${say("en-say", 4.6)}</div>`);

  const phase = station("phase", "Phase: the half of a spectrum everyone ignores", `
<p>A spectrum has two parts. The <b>size</b> says how much of each wave there is. The <b>phase</b> says where each wave starts. Most plots show only the size.</p>
<p>Try building a signal from the sizes of one shape and the phases of another. Then ask which one the result looks like.</p>
<p>It usually takes after the phases. They decide where the waves pile up, and that is where the edges and peaks are.</p>
<p>Set every phase to zero and all the waves peak at the same moment. You get one tall spike. Scatter the phases and the same waves spread out flat, although not one size has changed.</p>
<p>A plain delay turns each wave by an angle that grows in step with its frequency. That is called <b>linear phase</b>, and it is the only kind that leaves a shape alone.</p>
${tries([["ph-m=tooth,ph-p=pulse", "Pulse phases", "Sawtooth sizes, but it stands where the pulse stands."], ["ph-m=pulse,ph-p=zero", "All at zero", "Everything peaks together."], ["ph-m=pulse,ph-p=rand", "Scattered", "The same sizes, with no shape left."]])}
${job("Radio links and loudspeakers are tested for phase as well as size. A cable that delays some frequencies more than others smears sharp pulses into each other.")}
${book2("section 5-13.")}`,
`<div class="pl">${plot("p-phx", 260, "The signal built from the chosen sizes and phases")}<div class="pz"><div><h4>Sizes</h4>${plot("p-phm", 150, "Size of each wave")}</div><div><h4>Phases</h4>${plot("p-php", 150, "Phase of each wave")}</div></div></div><div class="panel"><div class="wide"><p class="sl">Sizes from</p>${seg("ph-m", "Sizes from", [["pulse", "Pulse"], ["tooth", "Sawtooth"], ["two", "Two bumps"]])}</div><div class="wide"><p class="sl">Phases from</p>${seg("ph-p", "Phases from", [["pulse", "Pulse"], ["tooth", "Sawtooth"], ["two", "Two bumps"], ["zero", "All zero"], ["rand", "Random"]])}</div>${range("ph-d", "Extra delay", 0, 1, .02, 0)}${say("ph-say", 4.6)}</div>`, "",
calc("The same trick with pictures", `<p>Pictures have sizes and phases too. Take the sizes from one picture and the phases from the other, and transform back.</p>
<p>You will recognize the picture that gave the phases. The other one leaves only a faint texture.</p>
<p>So a filter that has to keep a picture or a pulse recognizable must be careful with phase. A blur kernel that is the same from left to right and from top to bottom adds none.</p>
${book2("section 5-13.")}`,
`<div class="three">${pic("sw-a", "Picture 1", "The first picture")}${pic("sw-b", "Picture 2", "The second picture")}${pic("sw-c", "Mixed", "The picture made from the chosen sizes and phases")}</div><div class="panel"><div class="wide"><p class="sl">Sizes from</p>${seg("sw-m", "Sizes from", [["a", "Picture 1"], ["b", "Picture 2"]])}</div><div class="wide"><p class="sl">Phases from</p>${seg("sw-p", "Phases from", [["a", "Picture 1"], ["b", "Picture 2"]])}</div>${say("sw-say")}</div>`));

  const motor = (fig) => `<section id="motor" class="st sys"><div class="wrap"><h2>Point a telescope with a motor</h2><div class="cols"><div class="text">
<p>A telescope has to swing to a new star quickly and stop dead on it. The motor turns the voltage it gets into a push, and friction fights the speed:</p>
${eqs("θ″ + a θ′ = b x")}
<p>With no feedback, a steady voltage would turn it for ever. So measure the angle ${v("θ")} and drive the motor with two terms. One pulls toward the target ${v("r")}. The other brakes in proportion to the speed:</p>
${eqs("x = K_1 (r − θ) − K_2 θ′")}
<p>Put the two equations together and the poles come out as the roots of</p>
${eqs("s^2 + (a + b K_2) s + b K_1 = 0")}
<p>You have two gains and two poles, so you can put the poles where you like. When both sit at the same real number, the telescope arrives as fast as it can without swinging past. With ${v("a = 3")}, ${v("b = 6")} and both poles at −6, that takes ${v("K<sub>1</sub> = 6")} and ${v("K<sub>2</sub> = 1.5")}.</p>
<p>Now turn on the wind. It pushes steadily, and the motor can only push back if there is an error to drive it. A bigger ${v("K<sub>1</sub>")} makes the error smaller. Only a term that adds up the error over time removes it.</p>
${tries([["mo-1=6,mo-2=1.5", "Both poles at −6", "Quick, with no overshoot."], ["mo-1=6,mo-2=0", "No braking", "It swings past and comes back."], ["mo-1=1,mo-2=1.5", "Weak pull", "Safe and slow."]])}
${job("Position drives on machine tools and robot arms are tuned this way. The two gains appear in the manual as the position gain and the speed gain.")}
${book2("section 4-11. The gains are from example 4-13.")}</div><div class="lab"><div class="card iso" data-theme="light" id="figF">${fig}</div>${plot("p-motor", 220, "Target angle in red and telescope angle in blue over the last seconds")}<div class="panel">${range("mo-1", "Pull K<sub>1</sub>", 0, 20, .5, 3)}${range("mo-2", "Braking K<sub>2</sub>", 0, 4, .1, 0)}${range("mo-r", "Target angle", -90, 90, 5, 60)}${range("mo-w", "Wind", 0, 10, 1, 0)}<div class="seg"><button type="button" class="btn" id="mo-go">Swing to the other side</button></div>${say("mo-say", 6)}</div></div></div>`;

  const fft = station("fft", "Inside the FFT: small steps, shared work", `
<p>A DFT of 8 samples asks 8 questions, and each one uses all 8 samples. That is 64 multiplications. But the questions overlap, so most of the work gets repeated.</p>
<p>The FFT does the shared part once. It starts with pairs, joins them into fours, then joins those into eights. Each join is a <b>butterfly</b>: two numbers go in, and their sum and difference come out.</p>
${eqs("A = a + W b ~ ¶ B = a − W b")}
<p>${v("W")} is a turn by a fixed angle. It lines the second half up with the first before they are added.</p>
<p>Tap any dot to see which samples it has heard from. After one stage it knows about 2 of them, after two stages 4, and after three stages all 8.</p>
<p>Look at the order on the left: 0, 4, 2, 6, 1, 5, 3, 7. Splitting into even and odd three times shuffles the samples like that. Write the numbers in binary, read them backward, and you get the same order.</p>
${tries([["fb-in=tap", "One tap", "Every output is 1. A tap contains every frequency."], ["fb-in=alt", "Alternating", "Everything ends up in one output."], ["fb-in=ramp", "A ramp", "Every output gets something."]])}
${job("Power quality meters, vibration analyzers and phones all run this. It is why the record length on such instruments is nearly always a power of two.")}
${book2("sections 7-16 and 7-17.")}`,
`<div class="pl">${plot("p-fly", 380, "FFT diagram: 8 samples on the left, three stages, 8 outputs on the right. Tap a dot to trace it back")}</div><div class="panel"><div class="wide">${seg("fb-in", "Input", [["ramp", "Ramp"], ["tap", "Tap"], ["steady", "Steady"], ["alt", "Alternating"], ["wave", "Wave"]])}</div>${range("fb-c", "Stage of the marked dot", 0, 3, 1, 3)}${range("fb-r", "Row of the marked dot", 0, 7, 1, 1)}${say("fb-say2", 4.6)}</div>`, "",
under(["Where the saving comes from", `<p>Double the length of the record. A plain DFT needs four times the work. The FFT needs one more stage and twice the butterflies, so it needs a little over twice the work.</p><p>For 8 samples there are 3 stages of 4 butterflies, and that makes 12 multiplications instead of 64. For 4096 samples it is 24576 instead of 16777216.</p>`], `<p>The length doesn't have to be a power of two. Any length that splits into small factors can be split in the same way, for example 3 groups of 5. A length that is a large prime number gains little from this method.</p><p>If your record is a bit short, add zeros up to the next power of two. That gives you more points on the same curve. It doesn't separate two close frequencies, because no new information came in.</p>`));

  const rates = station("rates", "Change the sampling rate without wrecking the sound", `
<p>You recorded at one rate and need another. To slow down, throw samples away. To speed up, put new samples in between. Both need a filter, on opposite sides.</p>
<p><b>Going down.</b> Keep one sample in ${v("D")}. Every frequency on the digital scale is multiplied by ${v("D")}. Anything that would pass ${v("π")} folds back and lands on a wrong pitch. So filter out the top first.</p>
<p><b>Going up.</b> Put ${v("L − 1")} zeros after each sample. Every frequency is divided by ${v("L")}, and copies appear above it. Filter the copies out afterward, and the zeros fill in with a smooth curve.</p>
<p>To change by a fraction, go up first and then down. The filter in the middle does both jobs.</p>
${tries([["rt-o=down,rt-f=off,rt-n=3", "Down, no filter", "One tone has landed on a wrong pitch."], ["rt-o=down,rt-f=on,rt-n=3", "Down, filter first", "The high tone is lost, but nothing false appears."], ["rt-o=up,rt-f=off,rt-n=3", "Up, no filter", "The copies are still there."]])}
${job("Music at 44100 samples a second and video sound at 48000 have to meet. The step between them is 160 up and 147 down.")}
${book2("sections 9-6 to 9-9.")}`,
`<div class="pl">${plot("p-rtin", 170, "The original samples")}${plot("p-rtout", 170, "The samples afterward")}${plot("p-rtsp", 190, "Waves before in red and after in blue")}</div><div class="panel"><div class="wide">${seg("rt-o", "Direction", [["down", "Keep one in D"], ["up", "Add L − 1 between"]])}</div><div class="wide">${seg("rt-f", "Filter", [["off", "No filter"], ["on", "With filter"]])}</div>${range("rt-n", "D or L", 1, 6, 1, 1)}${range("rt-w", "Higher tone ÷ π", .2, .9, .05, .5)}${say("rt-say", 4.6)}</div>`, "",
calc("How many bits do you need?", `<p>A converter rounds each sample to the nearest step on a ladder. With ${v("B")} bits the ladder has ${v("2<sup>B</sup>")} steps. The rounding error sounds like a faint hiss.</p>
<p>Each extra bit halves the step, and that lowers the hiss by about 6 dB. For a full-size sine wave the signal stands above the noise by</p>
${eqs("SNR ≈ 6.02 B + 1.76 ~ dB")}
<p>There is a second way to win. Sample ${v("M")} times faster than you need. The same hiss is now spread over a band ${v("M")} times wider, and a filter removes the part you don't want. Every factor of 4 gains 6 dB, the same as one more bit.</p>
<p>The readout uses both. The measured value comes from the drawn wave itself.</p>
${book2("section 9-10.")}`,
`<div class="pl">${plot("p-bits", 230, "The sine wave in red and the rounded one in blue")}${plot("p-berr", 120, "The rounding error")}</div><div class="panel">${range("bt-b", "Bits", 1, 10, 1, 3)}${range("bt-m", "Times faster than needed", 0, 8, 1, 0)}${btn("bt-play", "Hear it")}${say("bt-say", 4.6)}</div>`));

  const heart = station("heart", "Count a heartbeat hidden in noise", `
<p>A heart monitor picks up a small voltage with a sharp spike for each beat. Movement and mains hum bury it. The beat is regular, and that is enough to find it.</p>
<p>Compare the recording with a copy of itself, slid along by some <b>lag</b>. When the lag is exactly one beat, every spike lands on the next spike and the sum jumps up:</p>
${eqs("r[k] = \\sum_n x[n] x[n + k]")}
<p>This is <b>autocorrelation</b>. The noise doesn't repeat, so it doesn't line up with itself anywhere except at a lag of zero.</p>
<p>Read the first tall peak after zero. Its lag is the time between beats, and 60 divided by that is the heart rate per minute. Be careful: there are peaks at two beats and three beats too.</p>
${tries([["he-n=0", "Clean", "You could count the spikes yourself."], ["he-n=1.5", "Noisy", "Hopeless above, still clear below."]])}
${job("The same sum finds the period of a gearbox knock, the pitch of a voice and the speed of a motor from its current. This page is for learning and is not a medical tool.")}
${book2("section 9-13.")}`,
`<div class="pl">${plot("p-ecg", 190, "Ten seconds of recording")}${plot("p-acf", 230, "Autocorrelation at each lag, with your marker")}</div><div class="panel">${range("he-n", "Noise", 0, 2.5, .25, .5)}${range("he-k", "Your lag", .2, 2, .01, .4)}${btn("he-new", "New heart")}${say("he-say", 4.6)}</div>`, "",
calc("Which shape is it?", `<p>Correlation can also sort. Keep one clean example of each kind of beat, called a <b>template</b>. Slide each one along the unknown beat, and keep its best score.</p>
<p>To make the contest fair, divide each score by the size of the template and the size of the beat. A perfect match then scores 1.</p>
<p>The highest score wins. Decide by eye first, then look at the bars.</p>
<p>This is a <b>matched filter</b> for each shape. It is the best linear way to spot a known shape in random noise.</p>
${book2("section 9-13.")}`,
`<div class="pl">${plot("p-beat", 200, "The unknown beat")}<div class="tmpl">${plot("p-t0", 90, "Shape 1")}${plot("p-t1", 90, "Shape 2")}${plot("p-t2", 90, "Shape 3")}</div>${plot("p-vote", 150, "Best score of each template")}</div><div class="panel">${range("cl-n", "Noise", 0, 1.5, .1, .5)}<div class="wide">${seg("cl-g", "Your answer", [["n", "Not yet"], ["0", "Shape 1"], ["1", "Shape 2"], ["2", "Shape 3"]])}</div>${btn("cl-new", "New beat")}${say("cl-say")}</div>`));

  const waves2 = station("waves2", "Pictures are made of stripes", `
<p>A sound is a sum of sine waves. A picture is a sum of striped patterns. Each pattern has a direction as well as a speed, so its frequency needs two numbers.</p>
${eqs("X[k, l] = \\sum_m \\sum_n x[m, n] ¶ e^{−j2π(km + ln)/N}")}
<p>Tap squares in the left grid. The middle square is a plain gray. A square to its right adds upright stripes. Farther out means finer stripes. A square above or below adds level stripes. Anything else slants.</p>
<p>Each square comes with its twin on the opposite side of the middle. Without the twin the stripes would not be real numbers.</p>
<p>The finest pattern the grid can hold is the checkerboard, in the corner.</p>
${job("Moiré patterns in photos of fabric or screens are two-way aliasing. The stripes are finer than the sensor can hold, so they come back as wide false ones.")}
${book2("sections 10-2 and 10-3.")}`,
`<div class="two"><div><h4>Tap the waves you want</h4><canvas id="w2-in" class="pix pad" width="306" height="306" tabindex="0" role="application" aria-label="Frequency grid, 17 by 17. Tap to add a wave. With a keyboard, move with the arrows and press Space."></canvas></div><div><h4>The picture they make</h4><canvas id="w2-out" class="pix" width="320" height="320" role="img" aria-label="The sum of the chosen stripes"></canvas></div></div><div class="panel"><div class="wide seg"><button type="button" class="btn" id="w2-clr">Clear it</button><button type="button" class="btn" id="w2-rnd">Surprise me</button></div>${say("w2-say", 4.6)}</div>`, "",
calc("Keep only the slow stripes, or only the fast ones", `<p>Here is a whole picture's spectrum. Dark squares are strong patterns. Most of the energy is near the middle, because pictures are mostly broad areas.</p>
<p>Keep a disc around the middle and throw the rest away. That is a lowpass filter, and the picture goes soft. Keep everything outside the disc and only edges are left.</p>
<p>A sharp disc leaves faint rings around the shapes. They are the Gibbs horns again, in two directions.</p>
<p>JPEG uses this idea on small blocks. It stores the slow patterns carefully and the fast ones roughly, because your eye barely notices.</p>
${book2("sections 10-3 and 10-4.")}`,
`<div class="three">${pic("mk-a", "Picture", "The original picture")}${pic("mk-b", "Spectrum kept", "The part of the spectrum that is kept")}${pic("mk-c", "Result", "The filtered picture")}</div><div class="panel"><div class="wide">${seg("mk-m", "Keep", [["in", "Inside the disc"], ["out", "Outside the disc"]])}</div>${range("mk-r", "Radius of the disc", 0, 23, .5, 16)}${say("mk-say", 4.6)}</div>`));
  return { energy, phase, motor, fft, rates, heart, waves2 };
}
export const CHAPTER2_CSS = `.panel .sl{font-size:14px;font-weight:700;margin:0 0 6px}.tmpl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#p-fly{cursor:pointer}@media(max-width:600px){#figF svg{width:100%;margin:0}}`;
