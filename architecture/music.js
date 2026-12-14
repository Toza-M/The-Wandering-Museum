/* ========================================
   BACKGROUND MUSIC
   A short, original piano waltz that loops
   quietly in the background. No audio files:
   every note is synthesised with the Web
   Audio API.
======================================== */

// HOW IT WORKS (overview)
// 1. TUNE: the music is written below as data: 16 bars, each
//    with a chord (left hand) and melody notes (right hand).
// 2. PIANO SOUND: each note is a few sine waves (the note and
//    its overtones) whose volume jumps up quickly and then fades
//    slowly, like a piano string after the hammer hits it.
// 3. SCHEDULER: every 100 ms a timer books the notes of the next
//    half second on the audio clock. The audio clock is exact,
//    so the rhythm stays steady even if the page is busy.
// 4. MIXING: all notes go through a soft reverb ("big hall"
//    echo) into a master volume, which fades in at the start
//    and dips while an exhibit narration is speaking.


/* ========================================
   1. SETTINGS
======================================== */

const TEMPO = 80;                     // beats per minute

const BEAT = 60 / TEMPO;              // seconds per beat

const BEATS_PER_BAR = 3;              // waltz time (3/4)

const VOLUME = 0.25;                  // normal background level

const DUCKED_VOLUME = 0.07;           // level while narration speaks

const FADE_TIME = 2.5;                // seconds for fades

const LOOKAHEAD = 0.5;                // seconds booked in advance

const SCHEDULE_INTERVAL = 100;        // ms between scheduler runs


/* ========================================
   2. THE TUNE (original composition)
======================================== */

// Notes are MIDI numbers: 60 = middle C, +1 = one semitone up.
// chord: [low root, middle note, high note] for the left hand,
//        played as root on beat 1, then the other two notes.
// melody: [note, length in beats] for the right hand.

const CHORDS = {
    C:  [48, 55, 64],
    Am: [45, 52, 60],
    F:  [41, 48, 57],
    G:  [43, 50, 59],
    Em: [40, 47, 55],
    Dm: [38, 45, 53]
};

const TUNE = [
    // First phrase
    { chord: "C",  melody: [[76, 1], [79, 1], [76, 1]] },
    { chord: "Am", melody: [[72, 2], [69, 1]] },
    { chord: "F",  melody: [[69, 1], [72, 1], [77, 1]] },
    { chord: "G",  melody: [[76, 2], [74, 1]] },
    { chord: "C",  melody: [[76, 1], [79, 1], [84, 1]] },
    { chord: "Em", melody: [[83, 2], [79, 1]] },
    { chord: "F",  melody: [[81, 1], [79, 1], [77, 1]] },
    { chord: "G",  melody: [[76, 1], [74, 2]] },

    // Second phrase (answers the first, then leads back to the start)
    { chord: "Am", melody: [[72, 1], [76, 1], [81, 1]] },
    { chord: "F",  melody: [[81, 2], [79, 1]] },
    { chord: "C",  melody: [[79, 1], [76, 1], [72, 1]] },
    { chord: "G",  melody: [[74, 3]] },
    { chord: "F",  melody: [[72, 1], [77, 1], [81, 1]] },
    { chord: "C",  melody: [[79, 2], [76, 1]] },
    { chord: "Dm", melody: [[77, 1], [76, 1], [74, 1]] },
    { chord: "G",  melody: [[71, 2], [74, 1]] }
];

// Turn the bars into one flat list of notes with start times
// (in beats from the start of the tune). Done once.

function buildNoteList() {

    const notes = [];

    TUNE.forEach((bar, barIndex) => {

        const barStart = barIndex * BEATS_PER_BAR;

        const [root, middle, high] = CHORDS[bar.chord];


        // Left hand: soft broken chord, root longest

        notes.push({ midi: root, beat: barStart, length: 3, velocity: 0.32 });

        notes.push({ midi: middle, beat: barStart + 1, length: 1, velocity: 0.2 });

        notes.push({ midi: high, beat: barStart + 2, length: 1, velocity: 0.2 });


        // Right hand: the melody, a little louder

        let beat = barStart;

        for (const [midi, length] of bar.melody) {

            notes.push({ midi, beat, length, velocity: 0.42 });

            beat += length;
        }
    });

    return notes;
}

const NOTES = buildNoteList();

const TUNE_LENGTH = TUNE.length * BEATS_PER_BAR;   // in beats


/* ========================================
   3. STATE
======================================== */

let context = null;        // the AudioContext (created on first click)

let master = null;         // master volume node

let noteInput = null;      // every note connects here

let timer = null;          // scheduler interval

let playing = false;       // on/off (M key)

let ducked = false;        // narration is speaking

let nextNoteIndex = 0;     // next note in NOTES to book

let loopStartTime = 0;     // audio-clock time when this loop began

let warned = false;


/* ========================================
   4. PIANO-LIKE NOTE
======================================== */

// Partials: [frequency multiple, loudness]. A real piano string
// vibrates at its note AND at 2x, 3x... that frequency; mixing a
// few of these gives a richer tone than a single sine wave.

const PARTIALS = [[1, 1], [2, 0.35], [3, 0.12], [4, 0.05]];

