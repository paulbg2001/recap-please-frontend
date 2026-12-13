# Recap inventory (M0)

## Stack

- Web app: Vite 8, React 19, TypeScript, Tailwind v4, Vitest. No React Native, no Expo, no native shell.
- Backend: the separate repo `recap-please-backend` (Spring Boot, PostgreSQL). Every route needs a JWT; guests get one automatically.
- No router: `src/App.tsx` is a state machine of screens (`intro → prep → loading → [ambiguous] → story`).

## Decision: path B (web)

There is no native app to port to, so the scroll story runs as a web screen in React, with the prototype's WebGL shader.
There is no WebView bridge: the page already has the data, and the "web → native" events are plain browser calls.
M4 (the Skia port) does not apply.

## Where the media and its metadata come from

| What | Where |
| --- | --- |
| Picker | `src/upload/pickPhotos.ts`: `<input type="file" multiple accept="image/*,video/*">` |
| Photo time, GPS, orientation | `src/upload/readShot.ts` with `exifr` |
| Video time, GPS, duration | `src/upload/videoMeta.ts` (reads the `moov` box only) |
| Thumbnails | `Shot.url` (small), `Shot.bigUrl` (~720 px, made after loading) |
| Sent to the backend | `PhotoPoint` only: time, GPS, duration. Never a file |

A web page cannot scan the photo library, so the optional metadata scan (brief, section 2.2) does not exist here.
Everything runs on the picked files, which is the brief's own "user declines the scan" case.

## The existing recap (v1)

`src/story/`: `StoryPlayer` plus the slides Hours, Quiz, Sets, Crowd, Stages, Late, Peak, Persona, (Rarest), Playlist, Final.
It stays in place behind the flag.

## Reused

- The whole pick → read → match → create recap flow, `Ambiguous`, My Profile and share links.
- `recapViews.ts` (nights, top artists), `map/mapTransform.ts` (affine fit, distances), `lib/format.ts`, `spotify/plan.ts`, `share/share.ts`.

## The flag

`recap.v2`, in `src/recap-v2/flags.ts`. The first one set wins:

1. `?recap=v1` or `?recap=v2` in the address (remembered on that device)
2. `localStorage['recap.v2']` = `true` or `false`
3. `VITE_RECAP_V2` at build time
4. on

`recap.priorityAccess` works the same way (`VITE_RECAP_PRIORITY_ACCESS`) and is off. The organizer turns priority access on
in /admin/recap (with the sale date), which wins over the flag; the same page sets the countdown, dates, place and tickets link
of the outro (`GET /api/recap/settings`, defaults in `src/recap-v2/nextYear.ts`).
The artists fans vote from are set in /admin/fans; until the organizer saves a list, `related-artists.csv` is used.

## Data we do not have

The story always has all 14 tracks. A track without its data says what is true instead, or what would fill it
(`tracks/index.ts`, `compute/fallbacks.ts`). Numbers are never filled in.

| Missing | Effect on a real recap |
| --- | --- |
| Setlists, until `setlists.csv` is imported (/admin/program, "Upload setlists") | Track 04 shows the peak and the set, without a song; no "Song of your summer" card |
| Favourite artist in the app | Track 03 compares with the artist booked for the most sets, and says so |
| Headliner flag in the program | Every Main Stage set counts as a headliner set |
| `front` polygon per stage, until the organizer draws it (/admin/map, a stage, "Draw front row") | No "Front row" stat |
| Percentiles, with fewer than 10 other real fans | No rank stamp (tier, top %); the ID shows the raw values |
| Friends list | Squad Sync counts the sets in common with friends added by their recap link (`squad.ts`), kept on this phone |
| Fans' routes | The twin is compared by sets, not by route: `GET /api/recaps/{id}/twin`, only among real fans with shareStats |
| The clips, when a recap is reopened or opened from a link | Tracks 05 and 11 ask for them; the others use the saved sets |
| 360° footage | Track 08 plays the videos listed in `src/recap-v2/data/footage.ts`; with none for the fan's concert it uses the animated stage, and says so |
| A real source of related artists | Track 14 suggests names from our own list, `related-artists.csv` in the backend |
| `crowd.percentile` | The backend assumes a crowd when it has under 20 recaps, so "fans you out-raved" is not shown |

## Milestones

| | State |
| --- | --- |
| M0, M1, M2 | Done. The metadata scan is the part of M2 a web page cannot do |
| M3 | Done: share card PNG, 15-second MP4, playlist copy and Spotify links, vote, invites, haptics (Android only) |
| M4 | Does not apply (path B). The old story is still there, behind the flag |
| M5 | Vote with suggestions, percentiles with the rank, waves between twins, priority codes (flag off). The rest is below |

In the backend: the vote (`POST /api/votes`, `GET /api/votes/mine`, `GET /api/admin/stats/votes`), the answer of track 02
(`PUT /api/recaps/{id}`) and the percentiles (`PUT /api/recaps/{id}/stats`, only with shareStats).

Still needed for M5: 360° footage from the organizer, a friends list for distances in Squad Sync, the real setlists, and the date of the ticket sale (/admin/recap) before priority access goes on.
Of section 8, rules 8 and 11 are simplified as above, and rules 12 and 16 are computed by the backend.

## Known differences from the brief

- The shader is one program per world, drawn in two passes. As a single program it took 165 s to link on Windows (Direct3D).
- The plan of Night rewind does not use an affine fit: the three stages lie almost on one line, so GPS error exploded.
- The 360° world has no colour split during transitions: it is too heavy to draw three times.
- The old Persona screen is not in this story (the brief replaces it). My Profile shows the festival ID, the same card as the story; the Persona only with `recap.v2` off.
- Cards can be hidden from the outro's deck, on that phone. Single tracks can't.
- The sound is made in the browser, not played from a file. The playlist is copied or opened in Spotify, not saved there.

- Hours follow rule 3 (gaps of at most 45 minutes). My Profile and shared links use the backend's number, so they can differ.
- A set also owns the 15 minutes before and after it, as in the backend, so both place a clip on the same set.
- Gaps between clips count only within the same festival night.
