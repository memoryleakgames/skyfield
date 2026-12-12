# Skyfield: where it stands (9 Dec 2026)

A story-free arcade suite on Dad Sports' physics: floating ball, invisible player, pull back and let go.
Levels never end and each one turns one dial a notch.
**Name: Skyfield** (owner, 9 Dec 2026). Was "Endless Overtime" (working title). Also considered: One More Shot (an
abandoned VR clay-shooting game has that exact name), Cloud League (owner didn't like it). No game is called Skyfield;
search results are dominated by the Skyfield Python astronomy library and an iPad astronomy app, so people may need
"Skyfield game". Saves are now `skyfield-*` (the old `endless-overtime-*` keys are still read as a fallback).
The local folder is still `sports-suite/` (renaming it to `skyfield/` to match the repo is a to-do; nothing depends on the folder name except the `sports-suite` entry in `.claude/launch.json`).
**Live since 9 Dec 2026** at https://memoryleakgames.com/skyfield/ (repo `memoryleakgames/skyfield`, Pages from `main` /).
Pushing to `main` publishes: ask the owner before every push. Link-preview card and home page picture:
`images/social-card.png` and `images/home-card.png`, rendered from `social/card.html` by `python tools/make_images.py`.

Private playable copy (phone testing): https://claude.ai/artifact/Qu2tkTLt2WH3Kj1vRKvwV4 (the arcade bar, tip and analytics are blocked there; fine).

## What the owner decided
- 9 Dec 2026: look A (pictogram poster) is closest, but the first figures' round stick ends looked odd.
- 9 Dec 2026: figure style **F** (one solid ink body, tapered limbs, wedge feet, a thin gap of field color
  where a limb crosses the body). Review page: https://claude.ai/artifact/XK4N3XDhF3CpxJqsW9CypM
- 9 Dec 2026: a real 3D space. The player can shoot with the camera anywhere (Manual), or pick a preset
  (Standard, Follow the ball, Broadcast, Behind the target, Drone).
- Plan page (name, sports, rotation, difficulty, scoring): https://claude.ai/artifact/CACNzQH5ywN4T1mXSAhU5E
  The name and plan are not formally approved yet: the owner went straight to iterating on the look.

## Looks (9 Dec 2026)
**Realm only** (owner, 9 Dec 2026: liked it on the phone, realm confirmed, poster look removed along with
`js/draw.js` and `js/figures.js`; they're in git history before this commit). Icons redrawn in the realm look.
- **Realm** (`js/realm.js`): the owner asked for "ultra minimal, like a puzzle
  realm". The field is a floating stone island over a sea of mist with far islands drifting. Opponents are plain
  blocks that still jump, dive and block. The target is a thin glowing frame in the air (the goal mouth; the
  field goal's scoring window above the bar). A goal makes it burst into square motes with rings racing out; a
  miss makes it shiver, go grey and sag, the orb dims and a grey puff marks where it ended. The ball is one warm
  orb: round for the free kick, stretched for the field goal. Motes drift with the wind.
  Twilight palettes, deliberately unlike Some Me-Time's flat pastels: free kick indigo to apricot with mint
  frames, field goal teal to sand with coral frames. The owner named Monument Valley as a mood; nothing is copied
  from it (no architecture, characters or impossible geometry).
  Everything after the kick is worked out from t alone, so replays and scrubbing show bursts exactly.
The ball shows spin (`js/ball.js`): bands on the ball turn about the real spin axis (curl, backspin, the
football's end-over-end tumble), from data the physics stores in `o.spin`.

## Owner decisions, 9 Dec 2026 (second round)
- **No jokes.** "A more minimalistic time passer": all copy is plain (level changes like "Smaller target",
  results like "Goal", "Wide", "Saved", "2 tries left"). This departs from the studio's dry-humor tone on purpose.
- **The frame matches the realm**: soft frosted panels, rounded corners, no hard black outlines, in menus, buttons,
  HUD and on-canvas text. A deliberate exception to the studio brand frame for this game (owner accepted it).
- **A miss just resets** for the next try after its short animation (tap to skip). Only a hit gets the replay bar.
- **Field goal: no top** (owner, 9 Dec 2026, reversing the earlier "over the frame is a miss"). Anything between the
  uprights above the bar is good, however high, like real football. The uprights are drawn to 9.5 m and fade upward;
  the posts only deflect the ball below that. Made field goals 2 to 4 times easier (grid share at levels 1/3/6/10/15/21:
  22 / 11.8 / 5.8 / 2.2 / 0.46 / 0.48, was 9.7 / 3.4 / 1.4 / 0.65 / 0.24 / 0.26). Left untuned: still in the other sports' range.
- **Path cheat stops at the target's plane.**
- **Wind is obvious**: streaks blow across the field, chevrons above the free kick frame (below the field goal
  frame) point downwind, one per ~6 mph, plus bigger pennants.
- **The island has thickness**: pale lip, thick rock body, rock tapering to a point, a bright rim, its shadow on
  the sea of mist far below, and a darker vignette so the island stands out from the space around it.

## Owner decisions, 9 Dec 2026 (third round)
- **Hitboxes are the drawn shapes.** The wall, the field goal rush and the keeper are tested as the same boxes the
  realm draws (`EO.SPORTS.soccer.BOX`, `toBox` in sports.js). The old keeper "reach" (up to 1.8 m either side of an
  0.85 m block) is gone: he slides, and if he can't get there on his feet he dives, tipping over sideways and lunging
  toward where he reads the ball (`keeperPose(t)`, used by both the physics and both looks). Difficulty checked:
  free kick goal rates are within about half a point of before at every level.
- **Impacts are energy hits**: a struck block is shoved back a little, leans and springs upright, and lights up in
  the orb's color, with a bright splash (core, ring, sparks) where the orb touched it. No more hop, shake and darken.
- **No freeze**: a shot runs to `o.end` (1.9 s after the result) so the burst and every reaction finish, then holds
  there; the sky, wind and pennants keep moving on the result screen. A miss resets 1.6 s after the result.

## Chip shot (third sport, built 9 Dec 2026)
Land the orb on a small floating island and keep it there. The pad's height also sets backspin: strike it high for a
high, soft chip that checks up (backspin kills the first hop), low for a running shot. Rolling off the edge, short,
long or wide all drop into the mist. Resting in the small center circle is "Center +1".
- Levels (`chipLayout`): 14 to 42 yards; the island shrinks from 3.4 m to 2 m half-width; from level 3 (k2) it sits
  higher or lower than the tee; floating blocks bob in the way from k3 (up to 3); wind from k5 (max 12 mph);
  the island drifts from k7, and a drifting island carries a resting ball with it.
- The islands are octagons, and the physics uses exactly the octagon `island()` draws (`onOct`).
- Checked with a fine power/aim/timing search (`scratchpad`, not kept): every level is makeable, including k24.
- Dusk-rose palette with a sky-blue
  target ring. The path cheat stops at the first touchdown (or where a miss is decided).
- Once the orb drops below an island's top on its far side, it isn't drawn (owner: disappearing is fine).

## Hoop (fourth sport, built 9 Dec 2026)
Drop the orb down through a flat glowing ring floating above a small island. The rim is a thin tube (0.07 m) the orb
bounces off and can rattle in from; through without touching it is "Swish +1". Misses: Too low, Short, Long, Wide,
Off the rim, Blocked. Moonlit blue palette with an amber ring; the ring's soft shadow on the island below helps you
judge where it is.
- Levels (`hoopLayout`): 10 to 33 yards; the ring rises from 3 m to about 7.5 m and shrinks from 1.05 m to 0.5 m
  radius; floating blocks from k3, wind from k5 (max 12 mph), the ring drifts from k7.
- Physics shares the chip shot's islands and blocks; the drawing shares `isles()` in realm.js.
- Standard camera is solved once per level and screen shape (`hoopCam()` in game.js): ball near the bottom, ring
  near the top, seen from a little above. At long range on a narrow phone the ring is small; Look zooms.
- Fine power/aim/timing search: every level makeable (k24 about as hard as the chip shot's k24).

## Bank shot (fifth sport, built 9 Dec 2026)
A tall dark monolith blocks the straight line to the frame. Bounce the orb off a floating glass panel to one side and
into the frame; a goal only counts if it banked first ("No bank" otherwise). Two banks is "Double bank +1". Dusk-blue
palette, mint frame, pale glass panel that flashes when hit. The frame shows faintly through the monolith.
- Levels (`bankLayout`): 17 to 26 yards; the frame and panel shrink; wind from k5, the panel slides along its face
  from k6, the frame moves from k9. The panel is placed and angled so a straight bounce from the tee reaches the frame.
- Tried and dropped: a frame floating up to 2 m. After a bank the orb is falling or rolling, so it went under almost
  every time and levels past 12 were impossible. The frame stays on the ground.
- Fine search: every level makeable (about 0.2% to 0.6% of a power/aim/curl/height grid at k12 to k24).
- Standard camera is high (pitch 0.42) so the panel, monolith and frame are all in view, also on a phone held upright.

## Polish pass (9 Dec 2026)
- Fixed: the Bank shot commit (3bad5e8) had pasted the bank's crossbar code into the free kick too, so every free kick
  shot crashed. Found by the difficulty check below; fixed here.
- Level changes: a 0.9 s wash in the sport's mist color hides the swap; the new level opens with the camera already
  in place, drifting in slightly (no drift with reduced motion). A miss fades back in 0.5 s. The scene keeps moving
  during the fade (no freeze). Taps are ignored mid-fade.
- Sound tuned to the islands: no crowd. A hit is a rising bell arpeggio over a shimmer (+ two high notes for a bonus);
  a miss is two soft falling notes; blocks and the keeper get a low thump with an energy zing; the hoop rim and the
  bank panel have their own glassy pings; a soft whoosh on level change.
- Menu: each sport's button shows a real frame of it, drawn once by the game's own renderer (`thumbs()` in game.js),
  with the camera fitted to that sport's key objects. Picture above the name; 30 px tall on short sideways phones.
- Difficulty: share of a power x height x curl x aim grid that scores, at levels 1 / 3 / 6 / 10 / 15 / 21:
  free kick 12.8 / 6.0 / 4.8 / 3.0 / 1.8 / 1.3; field goal 9.7 / 3.4 / 1.4 / 0.7 / 0.2 / 0.3;
  chip 4.9 / 2.8 / 1.3 / 0.6 / 0.2 / 0.03; hoop 3.1 / 1.8 / 0.9 / 0.4 / 0.1 / 0.01; bank 15 / 14 / 8.9 / 4.3 / 0.6 / 0.7.
  Hoop was retuned to start easier (bigger, lower, closer ring); bank to start a little tighter and shrink slower.
  Scratch scripts: `curve.js`, `bankdiag.js` (not in the repo).

## How it plays
- One sport per run (owner, 9 Dec 2026): the menu has a button per sport and each run is endless levels of that
  sport. No mixed main event. Each sport has its own best (`skyfield-best`, keyed by sport id).
- Three tries per run; the third miss ends it.
- Score: 1 per level, +1 for a top-corner goal or a field goal down the middle.
- Difficulty per sport (k = how many times you've seen that sport), in `layout()` in `js/sports.js`:
  - Free kick: farther (17 to 30 m), off to the side, smaller goal (to 42%), 3 to 6 in the wall, the wall jumps
    (k 3+), keeper faster and longer, wind (k 6+), the goal slides on wheels (k 8+).
  - Field goal: 20 to 62 yards, off the hash, narrower uprights (to 50%), wind up to 30 mph, 1 to 5 rushers
    jumping higher (k 2+), the posts slide on a trailer (k 9+).
  - The banner line for each level comes from `news()`: it names the one thing that changed.
- `node test/sweep.js` (random shots) and `node test/window.js` (how big the window of good shots is; slow)
  check every level stays possible. No level tested (k 0 to 40) was ever impossible. Share of a shot grid that scores:
  free kick 14% (k 0), 6% (k 7), 3% (k 12), about 1.5% from k 16; field goal 21%, 3.4%, 1%, about 0.5% from k 16.
  The field goal gets hard fast after k 7: the first thing to tune if the playtest feels unfair.

## Shooting from any camera
The pull always means the same thing whatever the camera (owner, 9 Dec 2026): it's read as if you were on the
Standard camera (`aimStd()` in `js/game.js`), so pulling straight down always shoots at the target. The first
version read the pull relative to the camera you were watching from; the owner found that confusing.
While you aim, the shot is simulated every frame and the first few meters of its real flight are drawn as dots
in the air with shadows on the grass, so curl and height read from any angle.
Path cheat (pause screen, saved as `skyfield-cheat`): draws the ball's whole path while you aim, through
the wall, keeper and posts, gold if it goes in. Full points anyway, as in Cheat Day. A HUD tag shows it's on.
Contact pad on touch screens (owner, 9 Dec 2026: a finger hides the small pad, and dragging from the corner couldn't
reach the loupe's right side): tap the pad to open a big copy (the loupe) in the middle of the screen (low on short
sideways screens, with the reading beside it). Tap or drag anywhere on the loupe to place the dot directly; tap off it (or the pad again) to close it,
and that tap doesn't start a shot. A mouse still clicks straight onto the small pad.
Power, the contact pad (curl and height) and "Too much" are Dad Sports' (`power()`, `read()`, `setSpot()`).

Look-around: the Look pad (bottom left), right or middle drag, two-finger drag and pinch, the mouse wheel,
Q and E, Page Up and Page Down, and +/-. Touching any of them switches to Manual, which is remembered relative to the target line.
`C` cycles cameras; Enter goes on to the next level.

Replays (owner asked 9 Dec 2026 for scrubbing): after every shot a bar appears with Replay/Play/Pause, a scrub
slider and Slow-mo (quarter speed). Dragging the slider pauses at that moment; the camera stays free throughout.
Keys: R plays or pauses, left and right scrub, `,` and `.` step a frame, down toggles slow motion, Enter or Space goes on.

## Code
Plain classic scripts, one namespace `EO`. No build step.
- `js/world.js`: vectors, the orbit camera, projection with near-plane clipping, ground, chalk, shadows, `aimFrom`.
- `js/sports.js`: layouts, physics (copied from Dad Sports' `kevin.js` and `marcus.js`, in meters, players as
  boxes, the same ones realm.js draws), news lines, miss lines. No DOM, so Node can run it.
- `js/realm.js`: each sport's island, target, blocks and orb, sorted far to near. `js/ball.js`: `at()` (ball
  position at time t) and the spinning orb.
- `js/game.js`: the run, cameras, input, screens. `EO.GAME` is exposed for console testing.
- `js/sound.js`: synthesized thump, net, post, doink, small crowd, wind bed. Sound and volume come from the studio's shared Settings.
- `js/input.js` (studio helper, master in `site/brand/`), `js/menus.js` (shared How to play and Settings dialogs) and
  `js/aim.js` (pull-back shots from keys, D-pad or stick; the same file in Dad Sports). Don't edit the copies here alone.
- Taps reach links: only touches on the canvas are prevented (the Dad Sports home-link bug can't happen).
- `tools/make_icons.py` draws the icons. `mockups/` holds the early look and figure review pages (history).

## Tested (9 Dec 2026, built-in browser)
Desktop 1280x800, phone portrait 375x812, phone landscape 812x375, and the menu at 700x260 (Play visible).
Free kick and field goal both play through: goal, wall, keeper, wide, over, doink, run over, best saved.
Not yet: a real phone (touch pull and two-finger look, iPhone audio), the owner's playtest of difficulty.

## Next
1. New sports, all approved by the owner (9 Dec 2026), built realm-first (chip shot done, see above):
   Suggested, not yet approved: Thread the needle (pass through 2-3 frames in order; curl is the game),
   ramp roll (roll up a ramp into scoring rings), disc (flattened orb, big curl), knockdown (needs block physics).
   Batting held back: it's a timing game, close to the time pressure the suite avoids.
2. Polish pass after the new sports: level transitions, realm sound, a menu that shows each sport, settle the name.
3. Social card, home card, sitemap, then the repo (ask first).
