# Allora: source

The source of the Italian exam simulator: CILS, CELI and PLIDA, levels A1 to B2. CILS A2 is the original app, with its own screens; every other exam and level is drawn from one table. It builds into `../cils-app/`, which GitHub Pages serves, and which the Android and iOS apps in `../cils-mobile/` wrap.

```
src/main.js        entry: loads the styles, then the app
src/shell/         the Immersione frame: tab bar, photo headers, the Oggi, Prove and Parole screens
src/app.js         every other screen and all the logic (recovered code, see below)
src/exams/         which exams and levels exist (catalog.js), the picker, and what has been done
src/data/*.json    every content table: flashcards, exercises, dialogues, tests, regions
src/data/level-*.json   the exercises for A1, A2, B1 and B2, shared by every exam at that level
src/styles/        app.css (original styles) and immersione.css (the new look, loaded on top)
../cils-app/img    photos, and ../cils-app/italy-regions.geojson (kept there only, not copied)
```

## Commands

```
npm install
npm run dev        live preview at http://127.0.0.1:5180/PM-Side-Projects/cils-app/
npm run build      writes the site into ../cils-app/
npm run lint       catches names that do not exist
```

After a build, run `npm run sync` in `../cils-mobile/` so the Android and iOS apps get the same change.

## Exams and levels

`src/exams/catalog.js` lists each exam, its levels, and for each level its papers and pass rule. The picker, the Prove tab and the practice screens are drawn from it, so a new exam or level is a new entry there and needs no new screen.

A paper names the `skill` it draws from (`ascolto`, `lettura`, `strutture`, `scrittura`, `orale`). The exercises for that skill come from the level's bank, `src/data/level-<level>.json`, through `src/screens/LevelPractice.jsx`. To add an exercise, add an entry to the bank; `npm test` checks that every bank is complete. The texts are original, written to each exam's published format; do not copy past papers into them.

Only state a number of tasks, a duration, a word count or a pass mark in the catalog when the exam body's own specification gives it.

The choice is saved as `exam_choice`; finished exercises as `lv_done`. CILS A2 is marked `legacy: true` and keeps the original Oggi, Prove and Progressi screens and their storage.

## Costruisci

`src/data/costruisci.json` is Parole's sentence builder, in three stages: Parole (pick the right word), Frasi (build a phrase from tiles, one tile is a trap) and Frasi intere, which asks for a sentence with one support less at each level: A1 builds it from tiles and then chooses it at another time or for another person (the choice is one sentence with a gap), A2 builds it and then types it at another time, B1 types it from the English, B2 says it (typed where the phone cannot hear). There is no picker: the exam chosen at the start picks the situations (five per exam, including the exam sign-up, the dentist and the heating repair), the level sets the length, and every phrase and sentence carries its tenses, so `GRAMMAR` in `src/exams/costruisci.js` keeps each exam to the tenses its own syllabus lists (CILS «Contenuti», CVCL's «competenze richieste» for CELI, PLIDA's Sillabo and Quaderni delle specifiche); a form an exam only asks you to recognise (vorrei at CILS A1, the passive at CILS and PLIDA B2) comes as a choice. Each round mixes tenses, and every answer names its tense, in the colours of Frasi · Tempi. `src/exams/costruisci.js` builds the rounds and checks typed and spoken answers on the phone (accents forgiven, with the fix shown); `npm test` checks every phrase and sentence against its tiles, tenses and answers, that no exam is asked for a tense outside its list, and that rounds stay full and mixed. A stage's last score is saved in `lv_done` as `cos-<exam>-<level>-<stage>`.

## Writing a screen in the Immersione design

New and rewritten screens live in `src/screens/`, one file each. `ListeningPractice.jsx` is the reference.

- **A list** is `ul.im-rows` of `button.im-row` (photo thumbnail, title, one line of detail).
- **One exercise** is a `<TaskScreen>`: full screen, a photo with the title on it, the exercise in the sheet below, the main action in the `footer`. It closes with the back button.
- **Controls** come from `src/styles/screens.css`: `.im-btn primary|secondary`, `.im-option` (with `chosen`, `correct`, `wrong`), `.im-pills`, `.im-linkbtn`, `.im-note`, `.im-overline`.
- **Photos** are `${import.meta.env.BASE_URL}img/scenes/<name>.webp` (bagno, bar, biblioteca, camera, classe, cucina, dolci, medico, parco, pasta, persona, pizza, salumeria, soggiorno, stazione, strada, sugo, supermercato, ufficio) and `img/regions/<name>.webp`.
- **Logic** is imported from `../app.js`, which exports every recovered function under its short name: `import { At as recordAttempt } from '../app.js'`. Content comes from `src/data/`.
- **Rules:** no emoji (icons are in `src/shell/icons.jsx`), real `button` and `input` elements, touch targets of 44px or more, text contrast of 4.5:1 or more, and the same storage keys and scoring as the code being replaced.

## Where this code came from

The original source was lost; only the published build survived. In November 2026 this project was rebuilt from that build: library code became normal imports, every content table moved to `src/data/`, and the rest was reformatted. `src/app.js` therefore still uses the short names a minifier chose. It behaves exactly like the build it came from. Rename things as you work on them.

To add or fix content (a flashcard, an exercise, a dialogue), edit the matching file in `src/data/` and rebuild.

## Lezioni di grammatica

`src/data/lessons.json` holds Grammatica's step-by-step lessons (preposizioni articolate, every tense, the pronouns) and Basi's Prezzi lesson, drawn by `src/screens/Lesson.jsx`. Each card teaches one idea, most with a picture (a timeline, a door for ho or sono, an agreement chart, a price tag, coins, a till receipt), and every card is followed by one question on it («Prova»); a short check of up to five questions closes the lesson. `stepsFor` in `src/exams/lessons.js` builds the steps for an exam and level and shuffles the answers once. Cards, table rows and questions carry the first `level` they are for, and examples and questions tied to a situation (`sit`, as in `costruisci.json`) show only for the exams that practise it, so every exam and level sees its own. Every question has an Italian reason (`why`) and its English (`whyEn`, shown with EN). The dots above a lesson are its steps: any step already seen opens again, read-only, and «Riprendi» goes back to where you were. `src/data/grammar-map.js` points a row at a lesson with `lesson` (and `from`), and a row with a higher `level` waits, faded. `npm test` checks every mark, colour, situation and question, that every card has its question, and that each exam at each level gets cards and at least two questions per lesson.

A grammar exercise set (`src/screens/GrammarExercises.jsx`) works the same way: one question at a time, dots to go back read-only, and a result that lists the questions to look at again, each opening read-only with your pick and the right answer.

## Attempts

Every exercise saves its attempts in `lv_done` under one id: `lesson-<id>`, `set-<set id>`, `cos-<exam>-<level>-<stage>`, `numeri-<kind>-ascolta|leggi`, `numeri-parla`, and each exam exercise's own id. `src/exams/tries.js` keeps the last ten. Rings, progress lines and «Fatto» show the best attempt since the last «Ricomincia da capo» (the `since` date); the chip at the top of an exercise opens all of them. `npm test` checks the store.

## Fitting a phone

No exercise screen scrolls. `src/shell/fit.js` (`useFit`) lets a card, a question or a result list give way one step at a time (classes `fit-1`… or `gr-fit-1`…, styled in `lessons.css` and `round6.css`) until it fits, and a result list drops rows down to three (the dots reach the rest). Check changed screens at 390×844 and 360×740, with EN on and off.
