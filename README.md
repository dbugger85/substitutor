# Substitutor

A phone-friendly web app for fair substitutions in kids' sports matches. It works for any sport with a goalkeeper and rolling substitutions: football, bandy, handball, ice hockey, floorball, futsal…

**No cookies, no tracking, no ads. 100% free and open source.** Your team is saved only on your own phone.

**Open it:** https://substitutor.no

**Install it as an app** (opens full screen from your home screen, and works with no signal). The easiest way is the **Install** button at the bottom of the Players screen. Or do it by hand:
- **iPhone:** open the link in Safari, tap the Share button, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap the ⋮ menu, then **Install app** (or **Add to Home screen**).

On iPhone, the installed app keeps its own saved team, separate from Safari, so add your players in the installed app.

<p>
  <img src="screenshots/1-match.png" width="180" alt="The match screen: countdown to the next substitution, and who's on the field with their positions and minutes">
  <img src="screenshots/2-substitution.png" width="180" alt="Substitution time: who goes off and who comes on">
  <img src="screenshots/3-field.png" width="180" alt="The field view: every position and who plays there, with the bench below">
  <img src="screenshots/4-field-hockey-dark.png" width="180" alt="The field view for ice hockey, in dark mode">
  <img src="screenshots/5-settings-dark.png" width="180" alt="Match settings during a match, with sport and colour for the field view">
  <img src="screenshots/8-score.png" width="180" alt="The score page: goals for both teams, who scored, and cards, with the match time">
</p>

**Language:** English or Norwegian. It follows your phone's language. The round flag in the top-right corner shows the current language; tap it to switch (it's hidden during a match). Each has its own address: substitutor.no/?lang=no for Norwegian, substitutor.no/?lang=en for English.

## 1. Players

Add your players. The list is saved on the phone.
- **Tap a name** to fix its spelling.
- **✕** removes a player.

## 2. Match setup

- **Players on the field**, including the goalkeeper. If your team has fewer players than that, it's lowered to the number of players, so everyone plays.
- **Goalkeeper**
- **Starting players.** After your first match, the players who played least last time are ticked for you. "Suggest starters from last match" ticks them again if you've changed them.
- **Minutes between substitutions**
- **Players per substitution**
- **Score** (optional): tick the box next to "Score" to keep the score on a page of its own. Type your team's name (remembered) and the opponent's (cleared after each match). **Cards** adds yellow and red cards.
- **Show who swaps next** (on by default): coloured pairs on the match screen showing who swaps at the next substitution.
- **Positions** (optional): tick the box next to "Positions" and the spots get a usual line-up for your sport and number of players (like Left back, Right back, Left forward, Right forward). Change any name by typing, or pick one from the box's list of suggestions. Then choose who starts where. Picking a player who already has a spot swaps the two.
- **Rotate positions** (optional, needs positions): at each substitution, the players who stay on move to another position, so nobody plays the same spot all match. They move between front and back first, and stay on their own side (left back goes to left front). When several come off at once, the first substitution takes the front players together; those who stay move forward, and the new ones start at the back. The app uses where the positions sit on the field: guessed from their names, or where you dragged them in the field view.
- **Field view** (optional, needs positions): adds a picture of the field to the match screen. Choose the **sport** (Football, Bandy, Handball, Ice hockey, Floorball or Futsal) for its lines (red lines for bandy, red and blue for ice hockey), and a **colour**. Each sport comes with its own colour (green grass, ice, a blue or wooden floor), and you can pick another.

Tapping a number box selects its number, so you just type the new one. Your setup is remembered for the next match. When you're ready, tap **Finish match setup**.

## 3. During the match

**Before the start.** The clock doesn't start by itself. Set things up first on the match screen: swap players, change positions, choose who swaps first (tap the Next strip) or change settings. Then tap the big green **Start match** button where the countdown will be (or **Start** on the field view).

**Cold hands (an ice rink in winter).** Two options in setup and ⚙ (both off until you tick them, then remembered), and the keyboard:
- **Swap automatically:** when it's time, the popup counts down (10 seconds, or what you choose) and then makes the suggested swaps by itself, and a message says who swapped. Touch a player in the popup (or press a key) to stop it and change things yourself. Only for planned substitutions, not half time.
- **Glove mode:** big buttons, and a tap anywhere that isn't a button or a player confirms the substitution, so a glove or a knuckle is enough.
- **Keyboard (for example on an iPad):** Space starts, pauses and resumes the match (and starts the next half after half time), S is Swap now, H is Half time. In the substitution popup, Space or Enter is Done and Esc is Skip. Not while you type in a box. The list is at the bottom of ⚙ once you've used a key.

