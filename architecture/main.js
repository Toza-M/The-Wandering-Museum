import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { buildMuseum } from "./environment.js";

import { buildGarden } from "./garden.js";

import { createSigns } from "./signs.js";

import {
    initInteraction,
    highlightExhibit,
    clearHighlight,
    updateSelection
} from "./interaction.js";

import { showInfoPanel, hideInfoPanel, initStartTour } from "./ui.js";

// Spoken narration for the selected exhibit, and the quiet
// hum while the player walks
import {
    playNarration,
    stopNarration,
    setHumming,
    onNarrationStart,
    onNarrationEnd
} from "./audio.js";

// Quiet piano music in the background
import { toggleMusic, setMusicDucked } from "./music.js";

// Narration that starts when the player walks up to an exhibit
import { updateProximity } from "./proximity.js";

// Visitor-facing titles, descriptions and narration (Task 4)
import { applyExhibitInfo } from "./exhibit-info.js";


import { createGallery } from "./gallery.js";


import { createTextiles } from "./textiles.js";


import { setupLighting } from "./lighting.js";


import { createRingDisplay, updateAnimations } from "./animation.js";

// Animated visitor who tours the exhibits
import { createVisitor } from "./visitor.js";

// Ceremonial guards at the main entrance
import { createGuards } from "./guards.js";

// Tour guide leading a school class around the exhibits
import { createSchoolTrip } from "./school-trip.js";

import {
    createCamera,
    createControls,
    updateCamera,
    limitMovement
} from "./camera.js";

import {
    COLORS,
    DIMENSIONS,
    GARDEN
} from "./config.js";


/* ========================================
   1. CREATE SCENE
======================================== */

const scene = new THREE.Scene();

scene.background = new THREE.Color(0xB8D5E5);


/* ========================================
   2. CREATE CAMERA
======================================== */

const camera = createCamera();


/* ========================================
   3. CREATE RENDERER
======================================== */

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(
    window.innerWidth,
    window.innerHeight
);

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputEncoding = THREE.sRGBEncoding;

document.body.appendChild(renderer.domElement);


/* ========================================
   4. CAMERA CONTROLS
======================================== */

const controls = createControls(camera, renderer);


// Browsers block sound until the user clicks. The Start Tour
// button (ui.js) now does everything in its one click: unlock
// audio, lock the mouse, hide the title card, start the music
// and speak the intro line. Nothing plays before that click.

initStartTour(controls);


// Background music: M switches it on and off, and it gets
// quieter while an exhibit narration is speaking

window.addEventListener("keydown", event => {

    if (event.code === "KeyM" && !event.repeat) {

        toggleMusic();
    }
});

onNarrationStart(() => setMusicDucked(true));

onNarrationEnd(() => setMusicDucked(false));


/* ========================================
   5. BUILD MUSEUM
======================================== */

const museum = buildMuseum(scene);

const signs = createSigns(scene);

const paintings = createGallery(scene);

const textiles = createTextiles(scene);

const ringDisplay = createRingDisplay(scene);

// All exhibits now exist: replace their text with the reviewed
// wording from exhibit-info.js before interaction uses them
applyExhibitInfo([...paintings, ...textiles, ringDisplay]);

const interaction = initInteraction({
    scene,
    camera,
    renderer,
    controls,
        exhibits: [...paintings, ...textiles, ringDisplay],
    onSelect: function (exhibit) {

        // Exhibit clicked: show its panel, highlight it
        // and read its narration aloud

        if (exhibit) {

            showInfoPanel(exhibit);

            playNarration(exhibit);

            highlightExhibit(exhibit);

        // Empty space clicked: hide all and stop the voice

        } else {

            hideInfoPanel();

            stopNarration();

            clearHighlight();
        }
    }
});


/* ========================================
   6. BUILD GARDEN
======================================== */

const { garden } = buildGarden(scene);

const lights = setupLighting(scene);

// One spotlight over each Main Hall exhibit, placed from the
// exhibits' own positions. Dark in "normal", lit in "gallery"
lights.addExhibitSpotlights([...paintings, ...textiles, ringDisplay]);


