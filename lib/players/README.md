# What the v3 screens call

Import only what is listed here. World ids in saves are `lovelycat`, `jungle`, `space`, ...; level ids are 1 to 6.

## Rules that protect a child's stars

1. Never write `localStorage` yourself, and never type a save name. `playerKey()` / `ipadKey()` in `lib/players/keys.ts` name every save; a test fails otherwise.
2. `switchPlayer()` is the only way to change child. It loads the page again. Do not use `router.push` for it.
3. `finishGame()` is the only call at the end of a Level 1 or 2 game. Do not also call `addStars`, `recordGameComplete`, `recordLevelComplete` or `updateStreak`.
4. `current: null` from `usePlayers()` (once `ready`) means we cannot tell who is playing: show "Who's playing?" and nothing else.
5. Do not call `updateStreak()` when a page opens, as today's home page does: the streak counts days with a finished game.

## Players: `@/lib/players/...`

| Export | Use |
|---|---|
| `usePlayers` (`usePlayers`) | `const { ready, players, current } = usePlayers()` |
| `playerCard` (`card`) | `const { who, look, stars, level, streak } = playerCard(player)` for any child on the iPad |
| `nicknameText`, `NICKNAMES` (`nicknames`) | `nicknameText(player.nick, locale)` gives "Blue Comet" or "Cometa Azul" |
| `freeNicknames` (`players`) | `const choices = freeNicknames()`; empty = no more children |
| `addPlayer`, `MAX_PLAYERS` (`players`) | `const r = addPlayer('moon'); if (!r.ok) show(r.reason) // 'full', 'nickname', 'storage'` |
| `renamePlayer` (`players`) | `renamePlayer('p1', 'kite')`; false = taken, unknown, or could not be saved |
| `switchPlayer` (`players`) | `const r = switchPlayer(player.id); if (!r.ok) show(r.reason)`; goes to `/`, or `switchPlayer(id, '/worlds')`. It returns an object, so `if (!switchPlayer(id))` is never true. `unsaved` = the stars on this page could not be saved and would be lost; `storage` = the choice could not be saved; `unknown` = no such player |
| `currentPlayerId`, `playerKey`, `ipadKey` (`keys`) | for new saves only: `name: playerKey('mathquest-...')`, after adding the name to the list there |

The old save may hold a name somebody typed (`characterName`). Do not show it; show the nickname.

## Look: `@/lib/players/look`, lists in `@/lib/players/lookOptions`

| Export | Use |
|---|---|
| `useLookStore` | `const { who, look, dress, _hasHydrated } = useLookStore()` |
| `dress` | `dress({ who: 'pirate' })`, `dress({ look: { hair: '#000000' } })`, `dress({ look: { chair: undefined } })` takes it off |
| `lookOf` | `const { who, look } = lookOf(sibling.id)` |
| `startLook` | `startLook('moon')`: the look a new child starts from |
| `saveLookFor` | `saveLookFor(r.player.id, 'astronaut', face)` right after `addPlayer`, before `switchPlayer` |
| `cleanLook` | `cleanLook(anything)`: only known fields with listed values |
| `OUTFITS EXTRAS PETS STYLES HAIRS EYES EYE_TINTS HEADS NOSES BROWS AIDS PRIMARY_COLORS SKIN_TONES READY` | the choices. `lib/kid3d` should import these, not copy them. `READY[].of` feeds the two filters and is never saved |

The first look comes from the old character until `dress` is used. The old character is never changed.

## Games, Levels 1 and 2: `@/lib/games/...`

