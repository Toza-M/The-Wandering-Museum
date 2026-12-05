# The Wandering Museum: Narration Script

**Voice:** a curious, humorous visitor exploring the museum for the first time.
Warm, a little surprised, never bossy. Read each line once, naturally, with a small pause before the punchline.

**Source of truth:** the exhibit lines below are copied from `architecture/exhibit-info.js` (the `narration` field). If a line changes there, update it here too.

---

## 1. Intro (plays when the visitor first starts walking)

> Whoa, this place is huge!

## 2. Idle lines (play now and then while wandering)

| # | Line |
|---|------|
| idle-1 | *(humming)* Hmm hm hmm... I could get used to this carpet. |
| idle-2 | If these walls could talk, they'd probably tell me to use my inside voice. |
| idle-3 | Which way is the gift shop? Asking for a friend. |
| idle-4 | So many stories in one building... and I've only read the signs. |

## 3. Exhibit lines (play when an exhibit is selected)

| Exhibit id | Title | Line |
|------------|-------|------|
| `royal-ring` | Royal Signet Ring | A ring that signs your letters for you? Finally, jewelry with a job. |
| `classical-marble-bust` | Bust of Aurelia | She's held that pose for centuries. I can't even hold still for a photo. |
| `abstract-geometric-sculpture` | Solaris Monolith | It spins all day and never gets dizzy. Honestly, I'm jealous. |
| `ancient-decorative-sculpture` | Sun Temple Reliquary | A golden sun on a treasure box. Ancient designers really knew how to make an entrance. |
| `textile-1` | Triple-Arch Ottoman Carpet | Columns, arches and a lamp, all made of wool. Someone wove an entire building! |
| `textile-2` | Safavid Medallion Carpet | Birds, beasts, flowers... I've lost count. This rug is busier than I am. |
| `mona-lisa` | Mona Lisa | Is she smiling at me, or at someone behind me? ...I'm checking behind me. |
| `starry-night` | The Starry Night | That sky is doing a lot. I'd love to stargaze there... wearing a seatbelt. |
| `pearl-earring` | Girl with a Pearl Earring | She glanced over her shoulder 350 years ago and still hasn't finished turning. |

---

## Recording notes

- Record each line as its own file. A simple naming scheme is the line's id, e.g. `audio/royal-ring.mp3`, `audio/intro.mp3`, `audio/idle-1.mp3`.
- After recording, put each exhibit's path in its `audioPath` field in `architecture/exhibit-info.js`.
- Exhibits still to come (necklace, sword, shield, pyramid, pottery) need a line here and an entry in `exhibit-info.js` once their builders exist.
