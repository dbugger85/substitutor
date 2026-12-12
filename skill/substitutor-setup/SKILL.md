---
name: substitutor-setup
description: Sets up a Substitutor match (squad, goalkeeper, starters, positions, minutes between substitutions, opponent and the other match settings) and returns a link that opens Match setup filled in. Use when asked to set up, plan or configure a match, line-up or substitutions for Substitutor (substitutor.no).
---

# Substitutor match setup

Substitutor (substitutor.no) is a phone app for fair substitutions in kids' sports. You write the match setup as JSON, a small script checks it and packs it into a link, and the coach taps the link on their phone: the app asks "Load the shared team?", and after **Load** it opens Match setup with everything filled in. They check it and tap **Finish match setup**, then **Start match** at kick-off. Everything travels inside the link. Nothing is uploaded or stored anywhere.

Files in this skill's folder:

- `format.md`: the setup format, every setting, and an example. Read it before you write a setup.
- `scripts/setup_link.py`: checks a setup and prints a summary and the link (Python 3, nothing to install).

## Steps

1. **Collect what you need.** Required: the players' names, who is in goal, and who starts. If the coach hasn't named the goalkeeper or the starters, ask once for everything missing in one short question. Don't guess a goalkeeper. If they say "you pick the starters", pick them and say who you picked. Everything else has a default (see `format.md`), so don't ask about settings the coach didn't mention.
2. **Read `format.md`** and write the setup as JSON to a file, for example `setup.json` in your working folder (not inside the skill's folder). Write position names and the language (`"lang"`) in the language the coach writes in (Norwegian → `"no"`, else `"en"`).
3. **Run the script** with the path of this skill's folder: `python3 <skill folder>/scripts/setup_link.py setup.json`
4. **If it lists problems**, fix the JSON and run it again until it prints a link.
5. **Answer** with the script's short summary (who's in goal, who starts and where, the bench, minutes, opponent), any "Worth a look" line, and the link. Then add one line: loading the link **replaces the team and settings saved on that phone** (past matches are kept), so the squad in the link should be the whole squad.

## The link

- Give the link as **one markdown link**, like `[Open the match setup in Substitutor](https://…)` (Norwegian: `[Åpne kampoppsettet i Substitutor](https://…)`), with the address copied character for character from the script's output.
- Never retype it, shorten it, wrap it over several lines, or change a single character. One wrong character and the link is broken.
- Don't show the address a second time as plain text or in a code block, and don't make a link without running the script.
- In Claude Code, add `--open` to the command when the coach wants it opened in the browser straight away.

## When the link opens in the wrong place

On an iPhone, an app installed on the home screen has its own storage, separate from Safari. If the coach uses the installed app, tell them to copy the link, open the app and tap **Paste a shared link** (Norwegian: **Lim inn en delt lenke**) on the Players screen.

## When you cannot run code

Say so plainly, and suggest turning on code execution in Claude's settings. Don't try to make the link by hand.
