/* ========================================
   EXHIBIT NARRATION (AUDIO)
   Speaks an exhibit's narration when it is
   selected. Uses a recorded audio file when
   one exists, otherwise the browser's
   built-in text-to-speech (speechSynthesis).
======================================== */

// This file never touches the page (DOM). ui.js listens with
// onNarrationStart / onNarrationEnd to show and hide subtitles.


/* ========================================
   1. SETTINGS
======================================== */

const SPEECH_LANG = "en-US";

const SPEECH_RATE = 0.95;

// Chrome can cut off long utterances, so longer text is
// spoken one sentence at a time

const MAX_UTTERANCE_LENGTH = 200;

// How long to wait for the voice list before speaking
// with the browser's default voice instead

const VOICE_WAIT_MS = 1500;

// Spoken once, right after the Start Tour button

const INTRO_LINE = "Whoa, this place is huge!";


/* ========================================
   2. STATE
======================================== */

let muted = false;

let unlocked = false;

// The last exhibit asked for, so Replay can repeat it

let lastExhibit = null;

// Every stop increases this number. Callbacks that arrive
// late (an audio error, a finished sentence, the voice list)
// compare their own number with it and do nothing if a newer
// narration has started since. This is what prevents overlap.

let playToken = 0;

// References to what is playing now. Keeping the utterance
// referenced also stops Chrome from garbage-collecting it
// before its "end" event fires (a known Chrome bug).

let currentAudio = null;

let currentUtterance = null;

// True between the start and end notifications

let narrationActive = false;

// True from the moment a narration is asked for until it really
// starts. Speech waits for the voice list (up to VOICE_WAIT_MS),
// so without this a second narration could slip in and cut it off.

let narrationStarting = false;

let warnedUnsupported = false;

const startListeners = [];

const endListeners = [];


/* ========================================
   3. SPEECH SUPPORT HELPERS
======================================== */

// Does this browser have text-to-speech at all?

function hasSpeech() {

    return typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof window.SpeechSynthesisUtterance === "function";
}


// Same check, but warns once in the console when missing.
// Used only when we actually want to speak.

function checkSpeechSupport() {

    if (hasSpeech()) {

        return true;
    }

    if (!warnedUnsupported) {

        warnedUnsupported = true;

        console.warn("audio.js: this browser has no speechSynthesis, narration is disabled.");
    }

    return false;
}


// Pick an English voice: exact "en-US" first, then any English.
// Returns null to let the browser use its default voice.

function pickEnglishVoice(voices) {

    const normalize = voice => String(voice.lang || "").replace("_", "-");

    return voices.find(voice => normalize(voice) === SPEECH_LANG) ||
        voices.find(voice => normalize(voice).toLowerCase().startsWith("en")) ||
        null;
}


// The voice list often loads AFTER the page starts (it is empty
// at first in Chrome). Wait for the "voiceschanged" event, but
// never longer than VOICE_WAIT_MS. Always resolves, never throws.

function waitForVoices() {

    return new Promise(resolve => {

        try {

            const synth = window.speechSynthesis;

            const voices = synth.getVoices();

            if (voices.length > 0) {

                resolve(voices);

                return;
            }

            let done = false;

            const finish = () => {

                if (done) {
                    return;
                }

                done = true;

                synth.removeEventListener("voiceschanged", finish);

                resolve(synth.getVoices());
            };

            synth.addEventListener("voiceschanged", finish);

            setTimeout(finish, VOICE_WAIT_MS);

        } catch (error) {

            resolve([]);
        }
    });
}


// Split long text into sentences (text ending in . ! or ?).
// Short text is spoken in one piece.

function splitIntoSentences(text) {

    if (text.length <= MAX_UTTERANCE_LENGTH) {

        return [text];
    }

    const sentences = text.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) || [text];

    return sentences
        .map(sentence => sentence.trim())
        .filter(sentence => sentence !== "");
}


// Text to speak: the narration line if there is one,
// otherwise the description

function getNarrationText(exhibit) {

    const data = exhibit.userData;

    for (const value of [data.narration, data.description]) {

        if (typeof value === "string" && value.trim() !== "") {

            return value.trim();
        }
    }

    return "";
}


/* ========================================
   4. START / END NOTIFICATIONS
======================================== */

/**
 * Register a function to call when narration starts.
 * It receives the text being spoken (for a subtitle).
 */
export function onNarrationStart(callback) {

    if (typeof callback === "function") {

        startListeners.push(callback);
    }
}


/**
 * Register a function to call when narration ends,
 * either because it finished or because it was stopped.
 */
export function onNarrationEnd(callback) {

    if (typeof callback === "function") {

        endListeners.push(callback);
    }
}


function notifyStart(text) {

    narrationStarting = false;

    narrationActive = true;

    startListeners.forEach(callback => callback(text));
}


