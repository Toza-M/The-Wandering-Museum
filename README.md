# The Wandering Museum

A grand, single-floor classical museum you can walk through in your browser, explored by a curious, humorous guide.

You start in a garden outside an open entrance, walk along burgundy carpet paths, and discover four open collections. At the very back, a separate gallery holds three famous paintings. Along the way a voiceover narrates the exhibits, a quiet piano tune plays, and other visitors wander the halls with you.



---

## Quick start

Download Live Server and enter index.html then right click then click Open with live server
Click **Start Tour** to unlock the voiceover and music.


## Controls

| Input | Action |
| --- | --- |
| Click the scene | Capture the mouse for looking around |
| Arrow keys | Walk |
| Mouse | Look around |
| **O** | Switch to inspection mode (orbit, pan, zoom) |
| **L** | Toggle lighting: *Warm Museum Daylight* / *Evening Gallery Atmosphere* |
| Click an exhibit | Open its information panel and hear its narration |
| **Esc** | Close the information panel |
| **Start Tour** | Unlock audio and start the introduction |

You can walk through the entrance and the gallery doorway. Walls, columns, pedestals and displays block your path.

---

## What you will see

### The garden
An 80 × 50 unit garden with textured grass (colour, normal and roughness maps), 12-unit stone paths leading to the entrance, and hedges along the sides with a gap at the front. Visitors start here, facing the museum door.

### The building
A classical museum 80 units wide and 100 units deep, 30 units tall:

- Pale stone-block exterior with a raised entrance platform, gold trim, a triangular pediment and four wooden columns out front.
- A main hall 85 units deep, with dark wood walls and fourteen columns: ten inside (gold bases and capitals, reaching up to the roof) and four outside.
- A **curved glass roof**: a glass barrel over the hall, curved wooden arches above each column row, long wooden beams along the roof and walls, and wood-framed glass panels at the front and back.
- A 25-unit-deep gallery behind a partition, reached through a doorway.
- Two ceremonial guards at the main entrance.

### The collections
Four collections on pedestals in the main hall:

- **Royal Jewelry**, including the Royal Signet Ring on a rotating display
- **Historic Armory**
- **Ancient Artifacts**, including the Solaris Monolith and the Sun Temple Reliquary
- **Textiles and Carpets**, with two framed carpets from The Met's open-access collection: the Triple-Arch Ottoman Carpet and the Safavid Medallion Carpet

Each pedestal has a title plaque. Each exhibit has a title, description and narration line in `exhibit-info.js`.

### The gallery
A separate room at the back with three framed paintings: *Mona Lisa*, *The Starry Night* and *Girl with a Pearl Earring*. The gallery has its own lights, which the lighting modes never change.

### Lighting
- **Warm Museum Daylight** is the default: soft sunlight with shadows, plus warm interior fill lights.
- **Evening Gallery Atmosphere** dims the room and turns on spotlights over the sculptures.
- Switching only changes the brightness of existing lights, so it is instant.

### Sound
- **Voiceover.** Exhibits are narrated with the browser's built-in speech voice. Long text is spoken one sentence at a time, and subtitles appear on screen. Replay repeats the last exhibit. Mute is available in the panel.
- **Music.** A 16-bar piano-style tune built from sine waves, with a big-hall reverb. It dips while narration plays.
- **Proximity narration.** Walking within 6 units of an exhibit starts its narration automatically. Each exhibit waits 60 seconds before it can trigger again.

### Visitors and the school trip
- An animated **visitor** walks the halls using a breadth-first path-finder, and stops to look at each exhibit for 6 seconds.
- A **school class** follows a guide through the exhibits. Children follow a breadcrumb trail in pairs, gather in two rows at each exhibit, and fidget while the guide talks.

### Moving exhibits
- A **rotating ring display** in the Royal Jewelry zone spins continuously.
- The **abstract geometric sculpture** spins when the ring artifact isn't present.

---

## Project structure

