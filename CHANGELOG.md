<!-- NEXT -->

### New

- **Transparent background for the keys** (*Background of all keys* in the settings of every key): the background picture of your Stream Deck page shows through, symbols and texts get a soft shadow so they stay readable. One choice for all keys of the plugin, black stays the default. Keys filled by a cover look as before.
- **Volume and Group Volume dials with a transparent background:** the ring and the texts get the same soft shadow, so they stay readable on a bright touch strip. In a Panorama, the effect is now drawn over your touch strip's background instead of a black one.

---

## [0.5.2] — 2026-12-27

**Several favorites on one key,** your own choice for the Favorites dial, and errors that say what is wrong.

### Before you update

- **Your keys and dials keep their settings.** A Play Favorite key with one favorite works as before: a short press plays it.
- Requires Stream Deck 7.1 or later, as 0.5.0 did.

### New

- **Play Favorite with several favorites:** switch on as many as you like and put them in your order. **Short presses look through them** (cover, name and dots) without playing anything, **holding the key** for half a second plays the one shown. After 5 seconds without a press, the key goes back to the favorite that is playing.
- **Favorites dial with your own choice:** decide which favorites it shows, and in which order (*More settings* → *Favorites*). Without a choice it shows all of them, as before.
- **The list of favorites in the settings** shows the covers and has a search field.

### Changed

