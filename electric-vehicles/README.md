# Electric vehicles in ten problems

An interactive lesson on what decides how far, how fast and how steep an electric vehicle can go. It takes ten problems from a 2003 textbook, from a battery that shrinks when you hurry it to a battery that does nothing but push air. Guess what will happen, move a slider, and watch the parts of the drawn machine respond. The theory comes after, as the explanation.

<p>
<img src="preview-motor.png" width="48%" alt="A brushed DC motor on a test bed held at its current limit, with a table and a torque graph compared with the book's settings">
<img src="preview-hill.png" width="48%" alt="A small car on a tilting ramp with arrows for the push at the wheels, the hill and the air drag">
</p>

## Use it

Download [electric-vehicles.html](electric-vehicles.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra.

Each problem has a prediction, controls set to the book's values, a comparison with those values, a plot, the theory, a solution worked with your own numbers and one more question.

Battery and fuel cell figures are the book's, from 2003. The lesson labels them that way. They are not current values.

## Problems

| Problem | Idea | Where in the book |
|---|---|---|
| The one-hour battery | Capacity and the Peukert effect | Sections 2.11.3 and 2.11.5, pages 57 to 58 and 64 to 65 |
| Five kilowatts from a lead acid pack | Internal resistance, constant power | Section 2.11.4, pages 61 to 63 |
| How heavy is 180 km? | Specific energy and battery types | Section 2.11.6, pages 66 to 67 |
| The cell that falls behind | Charging and charge equalisation | Section 2.8.2, pages 49 to 50 |
| A voltmeter that reads efficiency | Fuel cells and hydrogen use | Sections 4.3.2 and 7.4.5, pages 92 to 94 and 210 to 211 |
| A motor at the moment of starting | Back EMF, torque, current limit | Section 6.1.2, pages 145 to 147, and page 151 |
| Why the EV1 needed 100 kW | Rolling, drag and hill forces | Section 7.2, pages 184 to 187, and Section 8.5, page 224 |
| One gear for a scooter | Gearing and acceleration | Section 7.3.2, pages 189 to 193 |
| What braking gives back | Regenerative braking and range | Section 7.4.2, pages 201 to 206, and Appendices 2, 3 and 5 |
| The battery that only pushes air | Drag as a design choice | Section 8.2.1, pages 213 to 216 |

The prediction and check questions are added. So are the number of cells in the fuel cell stack, the waste heat and the water it makes, and the braking energy per test cycle.

Chapters 1 (history and types), 3 (solar, flywheels, capacitors, supply rails), 5 (hydrogen supply), 9 (heating and controls), 10 (environment) and 11 (case studies) are not covered. Hybrids, inverters and brushless motors are only mentioned.

## Where the book's numbers disagree

The lesson explains most of these where they come up.

- **Page 66** works out that the battery must supply 62.8 kWh, then divides 44 kWh to get the masses. It prints 1,257, 733, 511 and 191 kg. With the 70% efficiency included they are 1,796, 1,048, 731 and 273 kg. Its 44 kWh also rests on 40 kWh per kilogram for diesel, where about 12 is usual.
- **Table 2.11, page 67** is described as assuming 70% drive efficiency, but its masses match 30 kW with no loss: 75 km at 100 km/h takes 22.5 kWh, which is 750 kg at 30 Wh/kg. They are only right if the 30 kW is already measured at the battery.
- **Table 2.9, page 49** has losses that are not quite in proportion. The model differs by about 3 points at most and has cell B fail on the same trip.
- **Page 95** calls cell voltages of 0.65 to 0.70 V about 50% efficient. Divided by the book's 1.48 V, they come to 44 to 47%.
- **Page 151** uses a copper loss constant of 0.8. Table 7.2 and the listings in Appendices 5 and 7 use 1.5 for the same type of motor. The motor's own resistance gives 0.86. The motor problem uses 0.8. The range problem uses 1.5, as the book's listing does.
- **Page 193** quotes the maker's 3.2 s for 10 m. The model takes 3.6 s, as the book's own graph does.
- **Pages 194 to 195** say the GM EV1 reaches 96 km/h in just under 9 s. The equations give 9.1 s.
- **Pages 194 and 211** give the EV1's mass as 1,400 kg and 1,350 kg.
- **Page 210** gives 2.21 × 10⁻⁸ kg/s of hydrogen for each watt. The listing on page 290 uses 2.1 × 10⁻⁸.
- **Page 214** gives 664 W for a teardrop body at 100 km/h. Its formula gives 527 W.
- **Pages 215 to 216** put the battery mass for drag at about 400 kg in the text, but the graph reads about 435 kg. The model gives 399 kg at 35 Wh/kg, a figure the book does not state there.
- **Pages 224 to 225** say a 10° hill takes about 12 times the flat-road power for a 1,500 kg car, and about 8 times for 800 kg. The equations give 15.3 and 10.4, and so does the book's graph.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later, and nothing to install. The browser test uses installed Chrome, or set `CHROME` to the path of another Chromium browser.

```
cd project
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/problems.js` | Control ranges, and what links each model to its drawing and plot |
| `src/figures.js` | The drawings, each a function from numbers to SVG |
| `src/app.js`, `style.css` | The page, the controls and the plots |
| `tests/` | `book-values.mjs` checks the formulas against the book and sweeps every control. `browser.mjs` works every control in a real browser; add `phone` or `reduced` for a phone-size window or reduced motion |

## Limits

The models are the book's simple ones. Peukert's rule is poor at low currents, the battery model ignores temperature and age, and the fuel cell model does not link voltage to current. Drawings are not to scale between problems. The lesson is for learning. Traction batteries, high-voltage packs, chargers and hydrogen can injure or kill, and are work for qualified people.

## Credits

The problems come from *Electric Vehicle Technology Explained* by James Larminie and John Lowry (John Wiley & Sons, 2003), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the authors or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license).
