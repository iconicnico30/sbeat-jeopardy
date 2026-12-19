# SBEAT Day Jeopardy

A Jeopardy game built with Laravel. No accounts and no database: the host opens the page, loads questions from an Excel file, and plays. The board, teams and scores are saved in the browser, so a refresh does not lose the game.

## How the host uses it

1. Open the site. An example board is ready to play.
2. Click **Setup**, then **Download template**.
3. Fill in the **Questions** sheet (one row per square) and, if you like, the **Settings** sheet (title, timer, team names, Final Jeopardy). Save the file.
4. Back in **Setup**, click **Import Excel file**. A new game starts with your questions.

Other things in Setup: **Download example** (a filled workbook), **Save current board to Excel** (edit a board you built on screen), **Edit questions** (change questions in the page), teams (1 to 8), timer length, random Daily Doubles.

### Excel format

**Questions sheet**

| Category | Points | Question | Answer | Daily Double |
|---|---|---|---|---|
| Science | 100 | This planet is known as the Red Planet. | Mars | |

- Rows with the same Category become one column. Up to 8 categories, up to 10 squares each.
- Categories can have different point values.
- A row with no Question is an empty square.
- Type `Yes` in Daily Double to fix a Daily Double. If no row says Yes, the game places random ones (count set in Settings).

**Settings sheet**: Game title, Seconds per question (0 = no timer), Daily doubles, Final category / clue / answer / seconds, Team 1 to Team 8. Keep the labels in column A unchanged.

### During the game

- Click a square to open the clue. The timer starts. **Reveal answer** shows the answer.
- **Correct** adds the points and gives that team control. **Wrong** subtracts them and lets the other teams try. **No one got it** closes the square.
- Daily Double: choose the team and wager first. Only that team answers.
- Scores can be edited directly in the scoreboard, or nudged with the + and - buttons.
- When the board is cleared, **Final Jeopardy** pulses. Teams with a positive score wager, then the clue, answer and right/wrong marking follow, ending with a winner screen.
- **Fullscreen** is for projectors.

## Run locally

Requires PHP 8.2+ with the `zip`, `gd` and `mbstring` extensions, and Composer.

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan serve
```

Open http://localhost:8000. Run the tests with `php artisan test`.

## Run with Docker

```bash
docker build -t sbeat-jeopardy .
docker run --rm -p 8080:10000 -e APP_KEY="$(php artisan key:generate --show)" sbeat-jeopardy
```

Open http://localhost:8080. The container listens on the `PORT` environment variable (default 10000), which is what Render sets.

If you do not have PHP locally, make a key with:
`echo "base64:$(openssl rand -base64 32)"`

## Deploy on Render

1. Push this folder to a GitHub repository.
2. In Render choose **New > Blueprint** and select the repository. It reads `render.yaml`.
   (Or **New > Web Service**, runtime **Docker**, and add the environment variables below.)
3. When asked for `APP_KEY`, paste a key made with `php artisan key:generate --show`.
4. Deploy. The health check is `/up`.

Environment variables: `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY`, `SESSION_DRIVER=cookie`, `CACHE_STORE=file`, `QUEUE_CONNECTION=sync`, `LOG_CHANNEL=stderr`.

Notes for event day:

- The free Render plan sleeps after inactivity and takes about a minute to wake. Open the site a few minutes before the event.
- Game data lives in the browser of the device running the game, not on the server. Use one laptop for the host screen and keep the same browser. Importing the Excel file again on another device recreates the board.
- `composer.lock` is not included. Run `composer install` once locally and commit the lock file so builds are repeatable.
