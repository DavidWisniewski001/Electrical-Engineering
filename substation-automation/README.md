# Substation automation, one problem at a time

An interactive lesson on substation automation systems that covers all 19 chapters of a standard textbook. Each chapter starts with a drawn piece of a substation. Guess what will happen, move a control, and watch the breakers, cables, clocks and files respond. The theory comes after, as the explanation.

<p>
<img src="preview-switchyard.png" width="48%" alt="A double busbar switchyard where one jammed breaker makes a line fault take out two circuits">
<img src="preview-interlocking.png" width="48%" alt="A feeder bay with breaker, disconnector and earthing switch, and a bay controller that releases a command">
</p>

<p>
<a href="promo/facebook-reel-one-jammed-breaker.mp4"><img src="promo/preview-reel-one-jammed-breaker.gif" width="38%" alt="Moving preview: a jammed breaker costs two circuits, 42 copper cables become six fibre ones, and a hub fails"></a>
<a href="promo/facebook-video-close-in-step.mp4"><img src="promo/preview-video-close-in-step.gif" width="55%" alt="Moving preview: two live systems come into step and the breaker is allowed to close"></a>
</p>

Full videos: [one jammed breaker, 30 seconds](promo/facebook-reel-one-jammed-breaker.mp4) and [close in step, 21 seconds](promo/facebook-video-close-in-step.mp4). Both have music.

Pictures and a post to share are in the [promo folder](promo).

## Use it

Download [substation-automation.html](substation-automation.html) and open it in a browser. It is one file and works offline, on a phone too. You need basic algebra.

Pick English, Spanish, Portuguese or Tagalog at the top of the page. The lesson remembers your choice. The Tagalog version keeps engineering terms such as breaker, disconnector and voltage in English. The translations have not been reviewed by a native-speaking engineer yet, so corrections are welcome.

Each problem has a prediction, controls, a table of results compared with the starting values, the theory, a solution worked with your own numbers, and one more question. Most also have a plot.

## Problems

The book has no exercises and one worked calculation, in Chapter 11. The other 21 problems were written for this lesson from facts on the pages listed. Each page of the lesson says which values come from the book and which were chosen.

| Chapter | Subject | Problem | Pages | Checked against the book |
|---|---|---|---|---|
| 1 | How substation automation evolved | How much cable does the trench have to hold? | 1–6 | Own model, no book answer |
| 2 | What the system does | Who is allowed to open this breaker? | 13–17 | Own model, no book answer |
| 3 | What IEC 61850 changes | Which IEC 61850 service should carry this message? | 19–26 | Own model, no book answer |
| 4 | The switchyard | Which circuits go dark when this fault clears? | 29–46 | Statements on page 42 |
| 5 | The bay level | Will the switching transient reach the bay controller? | 49–63 | Own model, no book answer |
| 6 | The station level | Did the relay trip before the breaker opened? | 65–77 | Own model, no book answer |
| 7 | System functions | Would the bay controller release this command? | 79–86, 116–117 | Own model, no book answer |
| 7 | System functions | Is it safe to close between two live systems? | 15, 82–83 | Table 7.1, all six rows |
| 7 | System functions | Which tap brings the voltage back? | 18, 84–85, 117 | Own model, no book answer |
| 8 | Inputs and outputs | How does the system know a disconnector is still moving? | 91–102, 193 | Table 8.2, all four contact types |
| 9 | System engineering | How many cards does this bay controller need? | 103–120, 207–210 | Own model, no book answer |
| 10 | Talking to the control centre | How old is the news at the control centre? | 123–129 | Own model, no book answer |
| 11 | System attributes | Does the system reach availability class A3? | 136–138 | Worked example in the book. Agrees, apart from an addition slip in the book |
| 11 | System attributes | Which network survives a cut fibre? | 132–135 | Own model, no book answer |
| 12 | Tests on components | Will the bay controller ride through a supply dip? | 141–144 | Own model, no book answer |
| 13 | Factory acceptance tests | Do any events get lost in the avalanche? | 145–153, 87 | Own model, no book answer |
| 14 | Commissioning | Is this trip circuit wired correctly? | 155–163, 82, 142 | Own model, no book answer |
| 15 | Training | Which training unlocks which job? | 165–173 | Own model, no book answer |
| 16 | Planning the project | What does a forgotten requirement cost? | 175–185 | Own model, no book answer |
| 17 | Quality | How many defects reach the operator? | 187–196 | Own model, no book answer |
| 18 | Engineering with IEC 61850 files | Can the tools build this substation from its files? | 197–202, 120 | Own model, no book answer |
| 19 | Future trends | How accurate must the clocks be to see power flow? | 203–206 | Own model, no book answer |

## Two errors in the book

- **Availability example, pages 137 and 138.** 132,596 + 292,688 is 425,284, not 427,284. The system mean time to failure becomes about 218,800 hours instead of 219,298. The result is still class A3.
- **Table 12.1, page 142.** The continuous and short-duration current ratings look swapped. Table 12.2 supports the other order. Check the standard before using either.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. The browser test needs Python with Playwright.

```
cd project
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/text.js` | The English text, except the labels drawn on the figures |
| `src/lang/` | The Spanish, Portuguese and Tagalog text, with the figure labels |
| `src/i18n.js` | Switches the language and falls back to English for anything missing |
| `src/models.js` | The calculations |
| `src/config.js` | Control ranges, number formats and plots |
| `src/figures.js`, `src/parts.js` | The figures, their labels and the parts they are built from |
| `src/app.js`, `src/style.css` | The page |
| `tests/` | `math.cjs` checks that all 19 chapters have a lesson, the book's values, and every model at the ends of its controls. `languages.cjs` checks that no translation is missing, and `same.json` lists the words that stay the same on purpose. `browser.py` moves every control at four screen widths in English and two in each other language |

## Limits

For learning only. Each problem states where its model stops being valid. Don't use it to operate, test or design real high-voltage equipment. Follow your site rules, the equipment maker's instructions and the standards in force.

## Sources and third-party parts

Page numbers follow Evelio Padilla, *Substation Automation Systems: Design and Implementation* (Wiley, 2016). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The font is Hanken Grotesk, under the SIL Open Font License, in `project/fonts`.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher:

- E. Padilla, *Substation Automation Systems: Design and Implementation* (Wiley, 2016): [Wiley](https://onlinelibrary.wiley.com/doi/book/10.1002/9781118987216)
