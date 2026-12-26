"""The promo scenes. Times are in seconds. A 'drive' moves one of the lesson's own sliders between keyframes, 'acts' press its buttons,
and 'stats' name the readings to copy from the page. Change a number here and the lesson works out the rest."""
FOUR = ['English', 'Español', 'Português', 'Tagalog']


def slide(q, label, read, keys, step=1, unit=''):
    return {'drive': [{'in': q, 'keys': keys, 'step': step}], 'slider': {'in': q, 'label': label, 'read': read, 'unit': unit}}


# ---------------------------------------------------------------- Maxwell's equations
def mx(at, var, label, keys, **k):
    q = f'#{at}-{var}'
    return {'at': at, 'fig': 'article .stage', **slide(q, label, f'css:output[for={at}-{var}]', keys), **k}


MX = 'article .reads'
maxwell = dict(
    name='Maxwell’s<br>equations,<br>on a bench', pitch='26 machines you can run, from a hand-cranked generator to relativity. Free, and it works offline.', langs=FOUR,
    bg='#17181a', ink='#ffffff', band='#e2e2e2', accent='#e0483e', key=220,
    language_page=dict(at='faraday', select='#lang', top='main h1', off=110),
    reel=dict(file='reel-crank-a-generator', hook=(2, 3, 'Watch one electron<br>turn into a headlight.'), scenes=[
        mx('faraday', 'n', 'Turning speed', [[.8, 120], [3, 420], [5.8, 1000]], dur=7, tone=0, caps=[[0, 'Turn a wire loop<br>between two magnets.'], [3.3, 'Turn it faster and<br>the lamp gets brighter.']], stats=[('Peak voltage', f'{MX}|Peak voltage'), ('Power', f'{MX}|Mean power')]),
        mx('shield', 'm', 'Relative permeability', [[1.6, 0], [5.4, 900]], dur=7, tone=0, caps=[[0, 'A magnetic field runs<br>straight through a shell.'], [2.6, 'Make it iron and the field<br>goes around instead.']], stats=[('Field in the hollow', f'{MX}|Field in the hollow'), ('Field outside', 'css:output[for=shield-H]')]),
        mx('beaming', 'b', 'Top speed', [[1.4, 40], [5.6, 960]], dur=7, tone=0, caps=[[0, 'Shake an electron and<br>it radiates to the sides.'], [3.2, 'Near light speed, it beams<br>along its own path.']], stats=[('Total power', f'{MX}|Total power'), ('Brightest at', f'{MX}|Angle where')]),
    ]),
    feed=dict(file='video-measure-5000-amps', hook=(0, 4.2, '5,000 amps.<br>Zero contact.'), scenes=[
        mx('rogowski', 'e', 'Busbar off center by', [[4, 0], [6.2, 1000], [8.4, 380], [10.4, 1000]], dur=15, tone=0, caps=[[0, '5,000 amps, measured<br>without touching copper.'], [3.8, 'Slide the busbar off<br>center. Same reading.'], [8.2, 'Near turns pick up more.<br>Far turns pick up less.'], [11.8, 'It adds up to the same<br>voltage every time.']], stats=[('Coil voltage', f'{MX}|Peak voltage, added'), ('Nearest turn', f'{MX}|Nearest turn'), ('Farthest turn', f'{MX}|Farthest turn')]),
    ]))
maxwell['pictures'] = [('crank-a-generator', 'reel', 0, 6.2, 'Turn it faster and<br>the lamp gets brighter.', None), ('hide-from-a-field', 'reel', 1, 6, 'Iron leads the field<br>around the space inside.', None),
                       ('a-fast-electron', 'reel', 2, 5.4, 'Near light speed, it<br>beams along its path.', None), ('measure-5000-amps', 'feed', 0, 11, '5,000 amps, measured<br>without touching copper.', None)]


