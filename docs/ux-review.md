# Website usability review

The hardest part was often getting to an activity. Once there, the student could read the answers, the board worked without a phone and the reader found the English meaning straight away.

## How we checked

Six **simulated people** tried the HTTPS test site, each with a separate browser session and no access to the code, docs, task description or other reports. They received a role and goals. These were Chromium screens with touch emulation or a laptop viewport. They are useful for finding obstacles. They cannot tell us how often real users will encounter them.

I wrote down my own observations before reading the six reports. I used a 360 × 640 screen, the full tour, large Arabic, morning reading, a recitation, prayer steps, Names, tajweed practice, daily quiz, books and class paths. I also tried incomplete codes, played a five-question student session and checked the editor separately. The first pass spanned the builder rollout. Both teachers used the new builder release. The old editor is documented separately below.

## Ranked causes

| Rank | Cause and reach in round one | Evidence | Change |
|---|---|---|---|
| 1 | The labels gave people too little to go on. Five of six guessed or nearly chose the wrong area. | Both. The two teachers and pupil saw a generic Quiz and a code-only description of Class quiz. The new Muslim looked for lessons under Prayer. The learner looked under Quran. | Start with the existing six learning tiles. Each can open its destination directly. Distinguish Solo quiz and Class quiz and mention the board. |
| 2 | A necessary next action could be covered. Two teachers saw overlap, one nearly stopped. The reader also lost reading space. | Both. I saw the footer cover My own quiz. The phone teacher had only a sliver of the button to continue past the private link. The reader scrolled to finish the meaning. | Fit the three question choices above the phone footer. Keep the link private, put the shared-device choice first and keep both ways forward visible. |
| 3 | People had to go through extra screens for a simple goal. Three distinct tasks suffered. | Both. Starting a new quiz took seven taps. Practice came after a long set of examples. Only the PDF tester asked for a direct save action. | Link to the new form from setup. Keep practice at the end and offer it near the top too. Add Save PDF beside Open PDF. |
| 4 | People had too little feedback to recover. One pupil needed a fresh browser. Two other testers reported a blank wait. | The pupil alone reported being stuck in the old room. I alone found that a short code silently returned focus. Both the teacher and learner saw blank states while loading. | Show the class number and a way to switch from the waiting screen. Explain incomplete codes by the input. Show progress while the tajweed guide loads. |
| 5 | Counts and buttons meant different things in different places. Three people paused or guessed. | Both. Morning changed from 29 readings to 2 duas. Only the teacher read the option count as a question number. Only the learner reported that a single-rule practice included similar rules. The reader saw Play and Pause at the same time. | Give chapter and reading totals together. Say “Up to 5”. Explain mixed practice. Mark the current ayah Replay and enlarge the controls. |

## First pass in the testers’ words

* **Phone teacher** — “I expected a pupil code.” The private editing link appeared instead. The teacher still got the five sums into class and knew which wrong answer needed another explanation.
* **Board teacher** — “I nearly chose the individual version to project instead.” Once the board started, the teacher could reveal answers or tap a choice. A tap also gave away the answer while pointing.
* **Pupil** — “I nearly started Today's five.” The pupil explored the age selector and scrolled down before finding the class card. An automated host failed to advance, so the pupil joined the phone teacher's test class with a different code. The switch exposed a recovery problem. The 136 seconds spent waiting for that host are a test issue.
* **Reader** — “I had to look twice to decide which button would stop it.” The reader liked the pronunciation and meaning together. Juz and Ruqyah were unfamiliar.
* **New Muslim** — “Slide six was the one I needed.” The learner tried the preparation checklist and washing steps, sampled the prayer sequence and found Ar-Raḥmān. The book opened, but the viewer's download arrow was hard to see.
* **Tajweed learner** — “I got 5/5 but wouldn’t trust myself to repeat it.” The learner guessed at unfamiliar terms including Qalqalah. The daily quiz result and answer list were clear.

## Second pass with new simulated testers

The same goals went to six fresh sessions. Times include thinking, tool and screenshot delays, browser waits and any class activity. Start points varied slightly. Taps exclude typing and usually exclude scrolling. The samples are small, the choices were free and the content varied. Compare the routes and the places people got stuck before comparing the stopwatches.

| Role and display | Score out of ten | Taps or clicks | Seconds | What changed |
|---|---|---|---|---|
| Phone teacher, 412 × 915 | 7 → 8 | 47 → 40 | 278 → 236 | Reached setup in two taps. Got the code without hunting for the continue button. One simulated pupil in the second class versus two in the first. Both teachers wanted to skip the intermediate leaders. |
| Board teacher, 1366 × 768 | 8 → 8 | 20 → 18 | 130 → 99 | Chose Class quiz immediately. Still paused at the pupil code. One fast reveal took a second click. |
| Pupil, 360 × 640 | 7 → 8 | 16 → 9 | 343 → 124 | Went directly to Class quiz. Finished five questions. The second run used one room throughout. Still wanted more time to read explanations. |
| Older reader, 360 × 640 | 7 → 7 | 11 → 14 | 92 → 122 | Recognised Replay and Pause. Chose Sleep, opened a second dua and tried zoom, while the first reader went directly to one morning dua. Both reached the ayah in three taps and played it in one. English sizing was hard to find. |
| New Muslim, 412 × 915 | 8 → 8 | 27 → 25 | 205 → 165 | Remembered where to find prayer lessons. Both sampled the steps and found a Name. The second learner chose Save PDF but could not tell where it went. |
| Tajweed learner, dark 360 × 640 | 7 → 8 | 32 → 29 | 176 → 137 | Reached the rule in two taps instead of five. Practice still scored 6 despite a perfect result. Both guessed unfamiliar rules. Daily quiz stayed at 9. |

