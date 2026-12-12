# Recap, Please! — upgrade to the Scroll Story (v2)
### Complete implementation brief for Claude Code

---

## 0. The prompt (paste this into Claude Code)

```
You are upgrading the existing "Recap, Please!" feature of our Beach, Please! festival app.

Read these two files completely before writing any code:
  1. docs/RECAP_PLEASE_UPGRADE.md            (this brief: what to build, every formula, every rule)
  2. docs/reference/recap-please-prototype.html   (a working single-file prototype; source of truth
     for visuals, motion, timing, copy and the shader. Open it in a browser and scroll through it.)

Then:
  - Inspect the repo and find the current Recap implementation (tap-through story screens built
    from up to 20 user-picked photos). Write a short inventory in docs/recap-inventory.md:
    stack, navigation, where the picked media and their metadata come from, the existing screens,
    and what can be reused.
  - Choose the implementation path in section 3 (A = native React Native/Expo with Skia,
    B = WebView/web). If the repo makes it obvious, decide; otherwise ask me ONE question.
  - Follow the milestones in section 13 in order. After each milestone, run the app, check the
    acceptance criteria for that milestone (section 14), and commit.
  - Keep the old tap-through recap behind the feature flag `recap.v2 = false` until milestone M4 passes.
  - Do not invent data: every number on screen must come from `computeRecap()` (section 8) or be
    hidden when it cannot be computed (tracks whose data is missing are skipped).
  - Never upload the user's photos or videos. Never use images found online.
Ask me before adding any paid SDK, new backend service or permission prompt that isn't listed here.
```

---

## 1. Where we are, and where we are going

**Today (v1, already in the app).** "Recap, Please!" is built from the Figma "Concept flow". The user picks up to **20 photos**, the app reads their **date/time and GPS**, and shows Instagram-style story screens that you **tap** through: Intro, Pick photos, Loading (photos fly onto the map), Who were you watching?, 31 hours, Quiz, Stickers, You vs. the crowd, Home base, Last one out, Peak moment, Personality, Playlist, Poster and Friend.

**Target (v2, this brief).** It's the same idea, but the recap becomes **one continuous scroll-driven story** in the spirit of singularitygroup.nl/en/origins. The user **scrolls** instead of tapping and **travels through animated "worlds"**. Each chapter is a **track** of an album: Intro → Tracks 01–14 (with one Interlude) → Outro. The theme is a futuristic summer seaside hip-hop festival: night club neon, the Black Sea, a 360° main stage and a sunrise. It is **not** space or cosmic.

**Mobile first.** Design and test at 375×667, 390×844 and 360×640. Desktop is only an enhancement.

**What changes vs v1 (migration map):**

| v1 screen | v2 |
|---|---|
| 01 Intro | **Intro overlay + Hero** |
| 02 Pick photos, 03 Loading | **Track 01 Reconstructing your festival** |
| 04 Who were you watching? + 05 31 hours | **Track 02 31 hours in front of a stage** (with the question inside) |
| 06 Quiz | **Track 03 Your main character** |
| 07 Stickers | removed |
| 08 You vs. the crowd | **removed**; its slot is now **Track 05 Swipe your summer** |
| 09 Home base | **Track 06 Main stage loyalist** |
| 10 Last one out | **removed**; its slot is now **Track 11 Your summer in 15 seconds** (the 05:12 stat stays on the Outro cards) |
| 11 Peak moment | merged into **Track 04 The song you were filming** |
| 12 Personality | replaced by **Track 13 Your festival ID** |
| 13 Playlist, 14 Poster, 15 Friend | **Outro** (redesigned) |
| — | **new:** 07 Squad Sync, 08 Back at Main Stage 360°, 09 Night rewind, 10 Interlude "Remember this one?", 12 Festival twin, 14 Who should play next year? |

---

## 2. Inputs: what data we have (hybrid model)

