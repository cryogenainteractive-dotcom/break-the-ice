# Break the Ice

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

Six characters are frozen solid. You get five lines to melt each one. An AI judges how kind, personal and fresh every line is and says why, and the ice melts or thickens with your words.

- **Judge:** `openai/gpt-6-luna` through `gen.pollinations.ai`. It accepts quest credit, and a round costs well under a cent.
- **Sign-in:** players connect their own Pollinations account with `<polli-connect>` and pay from their own balance. The key stays in the browser tab.
- **Score:** the model only fills in marks. `rules.js` turns them into degrees, so a line that tries to order the judge around makes the ice thicker.
- **Ice:** one WebGL shader in `ice.js`. Sounds are synthesised in `sound.js`.
- **Pictures:** made with `microsoft/mai-image-2.7-flash` on Pollinations.

No build step and no server. Serve the folder with any static host, for example `npx serve`.

`client.json` tells the Pollinations sign-in page the name of the game. If you host a copy, change the addresses in it and in the `app-key` attribute in `index.html`.

Fonts: Climate Crisis and Familjen Grotesk, SIL Open Font License.
