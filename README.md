# Cinnamon

A lightweight, mobile-first, self-hosted recipe app for one household.

## Run with Docker

Set `ORIGIN` in `docker-compose.yml`, then `docker compose up -d`.
The first visit creates the admin account. Everything is stored in `./data`;
back up that folder. The app runs as user id 1000 and takes ownership of the
folder when it starts.

Keeping the screen awake while cooking and installing to the home screen
generally need HTTPS, for example through a reverse proxy.

## Telegram bot

1. Create a bot with @BotFather and paste its token under Household → Telegram (admin).
2. Each person taps **Connect my Telegram** there and sends the code to the bot.
3. Send the bot a YouTube Short or Instagram reel link. It replies with the saved recipe.

The bot only answers connected accounts. An OpenAI key lets it hear what is said
in the video; without one it reads the caption and pictures only. If Instagram
asks for a login, export your cookies in Netscape format to `data/cookies.txt`.

Outside Docker, install `yt-dlp` and `ffmpeg` yourself.

## Develop

    npm install
    npm run dev

After changing `src/lib/server/schema.ts`, run `npm run db:generate`.

## Progress

- [x] Accounts, recipe books, tags, search, cook mode
- [x] Cook log and ratings
- [ ] Mealie import
- [x] AI: photo to recipe (OpenAI, Anthropic; keys under Household)
- [x] Telegram bot for Shorts and Reels

## Licence

[MIT](LICENSE)