function playNote(midi, time, length, velocity) {

    const frequency = 440 * Math.pow(2, (midi - 69) / 12);

    const holdTime = length * BEAT;


    // Volume envelope: 8 ms attack, quick drop, long fade out

    const envelope = context.createGain();

    envelope.gain.setValueAtTime(0.0001, time);

    envelope.gain.exponentialRampToValueAtTime(velocity, time + 0.008);

    envelope.gain.exponentialRampToValueAtTime(velocity * 0.4, time + 0.3);

    envelope.gain.exponentialRampToValueAtTime(0.0001, time + holdTime + 1.5);

    envelope.connect(noteInput);


    // One sine oscillator per partial

    for (const [multiple, loudness] of PARTIALS) {

        const oscillator = context.createOscillator();

        oscillator.type = "sine";

        oscillator.frequency.value = frequency * multiple;

        const partialGain = context.createGain();

        partialGain.gain.value = loudness;

        oscillator.connect(partialGain);

        partialGain.connect(envelope);

        oscillator.start(time);

        oscillator.stop(time + holdTime + 1.6);
    }
}


/* ========================================
   5. SOUND CHAIN: notes -> tone filter -> reverb -> master
======================================== */

// Reverb needs an "impulse response": a recording of how a room
// echoes. Here it is made from random noise that fades out over
// 2.5 seconds, which sounds like a large, soft hall.

function createHallImpulse() {

    const seconds = 2.5;

    const length = Math.floor(context.sampleRate * seconds);

    const impulse = context.createBuffer(2, length, context.sampleRate);

    for (let channel = 0; channel < 2; channel++) {

        const data = impulse.getChannelData(channel);

        for (let i = 0; i < length; i++) {

            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
        }
    }

    return impulse;
}

function buildSoundChain() {

    master = context.createGain();

    master.gain.value = 0.0001;      // silent until the fade-in

    master.connect(context.destination);


    // Soft low-pass filter: removes harsh high frequencies

    noteInput = context.createBiquadFilter();

    noteInput.type = "lowpass";

    noteInput.frequency.value = 2800;


    // Dry (direct) sound

    const dry = context.createGain();

    dry.gain.value = 0.8;

    noteInput.connect(dry);

    dry.connect(master);


    // Wet (reverb) sound

    const reverb = context.createConvolver();

    reverb.buffer = createHallImpulse();

    const wet = context.createGain();

    wet.gain.value = 0.35;

    noteInput.connect(reverb);

    reverb.connect(wet);

    wet.connect(master);
}


/* ========================================
   6. SCHEDULER
======================================== */

// Book every note that starts within the next LOOKAHEAD seconds.
// When the tune ends, the next loop starts straight after it.

function scheduleNotes() {

    const until = context.currentTime + LOOKAHEAD;

    // After a long pause (e.g. hidden tab) the booking time may be
    // in the past: restart the tune from now instead of rushing.

    if (loopStartTime + NOTES[nextNoteIndex].beat * BEAT < context.currentTime - 0.2) {

        loopStartTime = context.currentTime + 0.1;

        nextNoteIndex = 0;
    }

    while (true) {

        const note = NOTES[nextNoteIndex];

        const time = loopStartTime + note.beat * BEAT;

        if (time > until) {
            break;
        }

        playNote(note.midi, time, note.length, note.velocity);

        nextNoteIndex++;

        if (nextNoteIndex >= NOTES.length) {

            nextNoteIndex = 0;

            loopStartTime += TUNE_LENGTH * BEAT;
        }
    }
}


// Smoothly move the master volume to the right level

function fadeTo(level) {

    if (!master) {
        return;
    }

    const now = context.currentTime;

    master.gain.cancelScheduledValues(now);

    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);

    master.gain.exponentialRampToValueAtTime(Math.max(level, 0.0001), now + FADE_TIME);
}

function targetVolume() {

    return ducked ? DUCKED_VOLUME : VOLUME;
}


/* ========================================
   7. PUBLIC CONTROLS
======================================== */

/**
 * Start the music. Call from inside a user click: browsers only
 * allow sound after the user has interacted with the page.
 */
export function startMusic() {

    if (playing) {
        return;
    }

    if (!context) {

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {

            if (!warned) {

                warned = true;

                console.warn("music.js: Web Audio is not supported, background music is disabled.");
            }

            return;
        }

        context = new AudioContextClass();

        buildSoundChain();
    }

    playing = true;

    context.resume();

    loopStartTime = context.currentTime + 0.2;

    nextNoteIndex = 0;

    scheduleNotes();

    timer = setInterval(scheduleNotes, SCHEDULE_INTERVAL);

    fadeTo(targetVolume());
}


/**
 * Fade the music out and stop booking new notes.
 */
export function stopMusic() {

    if (!playing) {
        return;
    }

    playing = false;

    clearInterval(timer);

    timer = null;

    fadeTo(0.0001);
}


/**
 * M key: switch the music on or off.
 */
export function toggleMusic() {

    if (playing) {

        stopMusic();

    } else {

        startMusic();
    }
}


/**
 * Lower the music while a narration speaks (true),
 * and bring it back afterwards (false).
 */
export function setMusicDucked(value) {

    ducked = Boolean(value);

    if (playing) {

        fadeTo(targetVolume());
    }
}


export function isMusicPlaying() {

    return playing;
}


/* ========================================
   8. PAUSE WHEN THE TAB IS HIDDEN
======================================== */

// Browsers slow down timers in hidden tabs, which would make the
// scheduler stutter, so the whole audio clock is paused instead.

document.addEventListener("visibilitychange", () => {

    if (!context || !playing) {
        return;
    }

    if (document.hidden) {

        context.suspend();

    } else {

        context.resume();
    }
});