// Only notifies if something was actually playing,
// so listeners never get an "end" without a "start"

function notifyEnd() {

    if (!narrationActive) {
        return;
    }

    narrationActive = false;

    endListeners.forEach(callback => callback());
}


// Called when a narration finishes on its own.
// Ignored if a newer narration has started since.

function finish(token) {

    if (token !== playToken) {
        return;
    }

    currentAudio = null;

    currentUtterance = null;

    notifyEnd();
}


/* ========================================
   5. SPEAKING WITH TEXT-TO-SPEECH
======================================== */

// Speak the sentences one after another. Each sentence starts
// the next one when it ends; a stop (token change) breaks the chain.

function speakSentences(sentences, index, voice, token) {

    if (token !== playToken) {
        return;
    }

    if (index >= sentences.length) {

        finish(token);

        return;
    }

    const utterance = new window.SpeechSynthesisUtterance(sentences[index]);

    utterance.lang = SPEECH_LANG;

    utterance.rate = SPEECH_RATE;

    if (voice) {

        utterance.voice = voice;
    }

    utterance.onend = () => speakSentences(sentences, index + 1, voice, token);

    // Also fires when speech is cancelled; the token check
    // inside finish() makes that harmless
    utterance.onerror = () => finish(token);

    currentUtterance = utterance;

    try {

        window.speechSynthesis.speak(utterance);

    } catch (error) {

        finish(token);
    }
}


function speakWithSynthesis(text, token) {

    if (text === "" || !checkSpeechSupport()) {

        // Nothing will be spoken, so nothing is starting
        narrationStarting = false;

        return;
    }

    narrationStarting = true;

    waitForVoices().then(voices => {

        // A newer narration may have started while waiting
        if (token !== playToken) {
            return;
        }

        notifyStart(text);

        speakSentences(splitIntoSentences(text), 0, pickEnglishVoice(voices), token);
    });
}


/* ========================================
   6. PLAYING A RECORDED AUDIO FILE
======================================== */

// Play the file; if it is missing or the browser refuses to
// play it, quietly switch to text-to-speech instead.

function playFromFile(path, text, token) {

    const audio = new Audio(path);

    currentAudio = audio;

    narrationStarting = true;

    let fellBack = false;

    const fallBack = () => {

        if (fellBack || token !== playToken) {
            return;
        }

        fellBack = true;

        audio.pause();

        currentAudio = null;

        speakWithSynthesis(text, token);
    };

    // "error" covers a missing or unreadable file
    audio.addEventListener("error", fallBack);

    audio.addEventListener("ended", () => finish(token));

    // play() returns a promise that is rejected if the
    // browser blocks playback or cannot load the file
    audio.play()
        .then(() => {

            if (token === playToken && !fellBack) {

                notifyStart(text);
            }
        })
        .catch(fallBack);
}


/* ========================================
   7. PUBLIC CONTROLS
======================================== */

/**
 * Speak one exhibit. Always stops the previous narration first,
 * so quick clicks on several exhibits never overlap.
 *
 * @param {THREE.Object3D} exhibit - group with userData
 *        { narration, description, audioPath }
 */
export function playNarration(exhibit) {

    stopNarration();

    if (!exhibit || !exhibit.userData) {
        return;
    }

    // Remembered even when muted, so Replay works after unmuting
    lastExhibit = exhibit;

    if (muted) {
        return;
    }

    const token = playToken;

    const text = getNarrationText(exhibit);

    const audioPath = exhibit.userData.audioPath;

    if (typeof audioPath === "string" && audioPath.trim() !== "") {

        playFromFile(audioPath, text, token);

    } else {

        speakWithSynthesis(text, token);
    }
}


/**
 * Stop everything immediately: the audio file and the speech.
 */
export function stopNarration() {

    // Invalidate every pending callback of the old narration
    playToken++;

    if (currentAudio) {

        currentAudio.pause();

        currentAudio = null;
    }

    currentUtterance = null;

    narrationStarting = false;

    if (hasSpeech()) {

        try {
            window.speechSynthesis.cancel();
        } catch (error) {
            // Nothing to stop
        }
    }

    notifyEnd();
}


/**
 * Play the last selected exhibit again from the beginning.
 */
export function replayNarration() {

    if (lastExhibit) {

        playNarration(lastExhibit);
    }
}


/**
 * Mute or unmute. Muting also stops what is playing now.
 *
 * @param {boolean} value - true to mute
 */
export function setMuted(value) {

    muted = Boolean(value);

    if (muted) {

        stopNarration();
    }

    // Muting also silences the walking hum
    updateHum();
}


export function isMuted() {

    return muted;
}


/**
 * True while a narration is playing OR about to start (waiting
 * for the voice list). proximity.js uses this so it never
 * interrupts a clip; it queues the next exhibit instead.
 */
export function isNarrating() {

    return narrationActive || narrationStarting;
}


