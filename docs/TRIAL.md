# Running the 15 minute trial

For the person running it. Five students, one at a time. Each is 18 or older, takes a first algebra course and uses a chatbot for homework. You need one phone or laptop and a notes app. Nobody signs in.

**Open this for each student:** https://anudeepb.tech/hackathon/constructed?trial

1. **Say:** "This is about how people read worked algebra. It takes about 15 minutes, you can stop any time, and I won't write down your name. Please read the screen and start if you're happy to."
2. **Hand over the device. Then watch and say nothing.** Don't say that some solutions are wrong, and don't help with the algebra. If they ask, say "do what you'd do at home".
3. **When the two big numbers show,** they tap one answer: when they first thought some were wrong.
4. **Tap "Copy the result" and paste it into your notes.** It is one line of counts. Do this before you tap "Next student", because that clears it.
5. **Say:** "The first five hid some wrong solutions without telling you. That was the test. Do you have any questions, or do you want me to delete your line?" If they do, delete it.

Don't write down names, ages, classes or grades. The page sends nothing and forgets the sitting when you tap "Next student" or close the tab.

**After five students,** put the five lines in a file and run `npm run trial -- results.txt`. It adds them up and applies two rules that were set before anyone sat down:

- **Stop** if they said "I could do this" to one in five or fewer of the wrong solutions in part one. Then there is no problem here to fix.
- **Change the third button** if 3 or more say it gave the game away.

Five students can stop the plan. They can't show that Looks Right works. That takes the [class test with 60](../README.md#how-i-will-test-it-with-students). Post the counts whatever they are.