### What we revisited

* The second teacher still spent four extra taps on rankings. Added a separate Next question choice after an answer. A separate phone check went straight to question two and then showed the leaders after question two. Space and the original route still work.
* The second learner could find practice, yet still guessed at the terms. Compare the rules now shows the site's existing descriptions for the four options before answering.
* The second new Muslim rated the book flow 6. Save PDF now points to the browser's Downloads without claiming that a transfer succeeded. In a separate hosted run all three files downloaded with PDF headers. Next stayed at the same height on all eight steps in an independent 360 × 640 test.
* The second reader wanted help enlarging English. Settings now explains how, with the same A− and A+ controls in both readers.

### Additional blind checks on the two lowest-rated activities

These are narrower tasks with fresh simulated testers. We kept them out of the six-person averages.

* A new learner rated practice **7/10**, up from 6 in both earlier sessions. From the lesson, practice took 14 taps and 60 seconds. Comparing rules helped identify a clue, but the descriptions pushed all the answers down. We then put each explanation inside its matching option. A separate 360 × 640 check confirmed opening, closing, answering and moving on.
* Another newcomer rated finding and saving the book **9/10**, up from 6 in round two. From Home this took three taps and 22 seconds. The tester found the Downloads hint. The full tour stayed at 7 and took eight taps and 66 seconds. The tester noticed that Next stayed put and still wanted simpler introductions to unfamiliar terms.

### Boundaries and follow-up

* The six scores averaged **7.3 → 7.8**. The clearest gain was finding class. The second pupil reached the join form in one tap instead of six. The initial host delay and changed room make total student times a poor measure of improvement. The second teacher used one pupil, and that teacher's score predates the new direct Next question option.
* Class timing still matters. A student wanted more time to read the explanation and less time waiting for scores. A board teacher had to repeat a fast reveal. The live room has an 800 ms guard against double presses. Try this in a real classroom before changing pacing or shortening that protection.
* Large text still leaves little room above the player on small phones. Both readers used one tap to start listening. Check this with an older reader before moving or combining controls. A more substantial layout change needs Ziyad's approval and a visual comparison.
* Keep the earlier font and content decisions. Ask Ziyad and a qualified reader before adding explanations of unfamiliar religious terms or changing the teaching sequence. No content edits are proposed here.
* Physical keyboards on phones, Safari, Android hardware, a real projector and the PowerPoint application still need human checks. PowerPoint files were tested structurally. Simulated touch does not reproduce the space taken up by a native keyboard. The isolated test browser allowed the cloud connection's certificate for this session. No site security setting was changed.

### Short verification list

1. Start a new quiz from teacher setup. Write two options in any order. Add three more, mark the last, move the tick and remove the marked choice. Check the prompt, reselect, save and reopen. Try a five-option paste too.
2. Use in class. Keep the teacher link private. Try Later and check the setup before announcing the lobby code. Answer on a second phone. Try Next question once and Show the leaders once.
3. Try the first-visit Class quiz tile and submit only three digits. In the waiting room, check the displayed code and the option to join another class.
4. Open Morning and compare the count with Home. Use A+ for the meaning. Start recitation, pause in the player and check that Replay follows the current ayah.
5. Compare rules while practising, then try Save PDF and look in Downloads.

## Before and after

These 360 × 640 captures show the same tasks. The old editor and the final dua size controls were captured locally. The old editor used the previous code. The other captures came from the HTTPS test site.

| Task | Before | After |
|---|---|---|
| Mark the second choice correct | <img src="ux/builder-before.png" width="240" alt="Mark the second choice correct, before"> | <img src="ux/builder-after.png" width="240" alt="Mark the second choice correct, after"> |
| Find learning tools on a first visit | <img src="ux/tour-before.png" width="240" alt="Find learning tools on a first visit, before"> | <img src="ux/tour-after.png" width="240" alt="Find learning tools on a first visit, after"> |
| Start a new class quiz | <img src="ux/teacher-before.png" width="240" alt="Start a new class quiz, before"> | <img src="ux/teacher-after.png" width="240" alt="Start a new class quiz, after"> |
| Submit an incomplete class code | <img src="ux/code-before.png" width="240" alt="Submit an incomplete class code, before"> | <img src="ux/code-after.png" width="240" alt="Submit an incomplete class code, after"> |
| Understand the morning total | <img src="ux/duas-before.png" width="240" alt="Understand the morning total, before"> | <img src="ux/duas-after.png" width="240" alt="Understand the morning total, after"> |
| Recognise replay and pause | <img src="ux/recitation-before.png" width="240" alt="Recognise replay and pause, before"> | <img src="ux/recitation-after.png" width="240" alt="Recognise replay and pause, after"> |
| Save a PDF | <img src="ux/books-before.png" width="240" alt="Save a PDF, before"> | <img src="ux/books-after.png" width="240" alt="Save a PDF, after"> |
| Recognise the dua size controls | <img src="ux/size-before.png" width="240" alt="Dua with zoom symbols"> | <img src="ux/size-after.png" width="240" alt="Dua with A minus and A plus"> |