# ---------------------------------------------------------------- Power electronics
def pe(at, pid, k, label, keys, step, stats, **kw):
    q = f'[id="{pid}-{k}"]'; art = f'[id="p{pid.replace("_", ".")}"]'
    s = {'at': at, 'fig': f'{art} .stage', 'stats': [(l, f'css:{art} tr[data-q={x}] td.now') for l, x in stats], **kw}
    return {**s, **slide(q, label, f'css:{art} output[data-o={k}]', keys, step)} if label else s


power_electronics = dict(
    name='Power<br>electronics,<br>one bench at<br>a time', pitch='46 problems on benches you can drag, and a converter that runs live. Free, and it works offline.',
    ratio=700 / 440, css='.tags span{font-size:23px!important}.tags b,.tags em{font-size:23px!important}',
    bg='#0e4a3e', ink='#ffffff', band='#ffffff', accent='#e88a3c', key=246.94,
    reel=dict(file='reel-turn-a-voltage-upside-down', hook=(1, .4, 'Half your power<br>is just heat.'), scenes=[
        pe('ch2', '2_1', 'D', 'Duty cycle', [[1.2, .25], [3, .4], [5.8, .75]], .01, [('Output', 'V'), ('Coil current', 'I')], dur=7, tone=0, caps=[[0, '30 volts in.<br>Minus volts out.'], [3.1, 'Keep the switch on longer<br>and it goes past the input.']]),
        pe('ch1', '1_1', 'x', None, None, 1, [('Heat', 'Pl'), ('Efficiency', 'eta')], dur=7, tone=0, before=[('[id="1_1-Ron"]', '0.05')], pick={'label': '100 V down to 50 V, 10 A', 'options': ['Linear', 'Switched'], 'on': [[0, 0], [3, 1]]}, acts=[[3, ['[name="1_1-mode"][value="1"]']]], caps=[[0, 'Throttle the voltage<br>and half of it is heat.'], [3, 'Switch it instead and<br>the heat all but vanishes.']]),
        pe('ch18', '18_1', 'ma', 'Added ramp', [[2.8, 0], [5, .6]], .05, [('Growth per cycle', 'alpha')], dur=7, tone=0, caps=[[0, 'One small bump, and<br>the pulses go uneven.'], [3, 'Add a ramp and<br>it settles down.']]),
    ]),
    feed=dict(file='video-the-hot-neutral', hook=(0, 5.2, 'Balanced panel.<br>Red-hot neutral.', 1), scenes=[
        pe('ch20', '20_1', 'h', 'How peaky the current is', [[3.6, 0], [8, 100]], 5, [('Each phase', 'line'), ('Neutral', 'N')], dur=15, tone=1, caps=[[0, 'Three equal loads.<br>No current in the neutral.'], [3.8, 'Now make them<br>computer power supplies.'], [8, 'The neutral carries more<br>than any phase.'], [11.6, 'A balanced panel can still<br>cook its neutral.']]),
    ]))
power_electronics['pictures'] = [('minus-volts-out', 'reel', 0, 4.4, '30 volts in.<br>Minus volts out.', None), ('switch-dont-throttle', 'reel', 1, 1.5, 'Throttle the voltage<br>and half of it is heat.', None),
                                 ('uneven-pulses', 'reel', 2, 1.5, 'One small bump, and<br>the pulses go uneven.', None), ('the-hot-neutral', 'feed', 0, 9, 'A balanced panel can<br>still cook its neutral.', None)]