- **Errors say what is wrong,** on all keys and dials: a red disc with a symbol (no connection, no answer, can't be played, not possible) that shrinks into the small error badge in the corner and stays for 5 seconds. Only a Volume dial with the *Bar* look keeps Stream Deck's yellow triangle.
- **Keys confirm in the plugin's own look** (Play Favorite, Multi-Control): a check mark that draws itself over the darkened cover, instead of Stream Deck's green check.

### Fixed

- **OpenDeck** (Stream Deck software for Linux): the settings could stay on "connecting" with empty lists. They now get their answers.

---

## [0.5.1] — 2026-12-18

**Two new options for the Volume dial and the Group Volume dial,** from Jan's idea (#9). Thank you!

### New

- **"Bar" look** (*Volume as* → *Bar*): name, speaker symbol, percentage and a bar in Stream Deck's own layout, the one of Elgato's Volume Controller, on your touch strip's own background. Muted, the speaker is struck through and the value says MUTE. Because it is a different type of layout, a Bar dial has no Panorama effect.
- **Transparent background** (*Background* → *Transparent*) for Pie, Ring and Open ring: your own touch strip background shows through, as long as the dial does not take part in the Panorama. Black stays the default.

### Changed

- The tooltips of all actions say what each one does (Track Control no longer claims to control the volume).
- New symbols for *Bar* and *Open ring* in the settings.

---

## [0.5.0] — 2026-11-25

**A big update:** the keys and dials are rebuilt on a shared foundation with the other Rocklobster plugins, the settings panels are new, lists scroll, and the Panorama spans the dials of other plugins.

### Before you update

- **Requires Stream Deck 7.1 or later** (runs on Node.js 24, like the other Rocklobster plugins).
- **Your keys and dials keep their settings.** Nothing is deleted, so going back to 0.4.10 still works.
- **Changed:** a row of dials has **one** Panorama effect now. Two different effects side by side in one row become one effect for the row (the Panorama Effects dial's effect wins).
- The plugin listens for the speakers' events on port 6329 as before, or on the first free port from 52329 up when Windows has reserved 6329. If you use a firewall rule for the speakers, it may have to allow that port.

### New

- **New settings panels**, as in Music Assistant Controller: shorter, with tiles and switches instead of dropdowns, in English, German and Spanish. Dials with a Panorama effect get a settings window for it ("More settings …"). At its end, **Diagnostics**: the end of the plugin's log, a report to copy (tokens, passwords and e-mail addresses hidden), "Show log file" and "Report an issue".
- **One look for all keys:** one symbol size, every error the same red badge in the top left corner, and an hourglass while a command takes longer than 2 seconds (for example Music Assistant starting a Spotify playlist). A long key name breaks onto two lines.
- **Keys in colour:** the Play/Pause, Playback Control, Volume and Multi-control (Line-In) keys have a **Colour**: **Grey** (as before, the default), **Cover**, **Like Panorama** (the row colour of this Stream Deck) or a **fixed** colour.
- **Play/Pause key:** two icons at the top to choose (your own icon, the music service's logo or the battery). Paused, it keeps the cover, dimmed, with a play symbol. **Double tap = next, triple tap = previous** (from GitHub #4, off by default; with it on, a single tap waits 0.3 s, adjustable). The device name is the key's Stream Deck title now, so its size and colour are set in Stream Deck's title settings.
- **Playback Control key:** new look ("on" with a tinted plate, "off" with its own icon). **Seek with Next/Previous:** hold the key to switch it to seeking; every tap then jumps by 5, 10, 15 or 30 seconds, quick taps add up. Next/Previous now act on release.
- **Volume key and dials:** the volume as **pie, ring or open ring**, with an icon of your choice in the ring (for example a sofa for the living room). The step is adjustable; the preset key lights up while the volume is at it; muted, the ring turns grey with a red speaker.
- **Track dial:** rotating seeks in seconds (5 / 10 / 15 / 30 per tick) instead of five percent, a push skips, a tap plays or pauses; a calmer equalizer. Gone: font colour and size and the scroll speed.
- **Favorites and Queue dials as a scrolling list:** the selected entry in the middle, gliding one entry per click; what plays in green with a small wave; a switch "Show covers". The Queue dial rests on the playing track and follows it.
- **Favorites dial when idle:** a card with what plays and where it comes from (the favorite, playlist, album or station). A tap plays or pauses, a push starts that favorite again. Replaces the cover mosaic.
- **Panorama:**
  - **The row's colour** is set in the Panorama section: **Cover** (the active speaker or one speaker), **fixed** or the effect's own.
  - **Two new effects** (an idea from GitHub #6): **Colour** (the row's colour, optionally fading to dark across the row) and **Image** (a picture across the whole row, from a file or a web address such as a webcam, animated GIFs, Fill / Fit / Stretch, an optional slow zoom and pan).
  - A switch **"Soft backing behind ring and text"** (on as before).
- **Works with the other Rocklobster plugins** (local only, see the README):
  - The Panorama spans the dials of other plugins in the same row, for example Music Assistant Controller, and track info and lyrics run across them in step.
  - The Play/Pause, Playback Control and Volume keys and the Track and Volume dials can control **Active player** (the speaker that started playing last) or a player of another plugin, such as Music Assistant's players or music on your computer (with System Audio Controller).
  - Sonos Controller shares its speakers and groups ("Kitchen + 2") with the other plugins and carries out their commands.
- **When a call starts on this computer** (Teams, Discord, Zoom …, through System Audio Controller): per speaker **Nothing**, **Pause** or **Lower**; afterwards it plays again and the volume comes back. Off by default.
- **Music Assistant on a Sonos speaker:** keys and dials show its track, cover and colour at once (the speaker itself reports them 20–40 s late), and play/pause, next and previous go to Music Assistant.
- **New tracks show within 2 seconds** (title, cover, colour), also for Spotify and radio started in the Sonos app.
- **Volume key and dial:** a hint that "Active player" (a group) changes the volume of the whole group.

### Fixed

- **The plugin slowed down other Sonos apps while your PC was on a VPN** or on another network than the speakers: the speakers then delivered their updates to *every* app (Home Assistant, Music Assistant, …) 20–40 seconds late. The plugin now only subscribes with an address on the speakers' own network.
- **A line-in source (Sonos Port) could crash the plugin** with one malformed event. That event is dropped now.
- **No live updates when Windows had reserved port 6329** ("listen EACCES"; Hyper-V, WSL and Docker reserve ports): the plugin takes a free port now (see *Before you update*).
- **A Favorite started while Music Assistant was playing on the group only stopped the music.** The plugin now starts the loaded queue again if the speakers stop by themselves right after the start.
- **The Queue dial showed the old album's tracks after another Favorite started** (GitHub #7), and an old queue while Music Assistant played.
- **The deck lagged by seconds while covers were animated:** covers went to Stream Deck at full size in every frame. They are shrunk once now.
- A speaker that joined another group stayed a group of its own on the deck; group names now follow joining and leaving within seconds.
- Speakers stayed "not playing" after a speaker was restarted and the group set up again.
- A bonded sub or surround counted as a speaker of its own right after discovery.
- Less noise in the log: an unreachable speaker address is logged once, and no more cover requests to addresses that aren't one.

---

## [0.4.10] — 2026-09-04

- **Fixed playing favorites from TIDAL** (and other streaming services — Amazon Music, Apple Music, Deezer): playlist and album favorites previously failed to play, and radio-style favorites (e.g. an artist radio) could show an error and do nothing. Both are now fixed.
- Fixed favorites occasionally failing to play when the target speaker was grouped under a different room (this affected Spotify favorites too).
- The Play Favorite list now hides a couple of non-playable "browse category" entries Sonos sometimes adds to your favorites on its own (e.g. "Trending Now"), and also picks up radio stations saved to Sonos' separate "My Radio Stations" list.
- Reduced log noise for a speaker that's known to be offline.

---

## [0.4.9] — 2026-08-29

- Renamed to "SONOS Controller" — no functional changes from 0.4.8.

---

## [0.4.8] — 2026-08-29

- **Fixed the plugin latching onto the wrong Sonos system.** If your own speakers were briefly unreachable at startup (e.g. a coordinator asleep) and another Sonos household was visible on the network — over a VPN, a guest network, at a friend's place — the plugin could adopt *that* system instead: wrong favourites in the Favorites Dial, and the Group Volume Dial coming up blank. It now locks onto your household on first run and won't switch to a foreign one. To deliberately move it to a different system, enter a speaker IP from that system in a dial's manual-IP field.
- Offline speakers on the dials read better: a dial running a Panorama effect now keeps the effect visible with a clear "speaker offline" overlay instead of blanking, and a group whose speaker can't be found at startup is now correctly shown as unavailable rather than stuck at 0%.

---

## [0.4.7] — 2026-08-26

- docs: link the Elgato Marketplace listing in the README
- fix: GroupVolumeDial group display — live updates and correct counts around bonded stereo pairs

---

## [0.4.6] — 2026-08-18

- **Fixed a crash on startup** affecting the packaged plugin on some systems — a native dependency was never actually being included in the shipped package, so the plugin could fail to load at all depending on the machine. If v0.4.5 didn't run for you, this fixes it.
- Track Control Dial's cover art is now shown in full instead of being cropped, which was especially visible on non-square artwork (e.g. some internet radio stations' banner-style images)
- Slightly faster default animation speed for the Particles panorama effect

---

## [0.4.5] — 2026-08-17

- test: add targeted tests for PanoramaOrchestrator, SonosGroupController, SonosDeviceController
- refactor: extract ControllerLease, migrate 8 actions off hand-rolled controller lifecycle
- fix: solo Panorama dials never picked up cover-art dominantColor
- fix: log why a cached/manual discovery IP failed instead of swallowing it
- fix: reduce Panorama Effects background CPU usage
- docs: explain why the VLAN fallback works in Network Notes
- docs: document the manual speaker-IP fallback for VLAN setups
- feat: add manual speaker-IP fallback for SSDP-blocked networks (VLANs)
- docs: fill in two missing settings, correct install instructions

---

## [0.4.4] — 2026-07-18

- **Multi-Control key** — a new action for Line-In switching (with an optional fade) and a live Battery status display for portable speakers (Roam/Move)
- Previous now restarts the current track instead of skipping to the previous one when pressed within the first few seconds
- Much more resilient to flaky, sleeping, or briefly offline speakers: discovery now recovers on its own if it ever stops responding, unreachable speakers are detected faster and more reliably across every key and dial, and a speaker being asleep or in standby (e.g. a Roam saving battery) no longer wipes a saved Multi-Control setting or gets treated as permanently gone
- Fixed several cover-art and playback issues: Queue Dial occasionally showing the wrong track's art mid-change, a broken cover URL causing a fetch storm, and NAS/CIFS folder favorites failing to play
- Smoothed out group fade-out timing drift and fixed dial rotation being ignored while a fade was in progress
- Reduced a rare source of input lag from Stream Deck's own tile refreshes triggering unnecessary rebuilds behind the scenes

---

## [0.4.3] — 2026-07-15

- fix: Queue Dial panorama color race; hide progress bar for unknown duration
- fix: fake fade-out starting from 0 on the second+ fade
- feat: fake-smooth volume fade-out on Volume/Group Volume Dial and Volume Key
- Update CONTRIBUTING_EFFECTS.md with testing notes
- Update README with improved action descriptions
- docs: correct typo in Stream Deck+ XL description
- docs: fix empty 0.4.2 changelog entry

---

## [0.4.2] — 2026-07-14

- **Favorites Dial** can now show a Panorama effect background instead of the cover mosaic — a centered heart icon (filled while playing, outlined while paused), with a Left/Center/Right alignment setting
- **Play/Pause key**: optional progress bar at the bottom of the key, tinted to the cover's dominant color
- Panorama Effects Dial: title/artist text now truncates with an ellipsis instead of running off the group's edge, and crossfades smoothly on track change instead of snapping
- Fixed a bug where a track title containing `&` (or other XML-special characters) broke the Play/Pause key and Play Favorite key's cover art entirely
- Fixed the Panorama Effects Dial's track-info text disappearing when a non-Particles dial (Track/Volume/Group Volume/Favorites) sat at the right edge of a panorama group
- Cleaned up stray duplicate encoding markers in several Property Inspector files

---

## [0.4.0] — 2026-07-13

### New

- **Queue Dial** *(Stream Deck+)* — browse the current queue as a cover-art carousel, press to jump straight to a track, auto-return to now playing
- **Diagnostics Dial** *(Stream Deck+)* — live WiFi signal sparkline and connection details for the selected speaker
- **Fade out for favorites** — Play Favorite and Favorites Dial can fade the whole group down (2–8 s) before switching, then restore every speaker's own volume, so a line-out zone keeps its level and playlist changes never hard-cut
- **Battery indicator** — Track Dial and Play/Pause key can show a battery badge for portable speakers (Roam, Move): `Off`, `Warning`, or `Always`

### Improvements

- Covers now change practically in sync with the track: the next queue track's art is prefetched, and all cover fetches are deduplicated, throttled per speaker, and time-bounded
- Unreachable speakers show a clear speaker-off icon on every key and dial, retry their setup automatically, and fully recover the moment they're back online
- Panorama track text: the background pill behind the title is now sized with real font metrics instead of a rough estimate — no more oversized box sticking out left of long titles
- The plugin now unsubscribes cleanly from speaker events on shutdown, keeping event delivery fast across plugin restarts

### Fixes

- Grouped speakers: Next/Previous reliably target the group coordinator, and grouped members' covers no longer fail to load
- A failed device discovery at startup no longer breaks device lists and covers for the whole session — discovery retries until it succeeds
- Play/Pause key no longer defaults its cover art to hidden; Track Dial's full-bleed cover no longer squished

---

## [0.3.2] — 2026-07-10

### Panorama Effects

- Fixed picking a new effect on a solo dial (no adjacent same-effect neighbor) sometimes showing the wrong or previous effect instead of the one just selected
- Effect settings — density, speed, colors — are now configurable in the Property Inspector on **all four** dials (Volume, Track, Group Volume, Panorama Effects), not just Panorama Effects as before
- Effect setting changes (density/speed/colors) now apply immediately to an already-running effect instead of only on the next full restart
- Added a "Reset to defaults" button for effect settings
- Boing Ball / Boing Globe speed simplified to a clean 1–5 scale in the Property Inspector
- Fixed a settings-corruption bug that could make a Volume Dial revert to a "not configured" screen after changing effect settings

### Fixes

- Volume Dial / Group Volume Dial: the "Show text" checkbox now matches what's actually shown on a brand new tile
- The "not configured yet" hint now shows the dial's own name (e.g. "VOLUME", "TRACK") instead of a generic "SONOS" label
- Group Volume Dial: an unreachable group member no longer freezes volume changes for up to 30 seconds — now fails fast instead

---

## [0.3.1] — 2026-07-09

### Panorama Effects

- Fixed switching effects in the Property Inspector having no effect once a dial's panorama group was already running — the newly selected effect now actually starts
- Track info can now be shown with any effect, not just Panorama Particles
- Added a "Reset colors" button for Boing Ball

### Property Inspector

- Fixed several Property Inspector pages not reacting to setting changes after the initial load (relied on an event the underlying component library never fires)

---

## [0.3.0] — 2026-07-09

### Panorama Effects (new effects + community contributions)

- "Panorama Particles" is now **Panorama Effects** — a pluggable visual-effects layer with a selectable effect, no longer just particles
- Three new effects: **Boing Ball** (the classic raytraced checkered ball, bouncing across panels), **Boing Globe** (a spinning raytraced Earth drifting and wrapping seamlessly around panels), and **Matrix Rain** (cascading code rain, density adjustable by rotating)
- Any effect can now also be used as the **Background** on the Track Dial, Volume Dial, and Group Volume Dial — not just Particles as before
- A dial running an effect merges with an adjacent dial only if it's running the **same** effect; otherwise it renders solo — mixing different effects side by side is now possible
- Fixed a rendering desync where adjacent panels could briefly show different animation frames of the same shared effect
- Effects are sandboxed against crashing the plugin — a misbehaving effect now skips a frame instead of taking down every action
- The plugin is now open to **community-contributed effects** — see [CONTRIBUTING_EFFECTS.md](CONTRIBUTING_EFFECTS.md) for the effect interface and how to submit one

### Fixes

- The "not configured yet" hint shown on Track/Volume/Group Volume/Favorites dials before a device or group is selected was nearly invisible (very low contrast) — now shows a clearly visible gear icon
- Panorama Particles density tuned up slightly, and fixed a saved density/speed value from before range limits existed silently overriding the current defaults

---

## [0.2.7] — 2026-07-05

### Group Volume Dial (new)

- New dial action controlling the volume of an entire Sonos group (all speakers grouped together), following whichever group its selected device currently belongs to — even if membership or the coordinator changes later
- Rotating adjusts every group member by the same number of percentage points, preserving the balance between speakers (e.g. a Sonos Port already louder than its satellites stays proportionally louder instead of being flattened to match them)
- Long-touch saves each member's individual volume as a preset; tapping recalls it
- Mute affects the whole group with a single press
- Same pie-chart canvas, particle background, and alignment options as the regular Volume Dial

### Volume Dial

- Long-touch now saves the current volume as the new preset and updates the Property Inspector to match
- Volume percentage text can now be shown at every alignment, including centered — a translucent background chip keeps it legible over the pie or particle background
- Fixed rare cases where rotating or muting could feel delayed, or the dial's visual update could lag behind actual rotation

### Volume Key

- Mute now updates the icon immediately instead of waiting on the device's own feedback

### Reliability

- Fixed a background connection leak that could accumulate over a long session and gradually slow down volume/playback controls (affected the Volume Key, Play/Pause Toggle, and Playback Control actions)
- Fixed cover-art fetching retrying forever for tracks with no available artwork (e.g. some radio stations), which could flood logs and background network traffic over time
- Panorama particle backgrounds no longer redo their full connection-line computation once per display — noticeably reduces load when multiple particle-enabled dials share a panorama

### Track Dial

- Fixed dominant cover color being ignored, particle count/speed controls having no effect, and the dial incorrectly detecting itself as part of a panorama group when used standalone with a particle background

### Property Inspector

- Added missing `lang`/`viewport` meta tags to remaining Property Inspector pages
- Minor styling cleanup in the Favorites Dial's Property Inspector

---

## [0.2.6] — 2026-06-29

### Property Inspector

- Select dropdowns no longer appear white — vendored and patched `sdpi-components.js` to add `-webkit-appearance:none`
- Settings now apply reliably — switched from static to datasource-based `<sdpi-select>`; sdpi-components manages settings merging internally
- Dropdown labels are now localized via `en.json` / `de.json` / `es.json` instead of hardcoded inline strings

### Favorites Dial

- Browse → mosaic transition is now a smooth fade-through-black: browse view fades to black, then mosaic fades in — no more hard cut
- Touch-tap to return to now-playing also triggers the fade
- Rotating during a fade cancels it cleanly

### Panorama Particles

- Gradient overlay behind track info text for better legibility when text sits on a bright background

### Volume Dial

- Added option to hide volume number and device name text on the dial canvas

### Play / Pause Toggle

- Cover art no longer fails silently when Sonos returns an empty HTTP body — empty responses are now detected and skipped
- Responses with non-image MIME types are rejected cleanly

### Standby recovery

- Cover art is re-fetched during the background poll when missing, so the display recovers after a device wakes from standby
- Radio station logo is fetched via the Sonos `/getaa` endpoint as a fallback when `getCurrentTrack()` returns no metadata

---

## [0.2.0] — 2026-06-27

### Rocklobster

Full Sonos control for Elgato Stream Deck+. First public release.

**Actions**
- Play / Pause Key — cover art, scrolling track title, radio support
- Playback Control Key — next, previous, shuffle, repeat; all four dim for radio streams
- Volume Key — volume up / down / mute / preset
- Play Favorite Key — plays a saved Sonos favorite with one press
- Track Dial — LCD panel with cover art, scrolling title, progress bar, equalizer / particle visualizer
- Volume Dial — full-canvas pie chart, mute icon, alignment options, particle background
- Favorites Dial — browse and play Sonos favorites list, configurable return timeout
- Panorama Particles Dial — ambient particle animation spanning up to 4 LCD panels

**Notable fixes**
- Sonos Radio (Deezer-powered) correctly detected as radio — playback controls dim on load
- UPnP 402 error on radio favorite playback resolved
- Particle count and speed configurable per dial; controls hidden when part of a panorama group
- Slider inputs across all PIs now include a synced number field

---