| Export | Use |
|---|---|
| `dealGame` (`deal`) | `const [game, setGame] = useState(() => dealGame(2, 'jungle'))`; deal again for "Play again" |
| same, pass the iPad | `dealGame(2, world, { player: sibling.id, avoid: game.questions.map((q) => q.key) })` |
| `rememberSum` (`sums`) | `rememberSum(q.key)` on every answer; `rememberSum(q.key, sibling.id)` on a sibling's turn |
| `pointsFor` (`scoring`) | `pointsFor(right, ms, hints > 0)`: 10 to 5, hinted 5, wrong 0 |
| `starsFor`, `isPass`, `playerLevel` (`scoring`) | `starsFor(9, 10) // 2`, `isPass(7, 10) // true`, `playerLevel(134) // 3` |
| `QUESTIONS FULL_MS HINT_POINTS BAR_MS HOLD_RIGHT_MS HOLD_FAMILY_MS HOLD_WRONG_MS BANNER_MS` (`scoring`) | the approved times |
| `finishGame` (`finish`) | `const done = finishGame(game, { correct, outOf: 10, points })`; safe to call twice |
| result | `done.stars`, `done.total`, and when `done.isNew`: `openedWorld`, `openedLevel`, `passedLevel`. `null` = a sibling's turn, nothing counted |
| `finishedGame` (`finish`) | `finishedGame(id)`: the same numbers after a reload, if the page kept `game.id` (for example `?game=`) |
| `levelStates` (`finish`) | `levelStates(totalStars, pipsForLevel)[levelId - 1]`: `passed`, `next`, `games` or `stars` with what is left |
| `todayOf`, `DAILY_GOAL` (`today`) | `const { streak, best, games, goalDone, answers } = todayOf(useProgressStore())`; `answers: null` = "No games yet today." |
| `savedWorldId`, `screenWorldId` (`worlds`) | `savedWorldId('cat') // 'lovelycat'` |

Levels 3 to 6 keep the older 3-question games. Pass the level's own sums, or the game uses the child's saved choice:

| Level | Call (`@/lib/logic/gameShuffle`) |
|---|---|
| 3 Take Away Time | `generateShuffledSequence(worldId, count, 'easy', ['subtraction'])`: from 10 at most |
| 4 Big Numbers | `generateShuffledSequence(worldId, count, 'hard', ['addition'])`: 10 to 25 + 10 to 25 |
| 5 Times Tables | `generateShuffledSequence(worldId, count, 'easy', ['multiplication'])`: 1 to 10 × 2, 5 or 10 |
| 6 Fair Shares | `generateShuffledSequence(worldId, count, 'easy', ['division'])`: shared by 2, 5 or 10, no remainder |

A question: `{ nums, answer, choices, fade, key, twin }`, as in the approved copy.

### Every finish counts for the streak and the daily goal

`countGame(id)` from `@/lib/games/finish`, once per finished game of any kind. Safe to call twice with the same id. Make the id when the game starts, keep it for that game, and make a new one for "Play again":

```ts
const gameId = useRef(newGameId()) // '@/lib/games/deal'
countGame(gameId.current)          // where the game ends
```

| Finish | Where |
|---|---|
| Levels 1 and 2 | nothing to do: `finishGame()` counts it |
| Levels 3 to 6 | `app/worlds/[worldId]/[level]/[module]/page.tsx`, next to `recordGameComplete()` |
| Big multiplication | `components/big/BigMultiplication.tsx`, next to `recordGameComplete(level)`: the third solved problem, not each one |
| Times tables | in `components/multiplication/`, next to every `recordModeScore()`: `ArrayBuilder` (2 places), `BubblePop`, `CommutativeFlip`, `DiceRoller`, `DragDropMatch`, `FactMatcherDrag` (2), `FingerTrick`, `GroupMaker` (2), `MemoryCards`, `MissingNumber`, `NumberLineHopper`, `SpeedChallenge` (3), `StoryProblems`, `TimesTableChart` |

Not counted: opening a page, `TableExplorer` (looking at a table), `DiagnosticQuiz`, daily bonuses, and a sibling's turn.

## Grown-up PIN: `@/lib/grownups/pin`, `@/lib/auth/pinPermit`

