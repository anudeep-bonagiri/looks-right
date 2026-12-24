# Design

World: What a student who studies with AI actually touches: a phone held in one hand late at night, an answer that arrives line by line in textbook math type, each line starting with an equals sign lined up under the last. The thumb that scrolls on once the last line looks tidy. The boxed final answer. The answers to odd-numbered exercises at the back of the book. The returned test with one line circled in red pen and "sign!" in the margin. The teacher's edition with the model response beside the student page (AlgebraByExample shows the two side by side, with the example labelled correct or incorrect). The check itself: put the number back into each line and see if both sides still match, which is what the SymPy script does 43 times. Sounds: a pencil point tapping down a page line by line, and the flat knock of a knuckle on a desk.

## Direction
The whole screen is one worked solution set as large as the screen allows in black-green textbook math type directly on a flat field of "correct" green, with no card, bubble or paper behind it, and each line is a separate heavy slab pinned at both ends. Part one looks calm and finished on purpose, with the question and three equal answer bars along the bottom edge and nothing red anywhere. At the reveal the same screen runs back through what you accepted, and the line that fails the check turns red, lets go of one pin and swings, with the characters that were missing lying on the floor of the screen.

## Signature
The rewind and the pull. It uses the bank's real flags: which line is bad in each of the 6 planted items, and the fix for it.

Beat 1, alive on arrival: the green field is there at once. The problem sets first, then each line of the solution drops in from above, 140ms apart, lands with a 6px overshoot and settles in 220ms, like slabs being set down. A block caret blinks once a second after the final answer. The question and the three bars rise from the bottom edge in 200ms. All of it is done inside 1.5 seconds so reading starts fast. Press any line with a thumb and it gives 3px and springs back. Every line does this the same way in part one, so nothing gives the game away.

Beat 2, the first touch: tap a bar. Your answer is set as a line of its own, full width, in italic ink: "I could have done this." It comes up from the bottom with weight and shoves the whole solution off the top edge in 420ms, the stack squeezing 8px and releasing. The next solution drops in. All three answers get the same treatment and the same size, because a more satisfying accept would bend the number the product exists to measure. That is also why the reveal waits for the fifth answer and not the first.

Beat 3, the payoff: after the fifth answer the screen holds still for 600ms. Then the whole log runs back down on its own, five solutions flying past in 1.1 seconds like a blind let go, and stops hard with a 10px bounce on the first planted one. The bad line turns red, its right pin lets go and it swings down on its left end, a damped pendulum that takes about 1.6 seconds to hang still. The characters that differ between the bad line and its fix drop out, bounce twice and lie on the bottom edge. In the demo item that is one minus sign. Right under the hanging line sits your own sentence, untouched. The reveal sentence the build already writes sets across the top. Drag the fallen piece back into the gap, or tap the line, and it swings level, turns ink and the fix is seated. If the visitor accepted no wrong ones, the same rewind stops on the planted items and the built sentence says so.

Part two is the same machine with the hand in charge: tap or pull a line. A bad line comes off its pin and swings red. A sound line stretches 12px, snaps back with a knock and counts as a right one doubted. "All correct" sends a knock down every line 90ms apart, and if one was bad it drops then.

The screenshot: the result screen sets the two numbers from this sitting as two huge lines, wrong ones accepted and right ones doubted, with every line the visitor missed lying in a red heap along the bottom. Tilt is optional and only moves the heap. Sound is a pencil tap per landing line and a desk knock, off until tapped, with a visible switch in the corner.

## Mascot
The minus sign. A short red bar with no face, taken from the demo item where a minus is dropped at line three. It is absent for all of part one. At the reveal it falls out of the line, bounces twice and lies on the bottom edge. Pick it up with a thumb and put it back and the line straightens. On the result screen it lies on top of the heap. It only appears for items whose slip in bank.json really is a dropped sign. For the other slips the fallen characters do the same job, and nothing gets eyes or a voice.

## Hook
Looks right. Could you have done it yourself?

Five worked algebra solutions. Answer each one and move on.

Also offered: 16 solutions. 43 lines. A script checked every one. (For the check report page and the README. It comes from npm run check.) | Six of these sixteen solutions are wrong on purpose. (For the write-up and the video only. It never appears before the reveal.)

## Tokens
- Paper #9BE3BC flat green, the colour of a right answer, fills the screen in every state
- Ink #0E2A1D black-green for all type. The three bars are solid ink with green lettering.
- Accent #E0241B red-pen red. Its one job: A line that fails the check, and the characters that fell out of it. Nothing else is ever red: not buttons, not the visitor's own mistakes, not the wordmark.
- Display type: STIX Two Text (@fontsource-variable/stix-two-text, 400 to 700 with italic). Weight 600 for the solution lines and the result numbers, italic 500 for the visitor's own sentence. It is a textbook math face, which is where the false authority comes from. Use the real minus sign U+2212 so the dropped one has proper width. The fontsource listing confirms the family and weights; the npm page would not open, so confirm the package name on install.
- Text type: Libre Franklin (@fontsource-variable/libre-franklin), weight 700 for the bar lettering, 500 for the counter, the sound switch and the check report.