# ---------------------------------------------------------------- Power engineering
LOAD = 'css:#s-load>div:nth-child(%d) span'
AMPS = (r'([\d,]+) of', ' A')
power_engineering = dict(
    name='From the<br>power plant to<br>your outlet', pitch='Follow the power, then open up transformers, switchboards and motors. Free, and it works offline.',
    bg='#122a35', ink='#f4f1e4', band='#1f424e', accent='#ff6f59', key=196,
    reel=dict(file='reel-from-the-plant-to-your-outlet', hook=(0, .5, 'Your kettle is wired<br>to a giant magnet.', 1, 2), scenes=[
        dict(at='system', fig='#stage .scene', dur=7, pad=-60, caps=[[0, 'Your kettle runs on a<br>magnet spinning far away.'], [3.4, 'Volts go up for the trip<br>and come down at home.']], stats=[('Plant', 'css:#path button:nth-child(1) .big'), ('Line', 'css:#path button:nth-child(2) .big'), ('Outlet', 'css:#path button:nth-child(5) .big')]),
        dict(at='connections', fig='#v-connections .scene', dur=7.5, pad=-60, before=['[data-conn=dy]'], acts=[[2.6, ['[data-conn=dd]']], [5, ['[data-conn=hl]']]], pick={'label': 'Three transformers', 'options': ['Delta–wye', 'Delta–delta', 'High-leg'], 'on': [[0, 0], [2.6, 1], [5, 2]]}, caps=[[0, 'Three transformers.<br>Move the jumpers.'], [2.6, 'Same transformers,<br>different voltages.'], [5, 'A high-leg delta puts one<br>leg at 208 V to ground.']], stats=[('Phase to phase', 'css:#cnums div:nth-child(1) dd')]),
        dict(at='machines-synchronous', fig='#em-b', dur=8, tone=0, **slide('#em-c-P', 'Turbine power', 'css:#em-o-P', [[1, 2], [6.6, 15]], .25), caps=[[0, 'This generator is<br>locked to the grid.'], [3.6, 'Push harder and the<br>rotor leans further ahead.']], stats=[('Load angle', '#em-read|Load angle'), ('Pull-out power', '#em-read|Pull-out')]),
    ]),
    feed=dict(file='video-lose-a-utility', hook=(0, 10.2, 'Both utilities<br>just died.', 0, 2), scenes=[
        dict(at='switchboard', fig='#v-switchboard .scene', dur=27, pad=-40, pick={'label': 'Main–tie–gen–tie–main', 'options': ['Both utilities', 'Lose utility 1', 'Lose both'], 'on': [[0, 0], [3.4, 1], [11, 2]]}, acts=[[3.4, ['#s-u1']], [11, ['#s-u2']]], caps=[[0, 'Two utilities, one generator,<br>one UL 891 board.'], [3.4, 'Lose utility 1…'], [7, '…and the ties close.<br>Utility 2 carries it all.'], [11, 'Lose utility 2 as well…'], [14, '…and the board waits<br>for its generator.'], [19.5, 'Up to speed, it takes<br>720 amps of load.'], [23, 'Cooling and the control panel<br>are shed, so it can cope.']], stats=[('Utility 1', LOAD % 1, *AMPS), ('Generator', LOAD % 2, *AMPS), ('Utility 2', LOAD % 3, *AMPS)]),
    ]))
power_engineering['pictures'] = [('from-the-plant-to-your-outlet', 'reel', 0, 4, 'Your kettle runs on a<br>magnet spinning far away.', None), ('three-transformers', 'reel', 1, 2, 'Three transformers.<br>Move the jumpers.', None),
                                 ('locked-to-the-grid', 'reel', 2, 5, 'This generator is<br>locked to the grid.', None), ('lose-a-utility', 'feed', 0, 9.6, 'Lose a utility and<br>watch the ties close.', None),
                                 ('inside-a-building', 'own', dict(at='commercial', fig='#v-commercial .scene', dur=9, pad=-60, caps=[[0, '']], stats=[('Primary', 'css:#v-commercial button[data-id=prim] .big'), ('Lighting', 'css:#v-commercial button[data-id=light] .big'), ('Office outlet', 'css:#v-commercial button[data-id=panel] .big')]), 2, 'Open up a building<br>and follow the power.', None)]


# ---------------------------------------------------------------- Predictive control
def pc(at, v, label, unit, keys, step, stats, **k):
    return {'at': at, 'fig': f'#{at} .stage', **slide(f'#{at}-{v}', label, f'css:#{at} input.num[data-v={v}]', keys, step, unit), 'stats': [(l, f'#{at}|{r}') for l, r in stats], **k}