We only have **photos/videos + date/time + GPS** (plus a video's duration and type, which are metadata). Everything below is designed around that.

1. **Picked media (≤ 20).** These are the only images and videos the app **shows or shares**: thumbnails, polaroids, swipe cards and the 15-second cut. It's the same picker as v1, now accepting **videos and photos**, with videos preferred.
2. **Metadata scan (opt-in, recommended).** With explicit permission, read **only creation date/time, GPS and duration/type** of every photo and video taken between festival gates-open and gates-close. Never read their pixels or audio. This makes the statistics, Night rewind, "Remember this one?" and the 360° moment accurate. A set you *forgot* is, almost by definition, not among your 20 favourites.
   - iOS: PhotoKit `PHAsset` (`creationDate`, `location`, `duration`, `mediaType`). This needs **Full** library access; with **Limited** access you only get the picked items.
   - Android: `MediaStore` (`DATE_TAKEN`, `LATITUDE`/`LONGITUDE` or `ExifInterface`, `DURATION`). On Android 10+, `ACCESS_MEDIA_LOCATION` is needed for GPS.
   - Expo: `expo-media-library` `getAssetsAsync({ createdAfter, createdBefore, mediaType: ['photo','video'] })` + `getAssetInfoAsync(asset)` for location.
3. **Festival data (from us/organizer):** stage polygons (GeoJSON) including a "front zone" polygon per stage; the set schedule (stage, artist, start, end, headliner flag); the setlist with estimated song start times, when available; gate times; the 2027 dates (7–11 July 2027, Costinești).
4. **Backend aggregates ☁ (anonymous):** percentiles for Festival ID stats, festival-twin matching, vote counts, Squad Sync exchange (mutual opt-in), priority-access codes.

**If the user declines the metadata scan:** everything runs on the ≤ 20 picks. Tracks that can't be computed are skipped (see the skip rules in section 6). Night rewind shows only picked items, on one night, with dashed gaps.

---

## 3. Implementation path

### Option A (preferred if the app is React Native / Expo): native
- **Background:** one full-screen `@shopify/react-native-skia` `<Canvas>` with a `RuntimeEffect`. Port the prototype's fragment shader `FS` to SkSL (section 5.4).
- **Scroll:** `react-native-reanimated` `Animated.ScrollView` (transparent, above the canvas) with one spacer per track. `useAnimatedScrollHandler` writes `scrollY`; `useDerivedValue` computes scene/F/WA/WB/calm on the UI thread and feeds Skia uniforms directly.
- **Overlays:** absolutely positioned track layers driven by `useAnimatedStyle` (opacity, translate, word reveals).
- **360° track:** see section 7.8 (video sphere with `expo-gl` + three.js, or Skia shader as a stand-in).
- **Other libraries:** `expo-haptics`; `expo-audio` (or `expo-av`) for the beat loop; `react-native-svg` for the maps, avatars and cards; `react-native-view-shot` to render share cards to images; `expo-sharing`; and `ffmpeg-kit-react-native` (or native `AVAssetExportSession` / Media3 `Transformer`) for the 15-second cut.

### Option B (fastest; recommended for the hackathon demo): WebView
- Ship `docs/reference/recap-please-prototype.html` (split into `index.html`, `recap.css`, `recap.js`, `recap.frag.glsl`) inside a `react-native-webview` (or an Angular/web route if the app is web).
- **Replace all hard-coded demo content with data:** the native side computes `RecapData` (section 8) and sends it with `postMessage`. The web side renders the `CH` track array from that data, not from literals.
- **Bridge events (web → native):** `share-card {png}`, `export-cut {clipIds}`, `save-playlist {tracks}`, `vote {artist|writeIn}`, `wave {twinId}`, `invite {}`, `haptic {kind}`, `answer {trackId, value}`.
- WebAudio must start from a user tap ("Start with sound"). Video thumbnails go in as `data:`/`file:` URIs that the native side provides.

**Either way, keep the architecture:** one shader canvas behind everything, a transparent scroll layer, overlays whose state is a **pure function of scroll position**, and the tracklist as **data**, so tracks can be added, removed, reordered or skipped without touching the engine.

---

## 4. Scroll engine (exact math)

Prototype reference: `met()`, `scene()`, `update()`, `loop()`.

```
heroH = measured height of the hero section            (≈ 1 viewport)
chH   = measured height of ONE track spacer             (mobile 2.0 × viewport; ≥ 821 px wide: 2.4 ×)
y     = scroll offset;  N = number of visible tracks (14 when nothing is skipped)

scene(y):
  if y < heroH: return clamp((y − 0.25·heroH) / (0.75·heroH), 0, 1)     // hero → track 01
  k = (y − heroH)/chH;  i = floor(k);  l = k − i                          // l = local progress 0..1
  t = (l < 0.62) ? 0 : (l − 0.62)/0.38                                   // last 38 % = transition
  return min(1 + i + t, N + 1)                                           // N+1 = Outro world

smoothing (per frame):  cur += (scene − cur) · (1 − 0.002^dt)
shader:                 si = floor(cur);  F = cur − si;  WA = SEQ[si];  WB = SEQ[min(si+1, last)]

active track ci = floor((y − heroH)/chH),  local l
overlay opacity  = min(1, l/0.05) · min(1, (0.68 − l)/0.08),  visible only while l < 0.68
title words      = word j is revealed when ((l − 0.02)/0.26) · wordCount > j
body paragraph   = visible when l > 0.22
widget           = visible when l > 0.12  (count-ups start at l > 0.14, bars/fills at l > 0.18)
text parallax    = translateY(−l · 20 px) on phones, −l · 50 px on desktop
Outro            = a normal section in the scroll flow after the last spacer (NOT an overlay)
```

- **Measure heights from real layout** (`onLayout`/`offsetHeight`). Never use `vh × innerHeight`: iOS toolbars resize the viewport.
- **Scroll velocity** `V` = Δy/Δt in viewport heights per second, low-passed (`vel += (raw − vel)·0.15`). It adds chromatic aberration in the shader.
- **Segmented progress bar** at the top: one segment per track plus one for the Outro, like stories. Segment `i` fill = `clamp(L − i, 0, 1)`.
- **Haptic** light impact whenever `ci` changes, only after the first touch.
- **Autoplay** (header button): scroll at 0.2 viewport/s while reading (l ≤ 0.6) and 0.55 viewport/s through transitions and the hero. Stop on any touch, wheel or key.
- **Side index** (desktop only): dots with track names; a tap scrolls to `heroH + chH·i + 0.3·chH`.

---

## 5. Background shader: 15 worlds, one program

Prototype reference: the template string `FS` (functions `w0…w7`, `wm`, `wl`, `wv`, `ws`, `wk`, `wp`, `wn`, `W()`, `main()`).

### 5.1 Uniforms

| Uniform | Meaning |
|---|---|
| `R` | canvas size (px) |
| `T` | **story time** in s. It advances at `dt·(1 − 0.85·calm)`, so it slows to 15 % while the user reads |
| `TR` | **real time** in s, never slowed (used by the 360° world) |
| `F`, `WA`, `WB` | transition fraction 0..1, and the world ids before/after |
| `V` | scroll velocity |
| `B` | beat envelope (1 on each kick, ×0.02 per s decay). **Sent as 0 unless WA or WB is world 13 (360°)** |
| `BT` | beat clock in beats at 140 BPM: `(audioCtx.currentTime − audioStart)/(60/140)` with sound on, otherwise `TR·140/60` |
| `Y` | camera yaw (radians) for the 360° world |
| `M` | smoothed pointer −0.5..0.5 (0 on touch devices) |

### 5.2 Worlds and sequence

`SEQ = [0, 1, 2, 9, 10, 3, 4, 11, 13, 14, 6, 7, 12, 0, 2, 8]` (index = scene: 0 hero, 1–14 tracks, 15 Outro). When a track is skipped, remove its entry from `SEQ` as well.

| id | fn | Used by | Look |
|---|---|---|---|
| 0 | `w0` | Hero, Track 13 | liquid-chrome blob (domain-warped fbm) with neon rim |
| 1 | `w1` | 01 | radar: expanding rings, conic sweep, grid, blinking dots |
| 2 | `w2` | 02, 14 | 9 sweeping lasers from a stage, perspective floor grid, smoke |
| 3 | `w3` | 05 | 3 parallax layers of twinkling phone lights |
| 4 | `w4` | 06 | Black Sea at golden hour: sky, sun, skyline, waves with a specular path |
| 6 | `wm` | 10 | purple club haze, a slowly sweeping pink spotlight, dust |
| 7 | `w6` | 11 | sunrise over a calm sea |
| 8 | `w7` | Outro | dark neon/pink haze |
| 9 | `wl` | 03 | LED-wall pixel grid, radial pattern |
| 10 | `wv` | 04 | 16 stacked sound-wave ridgelines that occlude each other |
| 11 | `ws` | 07 | map grid, zone rings, 3 trails that periodically converge |
| 12 | `wk` | 12 | 6-fold kaleidoscope of iridescent fbm ("mirror = twin") |
| 13 | `wp` | 08 | **360° main stage** (section 7.8) |
| 14 | `wn` | 09 | slow topographic contour lines, blue → neon |
| 5 | `w5` | — | glitch (unused; keep or delete) |

### 5.3 Transition ("passing through worlds")

```
u      = (fragCoord − 0.5·R)/R.y
pass   = sin(π·F)
uz     = rotate(u·(1 − 0.6·pass), twist = pass·0.7·|u|)                  // zoom + swirl
ab     = 0.014·pass + 0.004·min(|V|, 3)                                  // RGB split
colorA = (W(WA, uz·(1+ab)).r, W(WA, uz).g, W(WA, uz·(1−ab)).b)
e      = F·1.5 − 0.25 − (fbm(3u + 0.2T) − 0.5)·0.9 − |u|·0.18             // noisy radial wipe front
mix    = smoothstep(−0.1, 0.1, e)
color  = mix(colorA, colorB, mix) + neon · smoothstep(0.1, 0, |e|) · pass · 1.5   // green rim on the edge
color += pass² · neon · 0.06;  tonemap c/(1 + 0.35c);  gamma ^0.92
```

Only 2 worlds are evaluated per pixel, and only while `F > 0`. Never evaluate all of them.

### 5.4 Porting to Skia SkSL (option A)
- Use `half4 main(float2 fragCoord)` instead of `gl_FragCoord`, and return `half4(color, 1)`.
- Declare the uniforms as `uniform float2 R; uniform float T, TR, F, WA, WB, V, B, BT, Y; uniform float2 M;`.
- Loop bounds must be constants. `OCT` (fbm octaves) is baked in when the effect is built: 3 on phones, 5 on tablets and desktop.
- The `if (i < k.5)` dispatcher works. If compile time on old Android is too high, split the worlds into 3–4 `RuntimeEffect`s and cross-fade two `<Fill>` layers with `F`.
- Pass shared values straight through as uniforms (no JS round trip).

### 5.5 Motion rules (important for comfort)
- **No background line ever pulses or twitches on the beat.** `B` is 0 for every world except the 360°.
- **Reading calm:** when the user stops on a track to read, the background slows to a gentle undulation.
  ```
  reading = (heroH ≤ y) && (track index < N) && (l < 0.62)
  still   = |V| < 0.3 viewport/s  → accumulate seconds; otherwise reset to 0
  calm   += ((reading && still > 0.5) ? 1 : 0 − calm) · (1 − 0.25^dt)     // ≈ 1 s ease
  T      += dt · (1 − 0.85·calm)
  ```
- The 360° world always uses `TR` and `BT`, so its people keep dancing at real speed even while the user reads.
- **Reduced motion:** snap `cur` to integers (no wipe), `calm = 1`, no grain animation, skip the intro.

### 5.6 Overlays on top of the canvas
- A fractal-noise **grain** overlay at 10 % opacity, mix-blend overlay, stepping 6 times per second.
- A radial **vignette** from transparent to `rgba(0,0,0,.7)`.

---

## 6. Tracklist (final)

Each track = `{ id, label, title (with one highlighted phrase), body, widget, worldId, skipIf }`. The copy below is the prototype's (`CH` array). Numbers shown are **demo values**; the real ones come from section 8.

| # | Track | World | Widget & interaction | Skip if |
|---|---|---|---|---|
| — | **Intro overlay** | – | Black screen. Three lines blur-fade one after another, ~1.5 s each: "2,000 clips in your camera roll." / "Zero story." / "Until **now.**". "Skip intro →" | reduced motion |
| 0 | **Hero** | 0 | Pill "Beach, Please! 2026 · Costinești". Title **RECAP, PLEASE!** (second word neon). Body text, plus "Your clips never leave your phone. Only time + place travel." Buttons "▶ Start with sound" (starts audio + autoplay) and "Without sound" (autoplay). A marquee of the year's artists, rotated −8°, at 13 % opacity | – |
| 01 | **Reconstructing your festival** | 1 | Radar ring with a sweep. Counter 0 → *clipsPlaced* "clips placed · most at **{topStage}**". 4 picked thumbnails (play icon + duration) fly in from far away (3× offset, 4× rotation, scale 1.6 → 1, staggered 150 ms) | no picks |
| 02 | **31 hours in front of a stage** | 2 | Big count-up *hoursAtStages* + "HOURS". Glass card "1 CLIP NEEDS YOU · WHO WERE YOU WATCHING?" with 2 artist buttons (stage · time). Answer: "Called it." | hours < 1 |
| 03 | **Your main character** — "You said {fav}. Your camera said **{mostFilmed}.**" | 9 | Two bars: "YOUR FAVOURITE {fav} · n clips" and "YOUR MAIN CHARACTER {mostFilmed} · n clips" (neon), with a pink "Plot twist" sticker. If both are the same: "Loyal. Your favourite was your main character." | no favourite and < 2 artists |
| 04 | **The song you were filming** | 10 | "01:12 · 9 clips in 5 minutes" (the peak). A now-playing card (spinning art, title, artist · stage, progress). Buttons "That's the one" → "Locked. Track 01 of your Replay." / "Not this one" → pick from the 3 nearest songs | no peak with ≥ 3 items |
| 05 | **Swipe your summer** — "Keep it **or skip it.**" | 3 | A stack of up to 12 clip cards (white 6 px frame, thumbnail, duration, label, play icon). Drag right = keep, left = skip; KEEP / SKIP stamps fade in with the drag distance; threshold 80 px; the card flies off at ±140 % with ±24° rotation. Buttons Skip / Keep, counter "n kept · m skipped", haptic. End: "**N keepers** — they're now in your Replay and your 15-second cut" + "Swipe again" | < 4 clips |
| 06 | **Main stage loyalist** | 4 | Glass heatmap: blurred neon blobs sized by zone hours, tags "MAIN · 14H / BEACH · 6H / CLUB · 4H", "BLACK SEA" along the bottom | < 2 zones |
| 07 | **Squad Sync** — "Where your squad **crossed paths.**" | 11 | SVG paths drawing themselves (2 s dash) to the meeting point. Friend rows (colour dot, name, "4 sets together · 30 m apart at Future"). "Invite your squad" | no synced friends (show the invite variant only if the user has friends in the app) |
| 08 | **Back at Main Stage · 360°** — "You're back at **Main Stage.**" | 13 | Full-screen look-around (section 7.8): "LIVE REPLAY · 23:10" badge with a blinking red dot, a "← drag to look around →" hint (hidden after the first drag), and a control card with a 180° / 360° toggle, a yaw slider and "312 fan clips · Night 1" | no 360 footage for the moment |
| 09 | **Night rewind** — "Night 2, **rewound.**" | 14 | Map card (section 7.9) with time slider 18:00 → 06:00, ▶ play, clock, moving dot, lit path, polaroid pop-ups, and "who's on stage now" for 3 stages | < 3 located points that night |
| 10 | **Interlude: Remember this one?** | 6 | One big polaroid video thumbnail "02:00 · Club Stage · Nemzzz" (0:14). Answers "Yes, obviously" → "Respect." / "Wait… I was there?!" → "Now you know. Added to your Replay playlist." | score < 3 (section 8, rule 9) |
| 11 | **Your summer in 15 seconds** — "Your festival, **cut on the beat.**" | 7 | A 9:16 player auto-cutting the keepers (section 7.11), with REC, timecode and progress bar. A strip of thumbnails toggles clips in or out (minimum 2). "Shuffle", "Export to story" | < 2 clips |
| 12 | **Your festival twin** — "Someone did **your exact festival.**" | 12 | "YOU ↔ 92% same route ↔ #48201" (dashed avatar). "Wave hi" → "Wave sent. If they wave back, you can chat." / "Keep it a mystery" | no twin ≥ 70 % |
| 13 | **Your festival ID** — "Meet your **alter ego.**" | 0 | ID card (section 7.13): animal avatar, AKA nickname, the stats it came from, a metallic rank stamp, 4 stat bars. "↻ Reroll nickname" | – |
| 14 | **Who should play next year?** | 2 | "YOUR VOTE · 1 PICK" with 4 artist rows, plus a **write-in field** "Someone else? Type a name" (max 40) + "Vote". After voting, % bars fill in, a write-in appears as "your pick", and the vote is locked | – |
| — | **Outro** | 8 | Section 7.15 | – |

When a track is skipped, renumber the rest so numbering stays continuous, and remove its `SEQ` entry.

---

## 7. Track and component specs

### 7.1 Design tokens

| Token | Value |
|---|---|
| bg | `#050505` |
| ink | `#F4F4EF` |
| ink-dim | `rgba(244,244,239,.62)` |
| neon (accent) | `#62FF3B` |
| pink | `#FF4FD8` |
| Display font | **Anton** (uppercase, line-height .86–.92) |
| Body font | **Geist** 400/500/700 |
| Glass card | `rgba(8,8,8,.5)`, 1 px `rgba(255,255,255,.14)`, blur 16, radius 22 |
| Polaroid | `#F4F4EF` frame, 8 px padding, 30 px caption area, rotated a few degrees |
| ID card | `linear-gradient(135deg,#62FF3B,#C8FF9E 40%,#62FF3B 60%,#3DF2A0)`, black text, neon glow |

### 7.2 Layout (mobile first)
- **Each track** is a full-screen grid: row 1 is the **visual** (`1fr`, a size container, so visuals size with `cqw`/`cqh` or `onLayout`); row 2 is the **text**. Padding: top 72 + safe-area, bottom 36 + safe-area, sides 18. The title is `clamp(36px, 11vw, 60px)` Anton; body 15 px.
- **≥ 821 px:** two columns (text left, visual right), body 17 px, desktop index.
- **Header:** logo "RECAP, **PLEASE!**" plus two 44×44 icon buttons (Autoplay, Sound with an equalizer icon). Labels show from 600 px. In the Outro, the header gets a dark gradient behind it.
- **Controls:** every control is at least 44 px; inputs use 16 px text so iOS doesn't zoom. Use `touch-action: pan-y` on horizontal-drag surfaces (swipe deck, 360°) so vertical scrolling still works.
- A **"Demo data"** footnote exists only in the prototype; remove it in the app.

### 7.3 Text motion
- **Title words:** each word goes from opacity .06, blur 10 px, translateY .3em, scale .96 to rest, in 550–700 ms with `cubic-bezier(.2,.8,.2,1)`; the reveal follows the scroll formula.
- **Count-ups:** 1.3 s ease-out-cubic. They reset to 0 when the track is left, so they replay.
- **Bars:** width over 1.4 s with the same easing.

### 7.4 Track 01: radar + flying thumbnails
A radar circle sized `min(90cqw, 90cqh, 420px)` with 3 rings and a conic sweep (2.6 s/turn). The counter sits top-left (Anton 60–120 px, neon glow). Thumbnail polaroids have a play icon (34 px circle) and a duration badge.

### 7.5 Track 02: interactive question
The question comes from `unplacedClip` (rule 2). The two candidates are the sets overlapping the clip time at the two nearest stages. The answer writes the placement back and is remembered.

### 7.6 Track 04: song card
`peak` (rule 5) gives time, count and window. The song comes from rule 6. "Not this one" opens a 3-item chooser (the setlist neighbours).

### 7.7 Track 05: swipe deck
Card stack offsets are `translateY(min(k,3)·9px) scale(1 − min(k,3)·0.05)` for depth `k`. While dragging: `translateX(dx) rotate(dx/14 deg)`; stamp opacities are `max(0, dx/90)` and `max(0, −dx/90)`. On release, |dx| > 80 decides the card, otherwise it springs back. Keeping a card triggers a 12 ms haptic, skipping a 6 ms one. **Keepers feed track 11 and the Replay** (≥ 2 keepers, otherwise use the top 5 candidates).

### 7.8 Track 08: 360° Main Stage (look-around)

**Interaction (same in the prototype and the app):**
```
drag:    yawTarget = yaw0 − (dx / width) · π · 1.2         (pointer capture; horizontal only)
slider:  −180°..180° (or −90°..90° in 180° mode) → yawTarget
keys:    ← / → ±0.3 rad
mode:    180° clamps yawTarget to [−π/2, π/2]; 360° wraps
idle:    if no input for 4.5 s → yawTarget = sin(TR·0.18) · (360 ? 0.7 : 0.5)   (gentle auto-pan)
smooth:  yaw += (yawTarget − yaw) · (1 − 0.004^dt)
```

**Real app content.** Play an **equirectangular 360° video** of Main Stage for the user's moment (the top headliner set the user attended, ±30 s), mapped on the inside of a sphere: three.js `SphereGeometry(…).scale(−1,1,1)` + `VideoTexture`, via `expo-gl` (option A) or a WebView/web (option B). The camera rotates by `yaw` (and an optional gyro offset from `expo-sensors` DeviceMotion; ask for permission on iOS). The user's own picked clips from that minute float as small "screens" at the yaw they were filmed from (use the compass heading if the metadata has it, otherwise spread them across ±30°). Sources, in order:
1. **The organizer's 360° camera** at front-of-house, recording each headliner, time-coded. Recommended.
2. Later: a reconstruction from opt-in fan clips (server-side). Never without consent.

**Prototype / fallback stand-in: shader world `wp` (id 13).** Use it when no 360° footage exists.
- **Camera:** `rd = normalize(vec3(u·1.15, 1))`, pitched −0.07 rad, then yawed by `Y`. Azimuth `a = atan(rd.x, rd.z)`, elevation `e = asin(rd.y)`.
- **Stage** (|a| < 0.7, −0.035 < e < 0.4):
  - a lattice roof truss (diagonal lines `fract((a±e)·55)`) and side towers;
  - a framed **LED wall** (95×95 pixel grid with a radial pattern, pink/neon);
  - hanging **line-array speakers** with grilles;
  - **side IMAG screens** showing a dancing artist silhouette;
  - the **artist** on stage in a follow-spot;
  - **8 moving-head beams** sweeping down onto the crowd (`exp(−l·max(120 − 60t, 35))`);
  - **7 lasers** fanning up;
  - **CO₂ bursts** when B² is high;
  - lit haze.
- **Crowd (6 rows, back → front):**
  - Row `r` has height `H = .028 + .03r + .011r²` and top `.016 − .03r − .0065r²`; cells are `0.6H` wide with a per-row offset and per-person jitter and scale (.85–1.15).
  - Each person is a signed-distance silhouette seen from behind (`dancer()`): tapered torso, round shoulders, neck, head, and hair variants (long, bun, cap).
  - Five dance types are chosen by hash, all driven by `BT` with a ±0.09-beat personal offset:
    - **jumper:** `jump = |sin(πBT)|^1.4·(.12 + .1B)`, both arms up;
    - **fist-pumper:** the hand rises `0.3·exp(−6·fract(BT))`;
    - **filmer:** arm up with a glowing phone;
    - **hands-up waver:** both arms sway `sin(πBT/2)·.16`;
    - **groover:** side sway and lean `sin(πBT/2)·.08–.1`.
  - Heads nod on the beat.
  - Shading: near-black fill, a **rim light** from the stage colour (`smoothstep(−.09, 0, d)` inside the edge, stronger towards the stage), distance haze per row, and phone glow. Edges are antialiased with `px/(H·scale)·1.5`.
- **Left (a ≈ −1.9):** beach bars with warm string lights. **Right (a ≈ +1.9):** a Ferris wheel (rim, spokes, 16 rotating lights).
- **Behind:** a ground plane `z = 1.6/(−e)`, then sand → a moving shoreline `13 + 1.4·sin(0.42TR + 0.08x)` → wet sand → the **sea**:
  - Height is the sum of 5 directional waves travelling **toward the shore**: `Σ Aᵢ·sin(k·dot(q, dᵢ) − ωᵢ·TR)` with A = .32/.18/.12/.06/.035 and k = .35/.62/.9/1.7/2.9.
  - Normal by finite differences, faded with distance.
  - Fresnel `0.02 + 0.98(1 − n·v)^5` blending deep water with the reflected night sky.
  - **Moon glint** `pow(r·md, 220)·3`.
  - **Breaking foam bands** `smoothstep(.55, .95, sin(0.9·zone + 1.7·TR + noise))·exp(−0.12·zone)`.
  - Distance fog.
- **Time:** everything uses `TR` and `BT`, never the slowed `T`.

### 7.9 Track 09: Night rewind

**Data:** `points = [{tMin since 18:00, zone, x, y, clipId?}]`, time-ordered, plus the schedule per stage.
```
dot(t):  find i with points[i−1].t ≤ t ≤ points[i].t;  f = (t − t₀)/(t₁ − t₀);  pos = lerp(p₀, p₁, f)
lit path = polyline of points[0..i−1] + current pos;  full path is drawn dashed underneath
gap > 20 min between points → the segment stays dashed ("on the move")
pop-up:  the nearest point with a clip where |t − t_clip| < 14 min → mini polaroid at that point
on stage now:  for each stage, the set with start ≤ t < end, else "—"
clock = 18:00 + t   (wrap at 24:00);   slider 0..720 min;  ▶ plays at 55 min/s, ❚❚ pauses
```
**Map:** an SVG 300×200 stylised festival plan (MAIN top centre, CLUB right, BEACH bottom-left, a Ferris-wheel circle, the sea band at the bottom with a wavy shoreline). Map real GPS to this plan with an affine transform fitted to 3 reference points (the corners of the festival area).

### 7.10 Interlude
A big polaroid (`clamp(150px, min(46vw, 26vh), 240px)`), rotated −3°, with a play icon and a duration badge.

### 7.11 Track 11: Your summer in 15 seconds
```
cut length   = 2 beats @140 BPM = 0.857 s   → 15 s ≈ 17.5 cuts, cycling through the clips in order
preview      = crossfade-free hard cuts, each clip with a Ken Burns: scale 1.18→1, x −3%→0 over 0.9 s
timecode     = 00:ss / 00:15;  progress = elapsed mod 15 s
strip        = all candidate clips; tap toggles in/out of the cut (min 2); Shuffle = Fisher–Yates
export       = 1080×1920, 30 fps, H.264, 15.0 s; each clip trimmed to the cut length around its
               middle (or around its loudest audio onset if audio analysis is allowed for picked clips);
               soundtrack = the app's own 140 BPM loop (licensed songs only if the label allows);
               iOS AVMutableComposition + AVAssetExportSession / Android Media3 Transformer /
               or ffmpeg-kit; then the native share sheet.
```

### 7.12 Festival twin
A YOU avatar (neon disc) ↔ "92% same route" ↔ an anonymous id (dashed ring). Waving is mutual: a chat opens only if both wave.

### 7.13 Track 13: Festival ID card

**Layout** (top → bottom; nothing overlaps):
1. "FESTIVAL ID" · "BP 2026".
2. **Avatar + nickname row.** The avatar is a round badge, 76 px on the track card and 104 px centred on the Outro card, with a neon-chrome ring. Next to it: "AKA" (9 px, letter-spaced), the **NICKNAME** (Anton 26–50 px) and "Late night 99 + Headliners 92" (the two stats it came from).
3. **Rank stamp** on its own row: a black plate (#050505) with a 2 px metal-gradient border, the tier name in Anton 26–42 px with metal-gradient text (`background-clip: text`), and "TOP 3% · BP 2026" in neon 8 px. It's tilted −4° and **slams in** (scale 2 → 1, −14° → −4°, 0.6 s, `cubic-bezier(.2,1.6,.4,1)`).
4. Four stat bars (label · bar · value).
5. "↻ Reroll nickname" button, below the card.

**Metals:**
- **Legendary**, the default, matching the card: neon chrome `#fff → #d9ffcc → #62ff3b → #1f5c12 → #eaffe2 → #62ff3b → #2a7a17`.
- **Gold:** `#fff1b8 → #e0b13d → #7a5510 → #f5d77d → #8f6516`.
- **Platinum:** silver `#fff → #c9ced6 → #5d6470 → #eef1f5 → #8b929d → #3a3f47`.
- **Diamond:** icy `#fff → #bdefff → #3a8fb7 → #e6fbff → #6cc4e8 → #1d4d66`.
- **Mythic:** iridescent `#ff9be8 → #b6a4ff → #7af7e3 → #fff3a8 → #ff7ad6`.
- **Bronze** and **Silver**: analogous metal gradients.

**Avatar art.** A front-facing animal head in a "glowing spirit animal" style: a dark furry head (vertical gradient `#25432f → #0d1a12 → #050a07`, fur-strand noise texture, hairy displaced edges, radial shading), neon-white **glowing eyes** with small **lightning bolts** from their outer corners, a light muzzle, a dark nose, and an animated **neon flame aura** behind (turbulence-displaced, slowly evolving). The prototype draws 4 original SVGs (`PARTS` + `avSvg()`): Wolf, Lion (with mane), Tiger (stripes), Cheetah (spots + tear marks). **For the app, commission or generate your own illustrations in this style (team-owned rights, never images found online)**: one per animal, recoloured per tier (green by default), exported as transparent PNG/WebP @3×, with the aura as a separate animated layer in code.

### 7.14 Track 14: vote
The 4 options come from rule 12. The write-in is trimmed and limited to 40 characters; render user text with `textContent`, never as HTML. One vote, then locked.

### 7.15 Outro (a normal scrolling section)
1. **"OUTRO"** neon pill, then **"That's a wrap."** (Anton 64–140 px, "wrap." neon), then "**5 days · 14 sets · 212 clips.** One summer, rebuilt on your phone. …".
2. **Your cards:**
   - A horizontal scroll-snap deck (`scroll-snap-type: x mandatory`; on RN a `FlatList` with `pagingEnabled`/`snapToInterval`).
   - ← / → buttons, arrow keys and dots. The centred card is full size; the others are at opacity .55 and scale .94. Mouse tilt applies on desktop only.
   - Cards are 9:14, radius 24:
     1. **Replay, Please!** poster: thumbnails + 31h / 14 / 05:12.
     2. **Festival ID**: same as 7.13, follows the reroll.
     3. **Song of your summer**: a spinning vinyl over the art, the title in pink, an equalizer.
     4. **Main character**: off-white card, "YEAT · 61 clips", "Plot twist" stamp.
     5. **Your summer in numbers**: 31h, 82 %, 92 % twin, 05:12.
   - **"Share this card"** renders the centred card to a PNG (`react-native-view-shot`) and opens the share sheet. **"Copy my story"** copies a text summary.
3. **Replay playlist:** the confirmed song first, then the Interlude artist, then top artists. "Save playlist" (Spotify / Apple Music, if connected), otherwise copy.
4. **"Next year, you're coming."** (neon block):
   - a live countdown to **7 July 2027 16:00 local** (days / hrs / min / sec, ticking each second);
   - "**Priority access unlocked.** Buy 2027 tickets 24 h before everyone else — same price. Send your recap to a friend and they get the same window.";
   - "Copy invite for a friend".
   - This sits behind the feature flag `recap.priorityAccess`. It's **not a discount**.
5. "↺ Replay from the start" and "Nothing left your phone. Only time and place travelled."

### 7.16 Sound
The prototype synthesises a 140 BPM trap loop with WebAudio (`initAudio/kick/nz/sched`): 808 kicks on 16th-steps 0, 7 and 10 (sweep 160 → 42 Hz), a clap on step 8, hats on 8ths with a roll in bar 4, and a low-passed detuned-saw pad with an LFO on the filter. **In the app, ship a pre-rendered loop** (`recap-beat-140bpm.m4a`, seamless) and derive `BT` from the playback position. Sound starts only from a tap. Without sound, the beat clock still runs from time, so the 360° dancers move.

---

## 8. `computeRecap()`: rules and formulas

All rules are pure functions, unit-tested with fixture timelines. Inputs: `items[]` (picked + metadata-only), `stages` (GeoJSON polygons with a `front` sub-polygon), `schedule`, `setlists?`, `aggregates ☁`.

```ts
type Item = { id: string; kind: 'photo'|'video'; t: Date; durationSec?: number; lat?: number; lon?: number; picked: boolean };
type RecapData = {
  clipsPlaced: number; topStage: StageId; hoursAtStages: number;
  unplacedClip?: { id: string; candidates: [SetRef, SetRef] };
  mainCharacter?: { favourite: ArtistCount; mostFilmed: ArtistCount };
  peak?: { t: string; night: number; count: number; windowMin: 5; stage: StageId; set?: SetRef };
  songGuess?: { title: string; artist: string; alternatives: string[] };
  swipeCandidates: string[];  keepers: string[];
  zoneHours: Record<StageId, number>;
  squad?: { name: string; setsTogether: number; closestMeters?: number; meetAt?: {x:number;y:number} }[];
  mainStage360?: { videoUrl: string; at: string; night: number; artist: string; myClipYaws: { id: string; yawDeg: number }[] };
  nightRewind?: { night: number; points: { tMin: number; zone: StageId|'walk'; x: number; y: number; clipId?: string }[]; schedule: Record<StageId, [number, number, string][]> };
  rememberThis?: { clipId: string; t: string; night: number; stage: StageId; artist: string; minutes: number; score: number };
  supercut: { clipIds: string[]; bpm: 140; beatsPerCut: 2; durationSec: 15 };
  twin?: { anonId: string; overlap: number; sharedSets: number };
  festivalId: { nickname: string; from: [StatKey, StatKey]; animal: Animal; tier: Tier; topPercent: number; stats: Record<StatKey, number> };
  voteOptions: string[];
  topArtists: { name: string; stage: StageId; day: string }[];
  outroNumbers: { days: number; sets: number; clips: number; latestOut: string; percentileOutRaved?: number };
  priorityAccess?: { code: string; opensAt: string };
};
```

1. **Placement.** `stage = pointInPolygon(lat, lon, stages)`, else `'walk'`. A video spans `[t, t + duration]`. `set = schedule.find(s => s.stage === stage && s.start ≤ t < s.end)`. Process items in batches of 6.
2. **Unplaced clip** (track 02): a picked item with no GPS (or GPS accuracy > 50 m) whose time overlaps sets on two stages becomes a question with those 2 sets.
3. **Hours at stages:** sort items; for consecutive items at the same stage, add `min(Δt, 45 min)`; add 10 min per isolated item. **Zone hours** use the same method per zone.
4. **Main character:** `favourite` = the user's in-app favourite artist (or the most-scheduled one). `mostFilmed` = the artist with the most items during their sets.
5. **Peak:** a sliding 5-minute window with the most items (ties → later). Show it only if count ≥ 3.
6. **Song:** look up `setlists[peak.set]` for the song whose estimated window contains the median item time, and offer the 2 neighbours as alternatives. (Optional later: on-device audio fingerprinting of *picked* clips only, with ShazamKit, sending only the fingerprint.)
7. **Swipe candidates:** picked clips first, ranked by (at a set) + (night variety) + (video > photo) + (duration 5–60 s). Top 12.
8. **Squad Sync:** mutual opt-in. Exchange only `(stage, 5-min slot)` timelines. Together = same stage and slot. `setsTogether` = distinct sets with ≥ 1 shared slot. `closestMeters` only if both share raw GPS.
9. **Remember this one?** Score each attended set +1 per signal:
   - ≤ 2 items at it;
   - dwell < 15 min;
   - set time between 01:30 and 05:00 or on the last day;
   - artist not in favourites or the personal schedule;
   - no picked item from that set.

   Take the max score (ties → latest). Show it only if the score ≥ 3; the thumbnail uses a picked item if one exists, otherwise the time/stage card.
10. **Night rewind:** choose the night (18:00 → 06:00) with the most located items. Points are those items (zone centroids on the map plan, or real GPS via the affine transform). Merge items under 5 min apart at the same zone.
11. **Festival twin ☁:** upload an anonymous vector (zone per 15-min slot). Server: nearest neighbour by Jaccard overlap; return it only if ≥ 0.70.
12. **Vote options:** related artists of the user's top artists, minus the announced lineup, top 4. Write-ins are normalised (trim, case, diacritics), matched server-side, and unknown names are moderated.
13. **Festival ID stats** (raw values → percentile ☁ among all users, 0–100):
    - **Late night** = share of items after 02:00 (02:00–06:00).
    - **Headliners** = attended headliner sets / all headliner sets on the user's days.
    - **Front row** = share of stage-time items inside the stage's `front` polygon (~15 m). GPS is ±5–10 m, so it's approximate; require ≥ 2 items.
    - **Distance** = Σ haversine(consecutive located items, Δt < 90 min), in km (a lower bound).

    Other stats you may swap in, all computable from the same inputs:
    - **Stage hopper:** distinct stages per night.
    - **Marathon:** hours from the first to the last item per day.
    - **All days:** days present out of 5.
    - **Sunrise:** items 05:00–06:30 near the shore.
    - **Beach time:** hours in beach zones.
    - **Hype:** maximum items in 5 min.
    - **Director:** total minutes of video.
    - **Loyalty:** share of time at the top stage.
14. **Nickname:** rank the 4 stats; the nickname is `adjective(2nd) + animal(1st)`.
    - Animals: Late night → **Wolf**, Headliners → **Lion**, Front row → **Tiger**, Distance → **Cheetah**.
    - Adjectives: Late night → **Midnight**, Headliners → **Electric**, Front row → **Fearless**, Distance → **Wild**.
    - Mythic tier → the adjective becomes **Mythical**.
    - **Reroll** cycles `[(1,2), (2,1), (1,3), (3,2), (2,4), (4,1)]` (by rank) and never uses random words. The avatar shows the pair's animal. Persist the chosen nickname.
15. **Tier** from the mean of the 4 percentiles: < 40 **Bronze**, 40–65 **Silver**, 65–85 **Gold**, 85–93 **Platinum**, 93–97 **Diamond**, 97–99.5 **Legendary**, ≥ 99.5 **Mythic**. `topPercent = 100 − meanPercentile`, rounded up.
16. **Priority access:** a server-issued, account-bound code valid from 24 h before general sale. An invited friend gets their own code. Feature-flagged.

---

## 9. Privacy and permissions
- Photos and videos **never leave the device**. Only coarse derived data is shared: zone + time slot (Squad Sync, mutual opt-in), the anonymous route vector (twin), stat raw values (percentiles) and votes.
- Ask for permissions in context, with a one-line reason:
  - **media library** at the pick step;
  - **full library metadata** as an optional "Make my recap more accurate" step;
  - **motion sensors** only if gyro look-around is enabled.
- The user can hide any track or card before sharing. Squad names come from the in-app friends list only.

## 10. Performance budget
- The canvas runs at **DPR 1** on phones and ≤ 1.5 on desktop. Lower the render scale adaptively: if the average frame time over 90 frames is above 25 ms, scale −0.15, down to 0.55.
- fbm octaves: 3 on phones, 5 on desktop. `mediump` precision where allowed.
- Only 2 worlds are evaluated per pixel, during transitions. The 360° world is the heaviest (crowd: 6 rows × 3 candidates × SDF), so keep it only on its track.
- Scrolling only animates transforms and opacity, never layout.
- Pause rendering, the audio and the timers when the screen is hidden or the app is backgrounded.
- Targets: 60 fps on an iPhone 12 or Pixel 6, ≥ 45 fps on a mid-range Android.

## 11. Accessibility
- Reduced motion (section 5.5); 44 px targets; visible focus.
- The shader canvas is hidden from assistive tech, and each track has a label ("Track 05 · Swipe your summer").
- The swipe deck and the 360° view have button and slider alternatives (already in the spec).
- Every animated number has a final text value for screen readers.

## 12. Files to create (suggested)
```
features/recap-v2/
  RecapStoryScreen.tsx        ShaderBackground.tsx      shaders/recap.sksl (or recap.frag.glsl)
  useRecapScroll.ts           useReadingCalm.ts         useBeatClock.ts      recapAudio.ts
  tracks/ Hero.tsx Intro.tsx T01Reconstruct.tsx T02Hours.tsx T03MainCharacter.tsx T04Song.tsx
          T05Swipe.tsx T06HomeBase.tsx T07Squad.tsx T08Pano360.tsx T09NightRewind.tsx
          T10Remember.tsx T11Supercut.tsx T12Twin.tsx T13FestivalId.tsx T14Vote.tsx Outro.tsx
  components/ Polaroid.tsx GlassCard.tsx WordReveal.tsx CountUp.tsx StatBars.tsx RankStamp.tsx
              AnimalAvatar.tsx ShareCardDeck.tsx Countdown.tsx SegmentedProgress.tsx
  compute/ placement.ts hours.ts peak.ts song.ts swipe.ts remember.ts nightRewind.ts
           festivalId.ts tiers.ts nickname.ts squad.ts twin.ts index.ts  (+ __tests__)
  export/ supercut.ts shareCard.ts
  data/ stages.geojson schedule.json setlists.json mapPlan.json
assets/ recap-beat-140bpm.m4a  avatars/{wolf,lion,tiger,cheetah}@3x.webp
```

## 13. Milestones

| | Goal | Done when |
|---|---|---|
| **M0** | Inventory + decision A/B, feature flag `recap.v2` | `docs/recap-inventory.md` exists; the flag toggles v1/v2 |
| **M1** | **Demo path:** prototype running inside the app (WebView, option B), fed by real `RecapData` for the existing 20 picks | Scroll story runs on device with real numbers; missing tracks skipped |
| **M2** | `computeRecap()` rules 1–16, with unit tests; metadata scan permission flow | Tests green; numbers match fixtures |
| **M3** | Interactions wired natively: share card PNG, supercut export, playlist, vote/write-in, invites, haptics | Each button produces its real effect |
| **M4** | Native port (option A) of the engine + shader + tracks (if A was chosen) | Parity with the prototype at 60 fps on iPhone 12 |
| **M5** | 360° real video player + backend pieces ☁ (percentiles, twin, squad, priority access) | Acceptance criteria all checked |

For the hackathon, **M1 + the parts of M2 that feed visible numbers** are enough for the demo.

## 14. Acceptance criteria
- [ ] At 360×640, 375×667 and 390×844: every track's visual and text fit, nothing overlaps, and there's no horizontal scroll.
- [ ] Scrolling forward and back replays every transition (green rim, zoom, swirl, RGB split; no hard cuts), count-ups and fills.
- [ ] Background lines never pulse on the beat. Stopping to read for ≥ 0.5 s slows the background to a gentle undulation within ~1 s, and scrolling restores it.
- [ ] 360°: horizontal drag and the slider both turn the view smoothly, vertical swipes still scroll the story, 180° clamps, it auto-pans when idle, and people dance at real tempo even while reading.
- [ ] Swipe: drag and buttons both work, the keepers change the 15-second cut, and haptics fire.
- [ ] Night rewind: the slider moves the dot, lights the path, shows clips near their time and updates who's on stage; ▶ plays the night.
- [ ] Supercut: exports a 15 s 1080×1920 video cut every 0.857 s, and the share sheet opens.
- [ ] Festival ID: the avatar and nickname come from the two strongest stats, Reroll cycles them (and the avatar), and the rank stamp sits on its own row without covering the stats.
- [ ] Vote: options or a write-in, locked after one vote, and a write-in shows as "your pick".
- [ ] Outro: part of the normal scroll; the cards swipe with snap; "Share this card" exports a PNG; the countdown ticks; priority access hides when its flag is off.
- [ ] Tracks without data are skipped and the numbering stays continuous. No number on screen is a placeholder.
- [ ] Sound only starts from a tap. The app works fully without sound.
- [ ] Media is never uploaded. Permissions are asked in context, and the app degrades gracefully with Limited access.
- [ ] Reduced motion: no wipes, no intro, calm background.
