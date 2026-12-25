import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { playNarration, isMuted, isNarrating } from "./audio.js";

import { isInfoPanelOpen, isTourStarted } from "./ui.js";


/* ========================================
   PROXIMITY NARRATION
   Plays an exhibit's narration automatically
   when the player walks up to it. Works next
   to clicking: a click still opens the panel
   and plays the narration as before.
======================================== */


/* ========================================
   1. SETTINGS
======================================== */

// How close (world units, measured on the floor) the player must
// be to an exhibit's centre for its narration to start

const TRIGGER_DISTANCE = 6;

// Seconds before the same exhibit may trigger again

const COOLDOWN_SECONDS = 60;


/* ========================================
   2. STATE
======================================== */

// Exhibit -> its centre in world space. Exhibits do not move, so
// each centre is computed once (Box3 is costly to run every frame).

const centers = new Map();

// Exhibit -> time (in seconds of tour time) when it last played

const lastTriggered = new Map();

// The one exhibit waiting for the current narration to end
// (always the nearest eligible one), or null

let pending = null;

// Tour time, built from dt so it stops while the tab is hidden

let elapsed = 0;


/* ========================================
   3. HELPERS
======================================== */

// Centre of an exhibit, from the cache or measured the first time

function getCenter(exhibit) {

    let center = centers.get(exhibit);

    if (!center) {

        center = new THREE.Box3()
            .setFromObject(exhibit)
            .getCenter(new THREE.Vector3());

        centers.set(exhibit, center);
    }

    return center;
}


// Distance on the floor (x and z only). Height is ignored because
// the player's eyes are at a fixed height while exhibits stand on
// plinths or hang on walls at different heights.

function floorDistance(playerPosition, exhibit) {

    const center = getCenter(exhibit);

    return Math.hypot(
        center.x - playerPosition.x,
        center.z - playerPosition.z
    );
}


// Has this exhibit played within the last COOLDOWN_SECONDS?

function isCoolingDown(exhibit) {

    const time = lastTriggered.get(exhibit);

    return time !== undefined && elapsed - time < COOLDOWN_SECONDS;
}


// The nearest exhibit within TRIGGER_DISTANCE that is not cooling
// down, or null if there is none

function findNearestEligible(playerPosition, exhibits) {

    let nearest = null;

    let nearestDistance = TRIGGER_DISTANCE;

    for (const exhibit of exhibits) {

        if (!exhibit || isCoolingDown(exhibit)) {
            continue;
        }

        const distance = floorDistance(playerPosition, exhibit);

        if (distance <= nearestDistance) {

            nearest = exhibit;

            nearestDistance = distance;
        }
    }

    return nearest;
}


// Start an exhibit's narration and start its cooldown

function trigger(exhibit) {

    lastTriggered.set(exhibit, elapsed);

    playNarration(exhibit);
}


/* ========================================
   4. PER-FRAME UPDATE
======================================== */

/**
 * Called once per frame from main.js.
 *
 * Every frame it finds the nearest exhibit in range that has not
 * played in the last 60 seconds. If nothing is speaking, that exhibit
 * plays now. If something is speaking, it becomes the single pending
 * exhibit instead and plays as soon as the current clip ends. A
 * playing clip is never interrupted.
 *
 * @param {THREE.Vector3} playerPosition - the camera position
 * @param {THREE.Object3D[]} exhibits - exhibit groups
 * @param {number} dt - seconds since the last frame
 */
export function updateProximity(playerPosition, exhibits, dt) {

    elapsed += dt;

    // Rules: nothing before Start Tour, nothing while muted, and
    // nothing while the info panel is open (the visitor is reading)

    if (!isTourStarted() || isMuted() || isInfoPanelOpen()) {

        pending = null;

        return;
    }

    const nearest = findNearestEligible(playerPosition, exhibits);

    if (isNarrating()) {

        // Remember only the nearest one; null if the player walked
        // away from everything, so it can trigger again on return
        pending = nearest;

        return;
    }

    // Nothing speaking: play the queued exhibit if it is still in
    // range, otherwise the nearest one

    let next = nearest;

    if (pending && !isCoolingDown(pending) &&
        floorDistance(playerPosition, pending) <= TRIGGER_DISTANCE) {

        next = pending;
    }

    pending = null;

    if (next) {

        trigger(next);
    }
}