predictive = dict(
    name='Predictive<br>control,<br>decision by<br>decision', pitch='27 problems on inverters, rectifiers and motors, all yours to change. Free, and it works offline.', langs=FOUR,
    bg='#0b5a61', ink='#ffffff', band='#ffffff', accent='#f08a4b', key=261.63,
    language_page=dict(at='p4', select='.lang select', top='#p4 h3,#p4 h2', off=100),
    reel=dict(file='reel-try-every-move', hook=(0, 2.2, 'An inverter has<br>only eight moves.'), scenes=[
        pc('svm', 'th', 'Angle you want', '°', [[.6, 0], [6.6, 359]], 1, [('First vector', 'Time on the first'), ('Second', 'Time on the second')], dur=7, tone=0, caps=[[0, 'An inverter knows<br>only a few voltages.'], [3, 'Mix two neighbors<br>and get any angle.']]),
        pc('p4', 'Ts', 'Time per decision', ' µs', [[2.2, 150], [5.6, 25]], 1, [('Error', 'RMS tracking'), ('Switching', 'Switching frequency')], dur=7, tone=0, warm=2, caps=[[0, 'Decide slowly and<br>the current is rough.'], [3.2, 'Decide more often and<br>it smooths out.']]),
        pc('pmsm', 'imax', 'Current limit', ' A', [[2, 10], [5.6, 34]], .1, [('Time to reverse', 'Time to reverse')], dur=7, tone=0, warm=2, caps=[[0, 'Tell a servo<br>to turn around.'], [2.8, 'Allow more current and<br>it reverses sooner.']]),
    ]),
    feed=dict(file='video-one-step-late', hook=(0, 3.4, 'One step late.<br>Twice the error.'), scenes=[
        dict(at='p6', fig='#p6 .stage', dur=15, tone=0, warm=2, before=['#p6 .seg button[value="0"]'], acts=[[4, ['#p6 .seg button[value="1"]']], [9, ['#p6 .seg button[value="2"]']]], pick={'label': 'The controller is', 'options': ['Instant', 'Late', 'Late, corrected'], 'on': [[0, 0], [4, 1], [9, 2]]}, stats=[('Tracking error', '#p6|RMS tracking')], caps=[[0, 'A perfect controller<br>answers instantly.'], [4, 'A real one answers<br>one step late.'], [9, 'So let it predict<br>one step further.'], [12.2, 'Nearly as good<br>as instant.']]),
    ]))
predictive['pictures'] = [('mix-two-neighbors', 'reel', 0, 1.6, 'Mix two neighbors<br>and get any angle.', None), ('decide-more-often', 'reel', 1, 1.4, 'Decide slowly and<br>the current is rough.', None),
                          ('turn-a-servo-around', 'reel', 2, 5.8, 'How fast can a servo<br>turn around?', None), ('one-step-late', 'feed', 0, 6.5, 'What if the answer<br>comes one step late?', None)]


# ---------------------------------------------------------------- Resonant converters
def rc(at, v, label, keys, stats, **k):
    return {'at': at, 'fig': 'figure.plate .fig', **slide(f'#{at}-{v}', label, f'css:output[for={at}-{v}]', keys), 'stats': [(l, f'.read|{r}') for l, r in stats], **k}