| Export | Use |
|---|---|
| `pinStatus` | `const { isSet, triesLeft, waitMs } = pinStatus()`; not set = go to the emailed code |
| `checkPin` | `const r = await checkPin('4071')`; `r.reason`: `wrong`, `wait`, `not-set`, `unavailable` |
| `setPin` | `const r = await setPin(pin, pinPermit)`; `r.reason`: `format`, `too-easy`, `code`, `offline`, `storage`, `unavailable`. `r.kept` is gone: `ok` means saved |
| `startNewPin` | `const fields = startNewPin()`, right before `signIn`, only for a new PIN. `null` = this iPad cannot save a PIN |
| `endNewPin` | `endNewPin()`: nothing typed up to now may set a PIN. At once, no server. Replaces `spendCode`, which is gone |
| `newPinOpen` | `newPinOpen()` when the new-PIN page opens: `false` = go to the emailed code before any digit is typed. `true` is no promise: `pinPermit`/`setPin` still ask the server |
| `tooEasy`, `TRIES`, `WAITS_MS` | `tooEasy('1234') // true`; 5 tries, then 5 min, 15 min, 1 hour |

The signed session remembers what a code was typed for. Only a code typed for a new PIN can set or replace one:

```ts
const fields = startNewPin() // every time the code is sent in, also after a wrong code
if (!fields) return notSaved() // blocked or full storage
const r = await signIn('credentials', { email, code, ...fields, redirect: false })
if (!r || r.error) endNewPin()
```

| Where | Sign in with |
|---|---|
| Login, and `pinStatus().isSet` is false | `...fields`. If `fields` is `null`: sign in without them and skip the PIN page |
| `/grownups/code` | always `...fields` |
| Every other sign-in | nothing extra. It can never set a PIN; there is nothing to use up |

Call `endNewPin()` on the new-PIN page when it is cancelled or left: Cancel, `pagehide`, the page getting hidden, and unmount. Not on `pagehide` of the login or code page: moving on to the new-PIN page also fires it. In development React unmounts every page once right after opening it, so on unmount wait a moment: `setTimeout(() => { if (!here.current) endNewPin() })`.

The permission belongs to one browser tab on one iPad. It survives a reload and a full page load in that tab, and ends with `setPin`, `endNewPin`, a newer `startNewPin`, closing the tab, or after 10 minutes on the server's clock. The iPad's clock plays no part. `code` from `setPin` means: ask for a new emailed code. One code sets one PIN.

A PIN kept on the iPad is a barrier for a child, not real security. Anything that matters must ask the server for an emailed code. The analytics store has no PIN any more: `parentPin`, `setParentPin`, `verifyPin` and the 1234 default are gone. There is one PIN per iPad, for every child, and none until a grown-up sets it. On the logic branch two files were changed only so that it compiles; replace them with the approved screens:

- `components/parent/ParentGate.tsx`: `const r = await checkPin(pin)`. Open only on `r.ok`. `not-set` and `unavailable` lead to the emailed code, `wait` shows `r.waitMs`. One check at a time: each call counts as a try.
- `app/parent/page.tsx`: the "change PIN" box is gone. Setting or changing it belongs to the grown-ups area: `setPin(pin, pinPermit)` after an emailed code. Until that screen exists nobody can open `/parent` on an iPad without a PIN.

`exportData()` gives only the play records.

## Saved per child

`mathquest-` `progress`, `worlds`, `unlocks`, `multiplication`, `daily-challenge`, `daily-bonus`, `big-days-played`, `character`, `big-multiplication`, `dragon-hoard`, `emoji-theme`, `preferences`, `analytics-v1`, `economy-v1`, `look`, `sums`. The first child keeps these names; the next ones add `--p2`, `--p3`, ...

## Saved per iPad

`mathquest-players`, `mathquest-sound-settings`, `mathquest-music-settings`, `mathquest-grownup-pin`, `mathquest-grownup-code`, `mq-big-voice`, and the language cookie.
