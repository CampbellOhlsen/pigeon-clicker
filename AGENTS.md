# AGENTS.md — PIGEON CLICKER

Standing rules for every future turn in this project. Follow them for all changes to the game.

## Project facts

- Game name: PIGEON CLICKER
- Live site: https://pigeon-clicker-nhnd70.freebuff.site
- Repo: https://github.com/CampbellOhlsen/pigeon-clicker
- Build: `npm run build` (Vite, output in `dist/`)
- Discord: the project secret `DISCORD_TOKEN` holds a Discord webhook URL for posting updates. Use it only to post. Never print the token, the webhook URL or any part of them in replies, files or logs.

## Standing rules

1. Post to Discord often while you make changes to the game. Do not wait for the end of a big batch. Send an update at each real change or small group of changes, with a screenshot of what changed.
2. Use the `DISCORD_TOKEN` already in the project settings. Every Discord update must include:
   - the game name: PIGEON CLICKER
   - what changed
   - a screenshot of what changed (attach the image)
   - the live link: https://pigeon-clicker-nhnd70.freebuff.site
   - the repo link: https://github.com/CampbellOhlsen/pigeon-clicker
3. Put a screenshot in your own chat reply too, whenever you make a visual change. Save the image in the workspace and embed or link it in the reply.
4. Whenever you update the live site, post the live link in that Discord message. Send the Discord message only after the deploy has finished and you have checked the live site.
5. Never print the token or any webhook URL.

## Discord update format

Post to the webhook URL in `DISCORD_TOKEN` as a multipart request: put the message in `payload_json` and attach the screenshot as `files[0]` (PNG named for the change, for example `pigeon-update.png`).

Example message (use this format for every update):

```
PIGEON CLICKER update — live

What changed:
- <change 1>
- <change 2>

Screenshot: attached — <what the image shows>

Play: https://pigeon-clicker-nhnd70.freebuff.site
Code: https://github.com/CampbellOhlsen/pigeon-clicker
```

- For a change that is not live yet, use the heading `PIGEON CLICKER update` without `— live`.
- For a live-site update, deploy first, check the live site, then post with the live link and the heading `PIGEON CLICKER update — live`.