All code lives in `architecture/`. Each file has one responsibility, and they share one scene and one render loop.

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | Page shell, title card, controls bar, information panel and styling |
| `config.js` | Dimensions, colour palette, section positions, spawn point and garden size |
| `main.js` | Scene, renderer, camera setup, lighting toggle, collision and the animation loop |
| `environment.js` | The building: walls, columns, carpets, glass roof, arches and facade |
| `garden.js` | The garden: grass, stone paths and hedges |
| `camera.js` | First-person movement, mouse look, inspection mode and movement limits |
| `interaction.js` | Raycasting, click detection and the selection highlight |
| `ui.js` | Information panel, Esc and close handling, Start Tour and subtitles |
| `proximity.js` | Narration when the visitor walks up to an exhibit |
| `signs.js` | Five canvas-drawn signs for the collections and the gallery |
| `exhibit-info.js` | Titles, descriptions, narration and audio paths for each exhibit |
| `gallery.js` | Pedestals, plaques, framed paintings and the rear gallery |
| `textiles.js` | The two framed textile exhibits |
| `lighting.js` | Lighting presets, shadows and exhibit spotlights |
| `animation.js` | Rotating and oscillating exhibits, including the ring display |
| `audio.js` | Voiceover narration, mute, the subtle hum while walking and the audio unlock |
| `music.js` | Background piano tune |
| `visitor.js` | Animated visitor, walking grid, path-finding and viewing spots |
| `school-trip.js` | The school class and its guide |
| `guards.js` | The two ceremonial guards at the entrance |
| `textures/` | Image textures for grass, stone, walls, carpets, wood, paintings and textiles |
| `doc/` | Project description |

---

## How the code fits together

`main.js` runs the show:

1. Creates the scene, camera and renderer, with shadows on.
2. Sets up the camera controls.
3. Builds the museum (`buildMuseum`) and the garden (`buildGarden`).
4. Creates the signs, exhibits, paintings, textiles, lights, visitor, school trip and guards.
5. Starts the animation loop. Each frame it checks collisions, moves the camera, updates proximity narration and animations, then renders.

Every exhibit is a group whose `userData` holds its `id`, `title`, `description` and `audioPath`. The raycaster maps a clicked mesh back to its group, so exhibits built in different files all work with the same panel.

---

## Configuration

Most values you might want to change live in `architecture/config.js`:

- `DIMENSIONS`: room sizes, column size, entrance and carpet widths.
- `COLORS`: the museum palette.
- `SECTIONS`: where each collection sits.
- `SPAWN`: where the visitor starts.
- `GARDEN`: garden size and path width.

Other tunable values sit at the top of their own module, for example `TRIGGER_DISTANCE` and `COOLDOWN_SECONDS` in `proximity.js`, `EYE_HEIGHT` and `MOVEMENT_SPEED` in `camera.js`, and `LIGHTING_MODES` in `lighting.js`.

---

## Adding an exhibit

1. Build the object as a `THREE.Group`.
2. Set its `userData`: `id`, `title`, `description` and `audioPath`.
3. Add its entry to `EXHIBIT_INFO` in `exhibit-info.js`, if you want custom narration.
4. Add the group to the exhibit list so it can be clicked and narrated.

Missing audio files are reported once in the console and the exhibit still appears.

---

## Troubleshooting

- **Blank page or no textures.** Make sure you are running a local server, not opening the file directly.
- **No voiceover.** Browsers block speech until the page has been interacted with. Click **Start Tour** first.
- **No music.** Same as above. The music starts after the tour begins, and the **Mute** button in the panel silences narration.
- **Narration cuts off in Chrome.** Long text is already split into sentences, so this should not happen. If it does, check that the browser's speech voices are installed.

---

## Team

- Ayten Bassem
- Rowayda Hatem
- Amr Ahmed
- Zyad Mohamed

Course: **CSCI452 Computer Graphics**, Nile University, Fall 2026.
Instructor: Dr. Ahmed Elnokrashy.

---

## Credits

- **Three.js** r117 for rendering.
- **The Metropolitan Museum of Art** (Open Access, CC0) for the two textile carpet images: *Carpet with Triple-Arch Design* (Ottoman, ca. 1575–1590) and *Medallion Carpet* (Safavid Iran, 16th century, detail).
- **Public-domain painting reproductions:** *Mona Lisa* by Leonardo da Vinci; *The Starry Night* by Vincent van Gogh; *Girl with a Pearl Earring* by Johannes Vermeer; *Impression, Sunrise* by Claude Monet; *The Hay Wain* by John Constable; *The Scream* by Edvard Munch.
- Floor, wall, grass and wood textures as listed in `architecture/textures/`.
