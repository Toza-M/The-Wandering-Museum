import { clearHighlight } from "./interaction.js";


/* ========================================
   1. PANEL ELEMENTS
======================================== */

// The panel markup lives in index.html (hidden by default)

const panel = document.getElementById("info-panel");

const panelTitle = document.getElementById("info-title");

const panelDescription = document.getElementById("info-description");

const closeButton = document.getElementById("info-close");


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


/* ========================================
   5. CLOSE BUTTON AND ESCAPE KEY
======================================== */

// Closing the panel also clears the selection highlight

function closePanel() {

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
