# CrashCode

Interview practice: short lessons with topic practice and mock papers, timed unseen papers, seen rounds with instant marking, a coding round, and a private room.

## Run it

Needs Node 22 or newer.

    npm install
    npm run build
    npm start

Restart the server after each build.

Open http://localhost:4173.

To use it on a phone on the same Wi-Fi, run `npm run phone` and open the address it prints. Anyone on that network can then open the app, but not the private room.

## Private room

Open **Private** on this computer and choose a passcode. Only a salted hash is saved, in `data/passcode.json`. Five wrong tries cause a one-minute wait. To reset a forgotten passcode, stop the server, delete that file and start again. If you host the app, set `CRASHCODE_PASSCODE` on the server instead.

The passcode is checked on the server, so locked questions never reach the browser. Anyone who can open this folder can still read `server/bank/private.js`, so do not share the folder.

## Host it online

`npm run build:pages` makes a version that runs fully in the browser, with no server. Answers to the public rounds are inside that build, so a determined visitor could find them.

- **Vercel:** import the repository. `vercel.json` holds the settings, and every push to `main` publishes.
- **GitHub Pages:** set Settings > Pages > Source to GitHub Actions, then run "Publish to GitHub Pages" from the Actions tab.

The private questions (`server/bank/private.js`) are ignored by Git. To add them to the site, run `npm run seal`, choose a long passphrase, and commit `public/private.sealed.json`. That file is encrypted, but anyone can download it and try guesses, so the passphrase must be hard to guess.

## Study page

Lessons are in `src/lessons.js` and `src/lessons-more.js`. Each one names the topics its practice button uses, and `npm test` checks that those topics have questions. The two fixed mock papers are in `server/bank/guide.js`.

## Question bank

`server/bank/question-bank.json` holds 1,050 questions that are not ours to publish, so Git ignores it. The site ships an encrypted copy, `public/bank.sealed.json`, which opens on the Study page with a code. After changing the bank, run `npm run seal:bank`. It makes a new code and saves it in `data/bank-code.txt`.

## Add questions

Each file in `server/bank/` is a list of rows: level (`b`, `i`, `a`), topic, question, correct answer, three wrong answers, explanation. Add new rows at the end, because saved results refer to questions by position. Coding problems are in `src/problems.js`. Puzzles with changing numbers are in `server/generators.js`.

Run `npm test` after any change. The coding problem tests also need Python.

## Work on it

Run `npm start` and `npm run dev` in two terminals, then open the address Vite prints.
