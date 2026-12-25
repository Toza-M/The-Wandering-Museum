import { clearHighlight } from "./interaction.js";

import {
    stopNarration,
    replayNarration,
    setMuted,
    isMuted,
    unlockAudio,
    introNarration,
    onNarrationStart,
    onNarrationEnd
} from "./audio.js";

import { startMusic } from "./music.js";


/* ========================================
   1. PANEL ELEMENTS
======================================== */

// The panel markup lives in index.html (hidden by default)

const panel = document.getElementById("info-panel");

const panelTitle = document.getElementById("info-title");

const panelDescription = document.getElementById("info-description");

const closeButton = document.getElementById("info-close");

const replayButton = document.getElementById("info-replay");

const muteButton = document.getElementById("info-mute");

const panelSubtitle = document.getElementById("info-subtitle");

// Title card with the Start Tour button, and the subtitle line
// near the bottom of the screen

const titleCard = document.getElementById("museum-title");

const startButton = document.getElementById("start-tour");

const screenSubtitle = document.getElementById("subtitle");

// Becomes true once Start Tour is pressed (proximity.js waits for it)

let tourStarted = false;


// Fallback text for missing or empty exhibit data

const FALLBACK_TITLE = "Untitled Exhibit";

const FALLBACK_DESCRIPTION = "No description yet.";


/* ========================================
   2. HELPER FUNCTIONS
======================================== */

// Return the text if it is a non-empty string,
// otherwise return the fallback text

function textOrFallback(value, fallback) {

    if (typeof value === "string" && value.trim() !== "") {

        return value;
    }

    return fallback;
}


/* ========================================
   3. SHOW THE PANEL
======================================== */

export function showInfoPanel(exhibit) {

    // Step 1: Read the exhibit data safely.
    // userData may be missing, so use an empty object.

    const data = (exhibit && exhibit.userData) || {};


    // Step 2: Fill the panel using textContent.
    // textContent shows text exactly as written and
    // never runs it as HTML, so it is safe.
    // The same panel is reused, so clicking another
    // exhibit updates it instead of adding a new one.

    panelTitle.textContent =
        textOrFallback(data.title, FALLBACK_TITLE);

    panelDescription.textContent =
        textOrFallback(data.description, FALLBACK_DESCRIPTION);


    // Step 3: Show the panel. The "visible" class
    // starts the CSS fade-in.

    panel.classList.add("visible");


    // Step 4: In first-person mode the mouse is captured,
    // so release it to let the user click Close.

    if (document.pointerLockElement) {

        document.exitPointerLock();
    }
}


/* ========================================
   4. HIDE THE PANEL
======================================== */

export function hideInfoPanel() {

    panel.classList.remove("visible");
}


// Is the info panel on screen? proximity.js stays quiet while it is

export function isInfoPanelOpen() {

    return panel.classList.contains("visible");
}


/* ========================================
   5. CLOSE BUTTON AND ESCAPE KEY
======================================== */

// Closing the panel also clears the selection highlight
// and stops the narration

function closePanel() {

    stopNarration();

    hideInfoPanel();

    clearHighlight();
}


closeButton.addEventListener("click", closePanel);


window.addEventListener("keydown", event => {

    if (
        event.code === "Escape" &&
        panel.classList.contains("visible")
    ) {

        closePanel();
    }
});


/* ========================================
   6. NARRATION BUTTONS AND SUBTITLE
======================================== */

// Clicks inside the panel must not reach the page-wide click
// handler in camera.js, which would capture the mouse again
// (first-person mode) while the panel is still open.

panel.addEventListener("click", event => {

    event.stopPropagation();
});


// Replay: speak the selected exhibit again from the start

replayButton.addEventListener("click", replayNarration);


// Mute / Unmute: switch the state and update the label.
// aria-pressed tells screen readers (and the CSS) the state.

function updateMuteButton() {

    const muted = isMuted();

    muteButton.textContent = muted ? "Unmute" : "Mute";

    muteButton.setAttribute("aria-pressed", String(muted));
}


muteButton.addEventListener("click", () => {

    setMuted(!isMuted());

    updateMuteButton();
});


// Subtitle: show the spoken text while narration plays.
// textContent shows the text as plain text, never as HTML.

onNarrationStart(text => {

    panelSubtitle.textContent = text;

    panelSubtitle.classList.add("visible");
});


onNarrationEnd(() => {

    panelSubtitle.classList.remove("visible");

    panelSubtitle.textContent = "";
});


/* ========================================
   7. START TOUR BUTTON
======================================== */

export function isTourStarted() {

    return tourStarted;
}


/**
 * Wire the Start Tour button. Everything that needs the user's
 * click happens inside this one click handler, because browsers
 * allow sound and pointer lock only during a real click:
 *  1. unlockAudio()  - lets text-to-speech play
 *  2. controls.lock() - captures the mouse, as camera.js does
 *  3. hide the title card
 *  4. startMusic()   - background piano (it used to start on the
 *                      first click anywhere)
 *  5. introNarration() - "Whoa, this place is huge!"
 *
 * @param {PointerLockControls} controls - from createControls()
 */
export function initStartTour(controls) {

    startButton.addEventListener("click", event => {

        // camera.js also locks on any page click; stopping the
        // event here keeps it to one lock request
        event.stopPropagation();

        if (tourStarted) {
            return;
        }

        tourStarted = true;

        unlockAudio();

        controls.lock();

        titleCard.classList.add("hidden");

        startMusic();

        introNarration();
    });
}


/* ========================================
   8. ON-SCREEN SUBTITLE
======================================== */

// Narration that is not shown in the panel (the intro line and
// proximity narration) appears near the bottom of the screen.
// When the panel is open it already shows the words, so the
// bottom line stays hidden. textContent keeps it plain text.

onNarrationStart(text => {

    if (isInfoPanelOpen()) {
        return;
    }

    screenSubtitle.textContent = text;

    screenSubtitle.classList.add("visible");
});


onNarrationEnd(() => {

    screenSubtitle.classList.remove("visible");

    screenSubtitle.textContent = "";
});
