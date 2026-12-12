# Setup format

One JSON object. Only `players`, `goalkeeper` and `starters` are required; leave out anything the coach didn't mention, and the default is used.

| Field | Meaning | Default |
|---|---|---|
| `players` | Every player in the squad, by name (at least 2, each name unique, 30 letters at most). Order = the app's list order | required |
| `goalkeeper` | One of `players`. Never substituted automatically | required |
| `starters` | The outfield players who start (not the goalkeeper). Must be `onField − 1` names | required |
| `onField` | Players on the field **including the goalkeeper**, 2 to 11 | number of starters + 1 |
| `minutes` | Minutes between substitutions, 1 to 60 (halves allowed, e.g. 4.5) | 5 |
| `perSub` | Players swapped each time | 1 |
| `positions` | `null` (no positions), or one spot per starter: `[{"name": "Back", "player": "Otto"}, …]`, listed back to front. Each starter exactly once. Names are free text, 24 letters at most | null |
| `fieldView` | A drawn field with the positions (swipe left on the match screen). Needs `positions` | false |
| `rotate` | At each planned substitution, players who stay on move to another position (front ↔ back first). Needs `positions` | false |
| `sport` | `football`, `bandy`, `handball`, `icehockey`, `floorball` or `futsal`; draws that sport's lines in the field view | `football` |
| `pitchColor` | `null` (the sport's own colour), or `green`, `blue`, `ice`, `wood`, `red`, `purple`, `grey` | null |
| `score` | Keep the score (goals for both teams, who scored) on its own page | false |
| `cards` | Yellow and red cards. Needs `score` | false |
| `teamName` | Our team's name, shown with the score (24 letters at most) | "" |
| `opponent` | The other team's name, shown with the score and in Past matches. Only shown when `score` is true, so set `score: true` when the coach names an opponent | "" |
| `showNext` | Show who swaps next as coloured pairs | true |
| `restartOnSwap` | The coach's own swaps start the countdown again | true |
| `autoSwap` | A planned substitution confirms itself after a countdown (cold hands) | false |
| `autoSwapSec` | Seconds before an auto swap, 3 to 60 | 10 |
| `gloveMode` | Big buttons, tap anywhere to confirm a substitution | false |
| `lang` | `no` (Norwegian) or `en`: the language the app opens in | `en` |

## Choosing starters and positions

- When the coach asks you to choose, spread fairly: anyone who sat out or played little last time starts. Without that information, take the squad in the order given.
- Usual position names, back to front, by outfield players (English / Norwegian):
  - Football, futsal, bandy: 3 = Back, Midfield, Forward (Back, Midtbane, Spiss) · 4 = Left back, Right back, Left forward, Right forward (Venstre back, Høyre back, Venstre spiss, Høyre spiss) · 5 = Left back, Right back, Midfield, Left forward, Right forward · 6 = Left back, Right back, Left wing, Centre midfield, Right wing, Striker
  - Handball: Left back, Centre back, Right back, Left wing, (Pivot), Right wing
  - Ice hockey and floorball: Left defence, Right defence, Left wing / Left forward, Centre, Right wing / Right forward
- The coach's own names always win ("Spiss", "Venstre", "Back"…). The field view places a position from its words (left/venstre, right/høyre, back, midt, spiss/forward…).

## Example

"Kamp mot Lyn, 5 på banen, Magnus i mål, Otto back, Edvard venstre, Edvin høyre, Emil spiss. Bo og Liam på benken. Bytte hvert 6. minutt, to om gangen. Vis banen."

```json
{
  "players": ["Magnus", "Emil", "Edvard", "Edvin", "Otto", "Bo", "Liam"],
  "goalkeeper": "Magnus",
  "starters": ["Otto", "Edvard", "Edvin", "Emil"],
  "minutes": 6,
  "perSub": 2,
  "positions": [
    {"name": "Back", "player": "Otto"},
    {"name": "Venstre", "player": "Edvard"},
    {"name": "Høyre", "player": "Edvin"},
    {"name": "Spiss", "player": "Emil"}
  ],
  "fieldView": true,
  "score": true,
  "opponent": "Lyn",
  "lang": "no"
}
```
