# Chillar

A free savings box challenge that fits your salary, in English and Hinglish.

- **Salary check:** enter income, spending and big one-off costs to see which daily step fits.
- **Any box, any day:** fill boxes in any order while coins drop into the jar.
- **"I have ₹X":** splits any amount into the biggest boxes that fit.
- **Change the step mid-way:** ₹2 until June, ₹3 from July. Filled boxes keep their amount.
- **Jar vs bank:** shows what is filled but not yet moved to your savings account, with an optional UPI link.
- **Looks:** Classic, Travel, Cricket, Gaming, Bollywood and Hollywood. All drawings are original.
- **Streak:** special coins at 7, 30 and 100 days. Two missed days a month are forgiven.
- **Lucky box, goal photo, share card, coin sounds, phone shake.**
- **Jodi jar:** two people join their counts by sending each other a link. There is no server, so updates travel only when a link is sent.
- **18 currencies:** a jar can be in rupees, dollars, euros, dirhams and more, down to one cent a day. Mid-market rates come from [Frankfurter](https://frankfurter.dev) when the currency screen opens (or for a pair jar in two currencies); amounts are never sent.
- **No pressure:** asks how your pocket is today (day off, smallest box, biggest box). In a tight month, take a break until the month ends or halve the step. Days off never break a streak.
- **Private:** no login, no server, no bank link. The jar stays in the browser. Umami counts visits, new jars, invites and chart downloads, without names, amounts or cookies. Take a backup from Settings.

Chillar only keeps count. It never holds or moves money, and it is not financial advice.

## Run it

```bash
npm start      # http://localhost:8000
npm test       # Node 20 or newer, no packages to install
```

## Put it online

1. Push this folder to the `main` branch of a GitHub repository.
2. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions**, pick the workflow and press **Run workflow** (only needed the first time).

After changing English words in `js/words.js`, run `npm run words` to copy them into `index.html`.

## Where things are

| File | What it does |
| --- | --- |
| `js/logic.js` | All the maths, with tests |
| `js/jar.js` | The glass jar and falling coins |
| `js/fun.js` | Looks, streak, goal, lucky box, share card, jodi, phone shake |
| `js/looks.js` | Scenes and coins for each look |
| `js/fx.js`, `js/sound.js` | Flying coins and clinks |
| `js/words.js` | Every word, in both languages |
| `js/app.js` | Connects the page to the rules |
| `365-days-saving-challenge/`, `salary-mein-kitna-bachaye/` | Guide pages for search |
| `sw.js` | Lets it open offline |

## Credits

Based on ideas and code from [365-Challenge](https://github.com/sidsharma1210/365-Challenge) by sidsharma1210 (MIT). Rebuilt by [2Square Studio](https://2squarestudio.in). MIT licence, see `LICENSE`.

`python3 scripts/guides.py` writes the 100 day and no-pressure guide pages. Edit the text there, not in the HTML.