resonant = dict(
    name='Resonant<br>converters,<br>one bench at<br>a time', pitch='26 circuit boards you can tune, from the first LC tank to closed-loop control. Free, and it works offline.', langs=FOUR,
    bg='#dce8e0', ink='#17231c', band='#fafcf9', accent='#d9622b', key=293.66,
    language_page=dict(at='ezvs', select='#lang', top='main h1', off=90),
    reel=dict(file='reel-tune-a-tank', hook=(0, 2.3, '100 volts in.<br>263 on the coil.', 1), scenes=[
        rc('tank', 'f', 'Source frequency', [[.8, 700], [4.4, 1272]], [('Current', 'Current amplitude'), ('Coil voltage', 'Coil voltage')], dur=7, tone=0, caps=[[0, 'A coil and a capacitor.<br>Turn up the frequency.'], [4, 'They cancel, and 100 V<br>becomes 263 V.']]),
        rc('ezvs', 'Ri', 'Load resistance', [[1.2, 1500], [4.6, 1048]], [('At turn-on', 'Voltage at turn-on'), ('Loss', 'Turn-on loss')], dur=7, tone=0, caps=[[0, 'This switch turns on<br>with volts across it.'], [3.6, 'Match the load and<br>it turns on at zero.']]),
        rc('phase', 'phi', 'Phase shift', [[1.2, 0], [5.4, 180]], [('Power', 'Output power')], dur=7, tone=0, caps=[[0, 'Two bridges feed<br>one load.'], [2.6, 'Shift one in time and<br>the power fades to zero.']]),
    ]),
    feed=dict(file='video-hold-100-volts', hook=(0, 4.3, 'Lighter load.<br>69 volts too many.'), scenes=[
        rc('src', 'RL', 'Load resistance', [[3.4, 602], [6.6, 1301]], [('Output', 'Output voltage'), ('Frequency', '~f')], dur=15, tone=0, acts=[[9.6, ['#promo-hold']]], caps=[[0, 'This converter<br>holds 100 volts.'], [3.4, 'Lighten the load and<br>the output climbs.'], [8.6, 'So raise the frequency…'], [11.6, '…and it is back<br>at 100 volts.']]),
    ]))
resonant['feed']['scenes'][0]['stats'][1] = ('Frequency', 'css:output[for=src-f]')
del resonant['feed']['scenes'][0]['acts']
resonant['feed']['scenes'][0]['drive'].append({'in': '#src-f', 'keys': [[8.8, 482], [11.4, 1055]], 'step': 1})
resonant['pictures'] = [('tune-a-tank', 'reel', 0, 6, 'They cancel, and 100 V<br>becomes 263 V.', None), ('switch-at-zero', 'reel', 1, 6, 'Match the load and the<br>switch turns on at zero.', None),
                        ('shift-the-timing', 'reel', 2, 3.2, 'Shift one bridge in time<br>and the power fades.', None), ('hold-100-volts', 'feed', 0, 7.6, 'Lighten the load and<br>the output climbs.', None)]

