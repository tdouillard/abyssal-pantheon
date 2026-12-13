# Improvement plan: story length, living hub, pixel art, backgrounds, music

The user asked for five things and waived approval steps for this pass ("don't ask me questions"). Decisions made here are assumptions and can be revisited.

## Targets

| Goal | Measure of done |
|---|---|
| 30 to 60 min story run | 25 rounds kept; up to 6 side stories per run (was 2), 8 new side stories, 10 new speakers, crew talk in the cabin between every fight. |
| Living hub | Cabin is real pixel art (640x360, same pixel scale as units) with 4 animated crew, a cat, a swinging lantern, candle, porthole fish, and 13 clickable hotspots. Crew lines react to zone, hull, gold, last result, chapter, and the next boss. |
| Pixel art quality | HUD, dock, shop, bench, trait chips, buttons, tooltips and modals use generated pixel 9-slice frames; board tiles and the ship deck get full ramps and props. |
| Backgrounds | Each motif gets a distant layer, motif-specific mid details, floor detail and foreground silhouettes; a new animated life layer adds fish schools, jellies, kelp sway, bubbles, light rays, embers, snow, rain and lightning per world. |
| Sound | Procedural orchestral engine (reverb, strings, brass, harp, flute, choir, celesta, timpani). 2 tracks per biome (voyage + battle) for 6 biomes, 3 hub tracks, 1 boss track. Richer per-biome ambience with life one-shots and a ship-cabin bed. |

## Shared contracts (written before the parallel work)

- `src/data/biomes.ts`: `BiomeId` (Shallows, Wilds, Ruins, Abyss, Elemental, Mythic) and `biomeOf(worldId)`. Music and life sounds are authored per biome.
- `src/render/hub/types.ts`: `CabinArtApi`, `CabinHotspot`, `HUB_PIECES`, `HubMood`, `clientToNative`, `hotspotAt`. The hub renderer and the cabin UI only meet here (`createHubArt` in `hubArt.ts`).
- New `SpeakerId`s in `src/data/ids.ts`: crew (Cook, Diver, Navigator) and story people (PearlMerchant, GhostCaptain, CoralWitch, Smuggler, ChoirMother, Tinkerer, Hermit).
- `MusicCue` in `src/data/music.ts`: hub, voyage(world), battle(world), boss(boss), silence. `AudioManager.setMusic(cue)`, `AudioManager.nextHubTrack()`, `AudioManager.setCabin(on)`.

## Work split (parallel Haiku agents, disjoint files)

1. Music engine and 16 tracks (`src/audio/music/`, `src/data/music.ts`).
2. Ambience, life one-shots, cabin bed, SFX bank (`src/audio/ambience.ts`, `sounds.ts`, `data/audio.ts`).
3. Backdrop painting detail (`src/render/pixel/backdrop/`).
4. Animated life layer (`src/render/life/`, one insertion in `scene.ts`).
5. Ship deck detail and animation (`src/render/pixel/deck*.ts`, `deckMode.ts`).
6. Hub pixel renderer, Tidehaven (`src/render/hub/`; replaced the window-arch cabin renderer).
7. Cabin interaction and crew talk (`src/ui/game/cabin.ts`, `src/data/crew.ts`, `src/core/run/crewTalk.ts`).
8. Story content (`src/data/stories/`, `src/i18n/en/stories*.ts`).
9. Portraits for the 10 new speakers (`src/render/pixel/portraits/`).
10. UI pixel frames and board tiles (`src/styles/*.css`, `src/render/pixel/uiFrames.ts`, `boardTiles.ts`).

Integration (music cues per view, cabin ambience toggle), full check, balance run and screenshot review are done by the lead afterwards.

## Status (done)

- **Story**: `STORY.maxPerRun` 6, 10 new side stories (`src/data/stories/voyage*.ts`, text in `src/i18n/en/stories2.ts`, `stories3.ts`), about 5.7 side stories per run, about 2 per stage. Bot win rate 47.5%, average 23.1 rounds.
- **Hub**: pixel hub renderer (`src/render/hub/`, preview with `npx tsx scripts/export-hub.ts`), moods by run stage, beacons, relics and hull (`src/ui/game/cabinMood.ts`), lore by stage (`src/ui/game/cabinLore.ts`), crew talk (`src/data/crew.ts`, `src/core/run/crewTalk.ts`, text in `src/i18n/en/crew.ts`, 17 to 19 lines per crew member plus cat lines), speech bubble, relic shelf, music box (skips the hub track), "!" alerts for new lines.
- **Pixel art**: UI 9-slice frames (`src/render/pixel/uiFrames.ts`, installed by `src/ui/frameStyles.ts` as CSS variables, scaled by `--px`), board tiles, detailed animated deck (`src/render/pixel/deck*.ts`, preview with `npx tsx scripts/export-deck.ts`).
- **Backgrounds**: rebuilt painter (`src/render/pixel/backdrop/`, motif modules in `motifs/`), animated life layer (`src/render/life/`, tuning in `src/config/life.ts`).
- **Sound**: music engine (`src/audio/music/`, 16 tracks in `src/data/musicTracks.ts`, cues wired in `voyageView.ts` and the title screen), biome beds and life one-shots (`src/data/audioBiomes.ts`, `src/audio/life.ts`), cabin bed (`src/audio/cabinAmbience.ts`), layered SFX.

Known gaps: no listening pass on audio; cabin crew are primitive-built figures; three side stories are rare (5 to 13% of runs); `docs/ART-REPORT.md` was not regenerated (the report step needs Python with Pillow).
