# Power Engineering

An interactive lesson that follows electric power from a spinning magnet to a wall outlet, then opens up the equipment along the way. Tap a numbered part, move a slider, and watch the voltage and current respond.

<p>
<a href="promo/facebook-reel-from-the-plant-to-your-outlet.mp4"><img src="promo/preview-reel-from-the-plant-to-your-outlet.gif" width="38%" alt="Moving preview: power runs from a plant to a house, three transformers are rewired, and a generator leans ahead of the grid"></a>
<a href="promo/facebook-video-lose-a-utility.mp4"><img src="promo/preview-video-lose-a-utility.gif" width="55%" alt="Moving preview: a switchboard loses one utility, then the other, and its generator takes over"></a>
</p>

Full videos: [from the plant to your outlet, 28 seconds](promo/facebook-reel-from-the-plant-to-your-outlet.mp4) and [lose a utility, 33 seconds](promo/facebook-video-lose-a-utility.mp4). Both have music.

Pictures and a post to share are in the [promo folder](promo).

## Use it

Download [power-engineering.html](power-engineering.html) and open it in a browser. It is one file and works offline, apart from the Overpass font, which falls back to a system font. Progress in the machines chapters is saved in that browser only.

## Pages

| Page | What it covers |
|---|---|
| To your outlet | Three separate systems: power plant to house over AC, an underground supply with a pad-mounted transformer, and HVDC from offshore wind to a town |
| Substation | Ten pieces of equipment to recognize in labeled pictures, disconnect switches against breakers, and a safe switching order to try |
| AC or DC | One high-voltage DC link from grid to grid, both kinds of converter, three ways to build a link, undersea cables, and the distance where DC starts to pay |
| Transformers | How single transformers are wired into wye, delta and other banks, and the inside of a residential pad-mount with a switch, fuse and taps to work |
| Commercial | A 480Y/277 V building: pad-mount, switchboard, motors, lighting and controls |
| UL 891 switchboard | A main-tie-gen-tie-main board with breakers you can operate |
| Magnetics | Fields, cores, air gaps and the real transformer |
| Magnetics design | Sizing inductors and transformers |
| High frequency | Skin effect, core loss, planar magnetics and harmonics |
| Electrical machines | Eight machines on a test bench, with experiments, practice problems, quizzes and an exam |

The last page is a version of the [electrical machines course](../electrical-machines-course) in this repository, restyled to match the lesson. The two are separate copies, so a change to one doesn't reach the other.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later and nothing else.

```
cd project
node test.mjs
node build.mjs ../power-engineering.html
```

[SKILL.md](SKILL.md) lists what each file holds, how to make common changes, and the rules that keep the lesson right. It is also a Claude skill: this folder works as one.

## Limits

This is a teaching model. Ratings, distances and loads are example values, and the footer of each page says which. Don't size or wire real equipment from it.

## Sources and third-party parts

The magnetics pages follow the topics of W. G. Hurley and W. H. Wölfle, *Transformers and Inductors for Power Electronics* (Wiley, 2013). The machines page follows J. F. Gieras, *Electrical Machines: Fundamentals of Electromechanical Energy Conversion*. The words, drawings and calculations here are new, and neither book is included.

The Substation page is adapted from a study guide based on Aaron Danner’s videos on electricity distribution. Its three pictures were made with an image generator.

The AC or DC page is adapted from two guides: one to the video “If HVDC Is Better, Why Don’t We Use It Everywhere?” by LifeAda English, the other to “Everything about HVDC” by The Electric Brit. Its four pictures were made with an image generator. The page lists the sources its figures were checked against.

The drawing kit in `project/kit` and the checking tools in `project/tools` are under the MIT license, in the `LICENSE` file of each folder.

## Get the books

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the books. Please buy from the original publisher:

- W. G. Hurley and W. H. Wölfle, *Transformers and Inductors for Power Electronics* (Wiley, 2013): [Wiley](https://www.wiley.com/en-us/Transformers+and+Inductors+for+Power+Electronics:+Theory,+Design+and+Applications-p-9781119950578)
- J. F. Gieras, *Electrical Machines: Fundamentals of Electromechanical Energy Conversion* (CRC Press): [Routledge / CRC Press](https://www.routledge.com/Electrical-Machines-Fundamentals-of-Electromechanical-Energy-Conversion/Gieras/p/book/9780367736941)