# ---------------------------------------------------------------- Substation automation
SA = '.read'
substation = dict(
    name='Substation<br>automation,<br>one problem at<br>a time', pitch='19 chapters, from the switchyard to IEC 61850 files, with 22 problems to change. Free, and it works offline.', langs=FOUR,
    css='.lb text.t{font-size:21px!important}.lb.q{display:none}',
    bg='#ffe100', ink='#16181a', band='#f3f3ee', accent='#d4481c', key=233.08,
    language_page=dict(at='p7b', select='.lang', top='main h1', off=60),
    reel=dict(file='reel-one-jammed-breaker', hook=(0, 4.4, 'One stuck breaker.<br>Two dead circuits.'), scenes=[
        dict(at='p4', fig='.lab .fig', dur=9, before=[('#c-scheme', '1')], acts=[[2.4, ['button[data-k=fault][data-i="1"]']], [5.2, [('#c-stick', '1')]]], pick={'label': 'Circuit 1', 'options': ['No fault', 'Fault', 'Breaker jams'], 'on': [[0, 0], [2.4, 1], [5.2, 2]]}, caps=[[0, 'Four circuits,<br>two busbars.'], [2.4, 'A fault on one line<br>takes out that line.'], [5.2, 'Unless its breaker jams.<br>Then you lose two.']], stats=[('Circuits lost', f'{SA}|Circuits lost')]),
        dict(at='p1', fig='.lab .fig', dur=6.5, acts=[[3, ['button[data-k=tech][data-i="1"]']]], pick={'label': '6 bays, 80 signals each', 'options': ['Copper', 'Fibre'], 'on': [[0, 0], [3, 1]]}, caps=[[0, 'Wired the old way,<br>this takes 42 cables.'], [3, 'Over a fibre network,<br>it takes six.']], stats=[('Cables', f'{SA}|Cables in the trench'), ('Wires or fibres', f'{SA}|Wires or fibres')]),
        dict(at='p11b', fig='.lab .fig', dur=9, zoom=.88, shift=(-52, 0), before=[('#c-top', '0')], acts=[[2.4, [('#c-fail', '1')]], [5.6, [('#c-top', '2')]]], pick={'label': 'Network', 'options': ['Star', 'Star, failed', 'Ring, failed'], 'on': [[0, 0], [2.4, 1], [5.6, 2]]}, caps=[[0, 'Six devices report<br>through one hub.'], [2.4, 'Lose the hub and<br>you lose all six.'], [5.6, 'Wire a ring instead<br>and four still report.']], stats=[('Devices you can reach', f'{SA}|IEDs the operator')]),
    ]),
    feed=dict(file='video-close-in-step', hook=(0, 1, 'Both sides are live.<br>Do you close it?'), scenes=[
        dict(at='p7b', fig='.lab .fig', dur=15, tone=0, **slide('#c-ph', 'Phase angle', 'css:#v-ph', [[3.6, 60], [10, 0]]), caps=[[0, 'Two live systems.<br>Can you close the breaker?'], [3.6, 'Not while they are<br>out of step.'], [7, 'Bring the angle down…'], [9.8, '…and the controller<br>lets you close.']], stats=[('Across the breaker', f'{SA}|Voltage across'), ('Close command', f'{SA}|Close command')]),
    ]))
substation['pictures'] = [('one-jammed-breaker', 'reel', 0, 7.5, 'One breaker jams and<br>you lose two circuits.', None), ('copper-or-fibre', 'reel', 1, 1.5, 'Wired the old way,<br>this takes 42 cables.', None),
                          ('one-hub-fails', 'reel', 2, 4, 'Lose the hub and<br>you lose all six.', None), ('close-in-step', 'feed', 0, 2, 'Two live systems. Can<br>you close the breaker?', None)]


# ---------------------------------------------------------------- Switching power supplies
def sp(at, v, label, keys, step, stats, **k):
    return {'at': at, 'fig': f'#{at} .board>svg', **slide(f'#{at}-{v}', label, f'css:output[for={at}-{v}]', keys, step), 'stats': [(l, f'css:#{at} tr[data-k={r}] td.now') for l, r in stats], **k}


switching = dict(
    name='Switching<br>power supplies,<br>part by part', pitch='78 problems on all 17 chapters of a standard textbook, with waveforms at every part. Free, and it works offline.',
    bg='#a63f14', ink='#ffffff', band='#fbfaf7', accent='#17181a', key=207.65,
    reel=dict(file='reel-two-transistors-that-must-never-meet', hook=(0, 3.6, 'This mistake shorts<br>the whole supply.', 1), scenes=[
        sp('shoot', 'share', 'Longest on-time', [[2.2, 70], [5.6, 97]], 1, [('Both on for', 'ov'), ('Current this would reach', 'Ish')], dur=7.5, tone=1, caps=[[0, 'These two transistors<br>must never meet.'], [3.8, 'Stretch the pulse too far<br>and they short the supply.']]),
        sp('boost', 'Vo', 'Output voltage', [[1.6, 11], [5.4, 24]], .5, [('Peak current', 'Ipk'), ('Dead time', 'Tdead')], dur=7, tone=0, caps=[[0, '5 volts in.<br>Ask for more out.'], [3, 'The choke has to<br>work harder.']]),
        sp('ballast', 'Cb', 'Ballast capacitor', [[1.4, 4], [5.4, 9]], .1, [('Lamp current', 'I'), ('Lamp voltage', 'V')], dur=7, tone=0, caps=[[0, 'More current makes<br>this lamp need less voltage.'], [3.4, 'So a small capacitor<br>has to hold it back.']]),
    ]),
    feed=dict(file='video-thicker-copper-runs-hotter', hook=(0, 4.6, 'More copper.<br>More resistance.'), scenes=[
        sp('layers', 'h', 'Foil thickness', [[3.2, 9], [8.4, 36]], 1, [('AC resistance', 'Rac'), ('Best foil', 'best')], dur=15, tone=0, caps=[[0, 'Thicker copper should<br>run cooler.'], [3.2, 'At 100 kHz, watch<br>what happens.'], [7.6, 'The current fights itself<br>inside the foil.'], [11.4, 'Four times the copper,<br>twice the resistance.']]),
    ]))