## First screen
Phone: green edge to edge. Biggest thing is the worked solution, one item from the bank, each line scaled so the widest line spans the screen width less a thumb's margin. That fills the top two thirds and fixes the empty first screen. Under it, the question in the same face one size down: "Looks right. Could you have done it yourself?" Then the three built answer bars stacked full width in the bottom third, in thumb reach, identical in size and weight: "I could have done this", "Not yet", "Something does not add up". Smallest things: "1 of 5" in the top right, the sound switch in the top left. No nav, no intro, no login, no scrolling.

Laptop: the same scene, not a split layout. One centred column, lines up to about 9% of the window height each, green running to every edge. The three bars sit side by side across the full bottom edge as equal thirds, and keys 1, 2 and 3 press them. The counter and sound switch stay in the top corners.

No judging line covers design by name. This serves the 25% for quality of prototype (it opens straight into round one and fills a phone) and the 25% for originality (the trust measure becomes something you see fall).

## Avoid
- Ticks, 'verified' marks or any red in part one. They either claim a check or warn the visitor, and both spoil the measurement.
- Making the accept bar bigger, brighter or more fun than the other two. All three answers get the same size and the same motion.
- Chat bubbles, avatars, sparkle icons or anything that reads as a chatbot skin. The solution sits bare on the green.
- A sheet, card or panel behind the solution, and chalk or handwriting fonts. The type is the object.
- Printing 52.1% or any study figure on screen until it is matched to its source. The abstract I opened says 52% and 39%.

## References (study, never copy)
- [AlgebraByExample, the format page (SERP Institute)](https://www.serpinstitute.org/algebra-by-example/format). Take: The student view and the teacher's response are the same page in two states, and you slide between them. Our reveal should be the same solution the visitor already accepted, changed in place, not a new screen about it. Leave: Worksheet boxes, the printed label saying 'incorrect' before you read, and the school clip-art look. Our part one must not say anything is wrong.
- [Kabir, Udo-Imeh, Kou, Zhang: Is Stack Overflow Obsolete? (the abstract)](https://arxiv.org/abs/2308.02312). Take: It reports a pair: how often the answers were wrong and how often people missed it. Our result screen sets the visitor's own pair the same way, two numbers side by side with the count they came from. Leave: The paper look. Also a caution: the abstract I opened says 52% and 39%. The project notes say 52.1%. Match the figure to its exact source before it goes on any screen.
- [Nicky Case, The Evolution of Trust](https://ncase.me/trust/). Take: It makes you choose before it explains, then answers by quoting your choice back at you. I read the game's script text, since the live page loads by script. Our reveal keeps the visitor's own sentence on screen under the wrong solution. Leave: Cartoon characters with faces, chapter slides, and a play button before anything happens. We open straight into round one.
- [Bartosz Ciechanowski, Mechanical Watch](https://ciechanow.ski/mechanical-watch/). Take: Parts have consequences when you let go: the wound spring snaps back, the weight swings under gravity. One colour marks one kind of part all the way down. Our sound lines spring back, our bad line swings, and red means one thing. Leave: The long article, the sliders, the grey 3D render style. We have one column of type and three bars.
- [matter-js chains example (source)](https://github.com/liabru/matter-js/blob/master/examples/chains.js). Take: A body pinned to a fixed point by a constraint at stiffness 0.5 hangs and swings believably, and a pointer constraint at 0.2 gives a soft pull. That is the whole recipe for a line of type that hangs on one pin. Leave: The default wireframe render and the 31 bodies. We need at most six bodies on screen, drawn as real text. The source only shows mouse handling, so test touch on a phone before trusting it.

Pictures of them: 1-algebrabyexample-the-format-pa-a.jpg, 1-algebrabyexample-the-format-pa-b.jpg, 2-kabir-udo-imeh-kou-zhang-is-st-a.jpg, 2-kabir-udo-imeh-kou-zhang-is-st-b.jpg, 3-nicky-case-the-evolution-of-tr-a.jpg, 3-nicky-case-the-evolution-of-tr-b.jpg, 4-bartosz-ciechanowski-mechanica-a.jpg, 4-bartosz-ciechanowski-mechanica-b.jpg, 5-matter-js-chains-example-sourc-a.jpg, 5-matter-js-chains-example-sourc-b.jpg