/**
 * Speak the intro line after Start Tour. It goes through the same
 * speech code as the exhibits (speakWithSynthesis), so it fires
 * onNarrationStart / onNarrationEnd and gets a subtitle. It does not
 * change lastExhibit, so the panel's Replay still means an exhibit.
 */
export function introNarration() {

    stopNarration();

    if (muted) {
        return;
    }

    speakWithSynthesis(INTRO_LINE, playToken);
}


/**
 * Browsers block sound until the user interacts with the page.
 * Call this once from inside the first click. Speaking a silent,
 * empty utterance during that click lets later speech play.
 * Recorded audio files are allowed after any click in Chrome and
 * Edge, so they need no extra step. Runs only once.
 */
export function unlockAudio() {

    if (unlocked) {
        return;
    }

    unlocked = true;

    if (!hasSpeech()) {
        return;
    }

    try {

        const silent = new window.SpeechSynthesisUtterance("");

        silent.volume = 0;

        window.speechSynthesis.speak(silent);

    } catch (error) {
        // Unlocking is best effort; never break the click
    }
}


/* ========================================
   8. LOAD VOICES EARLY
======================================== */

// Asking for the voice list once at start-up makes Chrome begin
// loading it, so it is usually ready by the first selection.
// This does not play any sound.

if (hasSpeech()) {

    try {
        window.speechSynthesis.getVoices();
    } catch (error) {
        // Ignore: voices will be requested again when needed
    }
}


/* ========================================
   9. HUMMING WHILE WALKING
======================================== */

// There are no audio files, so the hum is synthesised with the
// Web Audio API:
//
//   oscillator (sine 220 Hz) -> wobble gain -> volume gain -> speakers
//                                   ^
//   LFO (sine 5 Hz) -> LFO depth ---+
//
// The LFO slowly pushes the wobble gain up and down, which makes
// the steady tone sound like a voice humming. The volume gain is
// what we fade in and out.

const HUM_FREQUENCY = 220;

const HUM_WOBBLE_RATE = 5;

const HUM_WOBBLE_DEPTH = 0.3;

const HUM_VOLUME = 0.03;

const HUM_FADE_SECONDS = 0.3;

let humContext = null;

let humVolume = null;

// What main.js last told us: is the player moving?
let walking = false;


// Build the sound chain once, the first time it is needed.
// Returns false if Web Audio is missing or audio is not unlocked
// yet (before Start Tour the browser would block the sound anyway).

function buildHum() {

    if (humContext) {
        return true;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!unlocked || !AudioContextClass) {
        return false;
    }

    humContext = new AudioContextClass();

    const oscillator = humContext.createOscillator();

    oscillator.type = "sine";

    oscillator.frequency.value = HUM_FREQUENCY;

    const wobble = humContext.createGain();

    wobble.gain.value = 1 - HUM_WOBBLE_DEPTH;

    const lfo = humContext.createOscillator();

    lfo.type = "sine";

    lfo.frequency.value = HUM_WOBBLE_RATE;

    const lfoDepth = humContext.createGain();

    lfoDepth.gain.value = HUM_WOBBLE_DEPTH;

    // Starts silent; updateHum() fades it in
    humVolume = humContext.createGain();

    humVolume.gain.value = 0;

    lfo.connect(lfoDepth);

    lfoDepth.connect(wobble.gain);

    oscillator.connect(wobble);

    wobble.connect(humVolume);

    humVolume.connect(humContext.destination);

    // The oscillators run forever; silence is just volume 0
    oscillator.start();

    lfo.start();

    return true;
}


// Decide whether the hum should be heard right now and fade
// towards that: on only while walking, not muted and no
// narration speaking. Called whenever one of those changes.

function updateHum() {

    if (!buildHum()) {
        return;
    }

    // A context made outside a click may start "suspended"
    if (humContext.state === "suspended") {

        humContext.resume();
    }

    const target = walking && !muted && !narrationActive ? HUM_VOLUME : 0;

    const now = humContext.currentTime;

    const gain = humVolume.gain;

    // Start the ramp from the current level, so a fade that is
    // interrupted halfway never jumps
    gain.cancelScheduledValues(now);

    gain.setValueAtTime(gain.value, now);

    gain.linearRampToValueAtTime(target, now + HUM_FADE_SECONDS);
}


/**
 * Called by main.js every frame with whether the player moved.
 * Only reacts when the value changes, so it is cheap per frame.
 *
 * @param {boolean} isWalking - true if the player moved this frame
 */
export function setHumming(isWalking) {

    const value = Boolean(isWalking);

    if (value === walking && humContext) {
        return;
    }

    walking = value;

    updateHum();
}


// Pause the hum while a narration speaks, resume it afterwards
// (updateHum checks narrationActive, which notifyStart/End set)

onNarrationStart(updateHum);

onNarrationEnd(updateHum);