**On an iPad.** Sideways, the list and the field sit side by side. Upright, swipe left for the field: the whole field fits, with the bench in a column beside it (⇄ moves it to the other side).

**The clock.** The big countdown shows the time to the next substitution, with the match time underneath.
- **↻** (top-right of the clock) restarts the countdown from the full time, without swapping anyone.
- **Pause** stops the clock for a moment.
- **Half time** stops the clock and shows how long the break has lasted. **Start 2nd half** first shows the next swaps (change them, tap Start 2nd half, or Skip), then starts the clock with a full countdown. The clock then says "2nd half".
- **Tap the match time** (or the countdown) to adjust the clock: −1 min, −10 s, +10 s, +1 min, or type the time (`530` or `5.30` for 5:30, as Android's number keyboard has no colon), for both the match time and the countdown to the next substitution. Handy if you started the clock late. Changing the match time moves players' minutes with it (but not the countdown), and it can't go back before the last time someone came on or off. The countdown is changed on its own.

**Score and cards** (if switched on). Swipe left (past the field view, if that's on), or tap the score in the clock's top-left corner.
- **+ Goal** under each team. For your team, choose who scored (the players on the field are first), **Don't know**, or an own goal by the other team. The time is the match time when you tapped + Goal.
- **Yellow card** / **Red card**, then choose the player. A second yellow is a red. A red card is for good: the player is out of the match and never suggested again. From the field, the app asks each time: **Bring on** someone from the bench, or **Play one short**.
- Everything is listed with the match time and the score at that moment. Tap an entry to change the scorer or delete it (a mistake). Scorers get a "1 goal" tag on the list, and cards show as a small yellow or red card.
- At the end, the summary shows the result and who scored.
- On a tablet sideways, a **Field | Score** switch above the field picks which one shows beside the list.

**Who's next.** Under the clock, **Next** shows who swaps at the next substitution, so you can answer the players straight away. Each pair has its own colour and number, also on the player list and the field view. Tap the strip to choose other players; your choice is used when it's time (and **Use the app's suggestion** goes back). Switch it off with **Show who swaps next** in setup or ⚙.

**Substitutions.** When it's time, the phone beeps and vibrates and shows who goes **off** and who comes **on**.
- Tap a name to pick someone else. **✕** removes a pair, and **+ Add another swap** adds one.
- **Done** makes the swaps and restarts the countdown. **Skip** restarts it without changes.

**Other buttons and options:**
- **⚙** (top right) opens the match settings: minutes between substitutions (from the next substitution; ↻ starts it now), players per substitution, showing who swaps next, swap automatically and glove mode, the score (names and cards), positions on or off, their names and rotating them, and the field view with its sport and colour. Changes apply at once and are remembered for the next match; **Cancel** undoes everything changed since you opened it. The number of players on the field and the goalkeeper aren't here: use Add player, Remove from match or Make goalkeeper.
- **Swap now** swaps players at any time. It starts the countdown again from the full time, like a planned substitution; untick **Own swaps restart the countdown** in setup or ⚙ to keep the countdown running instead. The same goes for swaps you make by tapping a player.
- **Tap a player** to substitute them now, take them off injured, make them goalkeeper, change position, rename them, or remove them from the match.
- **Add player** (under the bench) is for a late arrival, who comes on at the next substitution.
- **End match** shows the minutes each player played, and saves the match in **Past matches**.
- **Move to another phone** (see below).

**What the times mean:**
- The time on the right of each player is their total time on the field.
- For players on the field who have been off before, a small grey time shows how long they've been on since they last came on.

**Positions** (if switched on):
- Each player on the field has a green position tag.
- The player who comes on takes the position of the player who went off.
- With **Rotate positions** on, the players who stay on swap positions at each planned substitution and at half time (not when you swap someone yourself), and a message shows their new positions.
- To swap two players' positions, tap a player and choose **Change position with…**. The goalkeeper is in the list too: swap with them and the other player goes in goal.
- Bench players show where they last played in a grey tag. The swap lists show positions too, so you can bring on someone for a particular position.

**Field view** (if switched on): **swipe left** on the match screen to see a field with every position and who plays there, the bench below it (beside it on an iPad upright), and a smaller clock. It's handy for showing the kids. Swipe right, or tap the dots at the top, to go back.
- **Tap a player and choose Swap with…** (the first option) to swap by tapping, like in Fantasy Premier League: the player is highlighted and everyone they can swap with gets a ring. Tap another position to swap places (the goalkeeper too), or a bench player to substitute them straight away. You can also start from a bench player. Tap **Cancel** (bottom right on the field) or the empty field to stop. The countdown starts again from the full time when someone comes on from the bench (unless **Own swaps restart the countdown** is off).
- **Press and hold** a position to arrange them. They wiggle like app icons on an iPhone, and you can drag any of them where you want.
- The positions start where their names suggest: "Spiss", "Striker" or "ST" at the front, "Høyre back" or "RB" at the back on the right, "Venstre kant" or "LW" out on the left, and so on. English and Norwegian names and the usual short forms work, for every sport: in handball "fløy" and "strek" go up front and a "back" in the middle; in ice hockey C, LW and RW are forwards and LD and RD defenders. Names it doesn't recognise start in the middle.
- Tap **Done**, or an empty part of the field, when you've finished. The layout is remembered for the next match. If you rename a position, it moves back to where its new name suggests.

## On an iPad or tablet

<p>
  <img src="screenshots/6-ipad-landscape.png" width="480" alt="iPad sideways: the match list on the left and the field on the right">
  <img src="screenshots/7-ipad-portrait-dark.png" width="230" alt="iPad upright in dark mode: the whole field with the bench in a column beside it">
</p>

- **Sideways:** the match list and the field are side by side, so there's no swiping. The field gets a little more room. The clock is one compact row (↻ next to the countdown), and the clock, its buttons and the field stay put: only the list of players scrolls, if it doesn't fit. Its bench is left out, since the list next to it shows the bench. Press and hold a position to arrange them, as on a phone.
- **Upright:** one column using the full width. Everything is a little bigger than on a phone, but never so big that you see fewer players than on a phone. The field view is one swipe away, as on a phone.
- The same applies to Android tablets, and to a wide computer window (side by side, normal size).

## Past matches

Every match you end is saved on the phone. Tap **Past matches** on the Players screen to see them, newest first, with the date, the opponent, the score and how long the match lasted. Tap a match to see each player's minutes and who scored.

- **Fix the end time** is for when you forgot to end the match: type when it really ended (`5000` or `50:00`). The players who were on the field at the end lose the extra time. It can't go earlier than the last substitution or goal. If it's the latest match, next match's suggested starters use the fixed minutes.
- **Delete match** removes it (it asks first).

Past matches stay on this phone. They aren't sent with **Share team** or **Move to another phone**.

## Set up a match with Claude

The `skill/substitutor-setup` folder is a skill for Claude. Tell Claude the squad, who's in goal, who starts and where, the opponent and any settings, and it gives you a link. Tap it on your phone and Match setup opens, filled in; check it and tap **Finish match setup**. The link replaces the team saved on that phone (past matches stay).

## How substitutions are chosen

Substitutions rotate:
- The player who has been **on the field longest since they last came on** goes off.
- The player who has **waited longest on the bench** comes on.

This means a player who was in goal for a long time isn't taken off again and again once they're back on the field. The goalkeeper is never substituted unless you choose to. Positions don't change who comes off or on; they only decide where the new player plays.

The **Next** strip under the clock shows these choices before it's time, and you can change them there. Players who are injured, removed from the match or sent off with a red card are never suggested.

## Switching phones

To hand over to another coach or another phone in the middle of a match:
1. Tap **Move to another phone** at the bottom of the match screen. Before a match, use **Share team** on the Players screen instead.
2. Send the link (Messages, WhatsApp, AirDrop…).
3. Open the link on the other phone. The team, the setup and the match carry on there, clock and all.

If the other phone uses the installed app on iPhone, copy the link, open the app, and tap **Paste a shared link** on the Players screen instead. The installed app can't read links opened in Safari.

The first phone keeps its match until someone ends it there, so end it once the other phone has taken over.

## Tips

- The screen stays on during the match, and the timer stays correct if the phone locks or the page reloads.
- On iPhone, turn off silent mode to hear the beep. iPhones can't vibrate from a web page.
- Try a practice match with a 1-minute interval before match day.
- The button in the top-right corner (just its icon during a match) switches between **Auto** (follows your phone's dark mode setting), **Light** and **Dark**. Light is easiest to read in bright sunlight.
- If the app looks out of date after an update, close it fully and open it again.

## Development

```sh
npm start        # run locally at http://localhost:8000
npm test         # tests for the substitution rules, share links, sports, saved teams and translations
npm install      # once, for the browser test
npm run e2e      # browser test of a whole match
npm run screenshots   # remake the screenshots above and the link preview picture
```

`git push` to `main` updates the live site in about a minute (GitHub Pages).

See [CLAUDE.md](CLAUDE.md) for how the code works and [PLAN.md](PLAN.md) for the original plan and every decision since.