switching['pictures'] = [('two-transistors', 'reel', 0, 6.4, 'These two transistors<br>must never meet.', None), ('five-volts-in', 'reel', 1, 3, '5 volts in.<br>Ask for more out.', None),
                         ('hold-the-lamp-back', 'reel', 2, 3, 'A small capacitor holds<br>this lamp back.', None), ('thicker-copper', 'feed', 0, 9.5, 'Thicker copper can<br>run hotter.', None)]

# ---------------------------------------------------------------- Music: one key, drum pattern and tune per lesson
for i, L in enumerate((maxwell, power_electronics, power_engineering, predictive, resonant, substation, switching)):
    L.pop('key'); k = (45, 43, 40, 47, 42, 41, 38)[i]; P = ('lift', 'dark', 'drive', 'lift', 'drive', 'dark', 'drive')[i]; G = ('break', 'electro', 'house', 'electro', 'house', 'break', 'electro')[i]
    L['music'] = {'reel': dict(key=k, prog=P, groove=G, lead=i % 3, seed=i + 1), 'feed': dict(key=k, prog=P, groove=G, lead=(i + 1) % 3, seed=i + 21)}

LESSONS = {'maxwells-equations': maxwell, 'power-electronics': power_electronics, 'power-engineering': power_engineering, 'predictive-control': predictive, 'resonant-converters': resonant, 'substation-automation': substation, 'switching-power-supplies': switching}

# ---------------------------------------------------------------- The four lessons with their own films. hook = (start, top of the drawing, its height, words)
OLDER = {
    'circuit-analysis': dict(commit='68c723b', music=dict(key=45, prog='drive', groove='house', lead=0, seed=31),
        reel=dict(file='reel-circuits-you-can-move', hook=(9.2, 540, 1000, 'Cut one wire.<br>192 volts shows up.'), cuts=[7, 14.6, 20.6]), feed=dict(file='video-ghost-voltage', hook=(3.3, 300, 830, 'This wire is cut.<br>It reads 60 volts.'), cuts=[8, 12.6])),
    'electrical-machines-course': dict(commit='68c723b', music=dict(key=40, prog='drive', groove='electro', lead=1, seed=32),
        reel=dict(file='reel-inside-a-motor', hook=(6.6, 540, 900, 'Push this motor<br>until it quits.'), cuts=[10, 18]), feed=dict(file='video-build-a-motor', hook=(11.6, 330, 1000, 'A block of steel<br>is about to run.'), cuts=[12.5])),
    'linear-position-sensors': dict(commit='68c723b', own_music=True, music=dict(key=42, seed=33),
        reel=dict(file='reel-time-a-twist', hook=(5.6, 540, 1300, 'This wire knows<br>where the magnet is.'), cuts=[5, 10, 14.5, 20]), feed=dict(file='video-plc-reading', hook=(5, 300, 1030, 'Your PLC is reading<br>the wrong voltage.'), cuts=[10, 17.5])),
    'signals-and-systems': dict(commit='68c723b', own_music=True, music=dict(key=45, seed=34),
        reel=dict(file='reel-signals-from-zero', hook=(16.8, 540, 1000, 'The blue wave<br>doesn’t exist.')), feed=dict(file='video-hear-a-square-wave', hook=(3.6, 300, 820, 'You can hear<br>a square. Listen.'))),
}