/* ========================================
   6b. LIGHTING MODE SWITCH (L key + button)
======================================== */

// Toggles between the original daylight look ("normal") and the
// dimmed, spotlit look ("gallery"), and shows the mode on the button

const lightingButton = document.getElementById("lighting-button");

const infoPanel = document.getElementById("info-panel");

function updateLightingButton() {

    const label = lights.getMode() === "gallery" ? "Gallery" : "Normal";

    lightingButton.textContent = "Lighting: " + label;
}

function toggleLighting() {

    const next = lights.getMode() === "gallery" ? "normal" : "gallery";

    lights.setMode(next);

    updateLightingButton();
}

window.addEventListener("keydown", event => {

    // Ignore held-down repeats, typing in a text field and
    // the time while an exhibit's info panel is open
    if (event.code !== "KeyL" || event.repeat) {
        return;
    }

    if (infoPanel.classList.contains("visible")) {
        return;
    }

    const tag = event.target.tagName;

    if (tag === "INPUT" || tag === "TEXTAREA") {
        return;
    }

    toggleLighting();
});

lightingButton.addEventListener("click", event => {

    // Stop the click reaching camera.js, which would
    // otherwise lock the mouse pointer
    event.stopPropagation();

    toggleLighting();

    // Drop focus so Space or Enter cannot press it again
    lightingButton.blur();
});

updateLightingButton();

// Created last, so every wall, exhibit and hedge already
// exists and is treated as an obstacle by its route planner
// Door guards come before the visitor, so it walks around them
const guards = createGuards(scene);

const visitor = createVisitor(scene, [...paintings, ...textiles, ringDisplay]);

const schoolTrip = createSchoolTrip(scene, [...paintings, ...textiles, ringDisplay]);


/* ========================================
   7. ANIMATION CLOCK
======================================== */

const clock = new THREE.Clock();

// Player position at the end of the previous frame,
// used to tell whether the player is walking (humming)

const lastPlayerPosition = camera.position.clone();


/* ========================================
   8. WINDOW RESIZE
======================================== */

window.addEventListener("resize", function () {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});


/* ========================================
   9. ANIMATION AND RENDER LOOP
======================================== */


function checkCollision() {
    let collision = false;
    const p = camera.position;

    const playerBox = new THREE.Box3(
        new THREE.Vector3(p.x - 0.5, 0.1, p.z - 0.5),
        new THREE.Vector3(p.x + 0.5, p.y + 0.3, p.z + 0.5)
    );

    scene.updateMatrixWorld(true);

    scene.traverseVisible(object => {
        if (object.isMesh) {
            const box = new THREE.Box3().setFromObject(object);

            if (playerBox.intersectsBox(box)) {
                collision = true;
            }
        }
    });

    return collision;
}

function animate() {

    requestAnimationFrame(animate);

    const delta = clock.getDelta();


    // Update keyboard movement
    const oldPosition = camera.position.clone();

    updateCamera(camera, controls, delta);

    if (checkCollision()) {
    camera.position.copy(oldPosition);
    }

    // Update camera controls

    controls.update();


    // Restrict movement to property

    limitMovement(camera, controls);


    // Keep the selection highlight around moving exhibits

    updateSelection();


    // Render scene
    updateAnimations(delta);

    // Move and animate the visitor (it keeps clear of the player)
    visitor.update(delta, camera.position);

    // Guards breathe and turn their heads to watch the player
    guards.update(delta, camera.position);

    // Tour guide and children walk, gather and listen
    schoolTrip.update(delta, camera.position);

    // Hum while the player moved more than 0.001 units this frame
    const moved = camera.position.distanceTo(lastPlayerPosition) > 0.001;

    setHumming(moved);

    lastPlayerPosition.copy(camera.position);

    // Speak an exhibit's narration when the player walks up to it
    updateProximity(camera.position, [...paintings, ...textiles, ringDisplay], delta);

    renderer.render(scene, camera);
}

animate();