# ---------------------------------------------------------------- One video through every lesson. The hook: don't read it, break it.
circuit = dict(bg='#0d5c70', ink='#ffffff', band='#0d5c70', accent='#e0483e'); machines = dict(bg='#26357f', ink='#ffffff', band='#ecedf2', accent='#ffd447'); sensors = dict(bg='#1c3cc8', ink='#ffffff', band='#1c3cc8', accent='#ffd447'); signals = dict(bg='#1c1a55', ink='#ffffff', band='#1c1a55', accent='#e0483e')
LESSONS_ALL = {**LESSONS, 'circuit-analysis': circuit, 'electrical-machines-course': machines, 'linear-position-sensors': sensors, 'signals-and-systems': signals}


def go(q, a, b, step=1, end=1.4): return {'drive': [{'in': q, 'keys': [[.05, a], [end, b]], 'step': step}]}


def cut(L, mode, n, t): return {**{k: v for k, v in L[mode]['scenes'][n].items()}, 'from': t}


SHOWCASE = dict(
    reel='reel-break-the-textbook', feed='video-break-the-textbook', music=dict(key=45, prog='drive', groove='house', lead=0, seed=77),
    opening=[('<span style="font-size:170px">Don’t read<br>the textbook.</span>', '#f3f1ea', '#17181a'), ('<span style="font-size:300px">Break<br>it.</span>', '#d92b1f', '#ffffff')],
    apps=[
        ('electrical-machines-course', dict(at='induction', fig='#b', **go('#c-T', 60, 150)), 'Stall<br>a motor.', 'Electrical machines: speed', ('#read|Speed',)),
        ('power-electronics', cut(power_electronics, 'feed', 0, 5.2), 'Cook<br>a neutral.', 'Power electronics: neutral current', ('css:[id="p20.1"] tr[data-q=N] td.now',)),
        ('power-engineering', cut(power_engineering, 'feed', 0, 5.9), 'Kill<br>a utility.', 'Power engineering: the other utility', (LOAD % 3, *AMPS)),
        ('circuit-analysis', dict(at='', fig='#fig1 svg.figB', zoom=1, **go('#f1R2', 20, 100)), 'Steal<br>the voltage.', 'Circuit analysis: volts on R₂', ('css:#fig1 .vt',)),
        ('substation-automation', cut(substation, 'reel', 0, 4.4), 'Jam<br>a breaker.', 'Substation automation: circuits', ('.read|Circuits lost', '(.*)', ' lost')),
        ('switching-power-supplies', cut(switching, 'reel', 0, 3.7), 'Short<br>a supply.', 'Switching supplies: fault current', ('css:#shoot tr[data-k=Ish] td.now',)),
        ('maxwells-equations', {**maxwell['reel']['scenes'][1], **go('#shield-m', 0, 900)}, 'Bend<br>a field.', 'Maxwell’s equations: field inside', ('article .reads|Field in the hollow',)),
        ('linear-position-sensors', dict(at='', fig='#hero', **go('#hs', 95, 12, .1)), 'Time<br>a twist.', 'Position sensors: magnet at', ('css:#hp',)),
        ('predictive-control', cut(predictive, 'feed', 0, 3.4), 'Delay<br>a controller.', 'Predictive control: error', ('#p6|RMS tracking',)),
        ('resonant-converters', {**resonant['reel']['scenes'][0], **go('#tank-f', 700, 1272)}, 'Ring<br>a coil.', 'Resonant converters: coil voltage', ('.read|Coil voltage',)),
        ('signals-and-systems', dict(at='', fig='#figA svg.figA', **go('#a-speed', .2, 1, .05)), 'Crank out<br>a wave.', 'Signals and systems: speed', ('css:#a-speed-o',)),
    ],
    end=dict(bg='#d92b1f', ink='#ffffff', name='11 free lessons.<br>Break them all.', pitch='Built for engineers, techs and students. They run in your browser and work offline.'))
