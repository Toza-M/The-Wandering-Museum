import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { PointerLockControls } from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/examples/jsm/controls/PointerLockControls.js";

import { OrbitControls } from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/examples/jsm/controls/OrbitControls.js";

import { DIMENSIONS, GARDEN, SPAWN } from "./config.js";


/* ========================================
   1. CAMERA SETTINGS
======================================== */

const EYE_HEIGHT = 4;
const MOVEMENT_SPEED = 14;

let orbitMode = false;


/* ========================================
   2. CREATE CAMERA
======================================== */

export function createCamera() {

    const camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.05,
        1000
    );

    camera.position.set(
        SPAWN.x,
        SPAWN.y,
        SPAWN.z
    );

    camera.lookAt(
        0,
        EYE_HEIGHT,
        DIMENSIONS.depth / 2
    );

    return camera;
}


/* ========================================
   3. MOUSE CONTROLS
======================================== */

export function createControls(camera, renderer) {

    const controls = new PointerLockControls(
        camera,
        renderer.domElement
    );

    // OrbitControls turns the camera towards its target (0,0,0)
    // as soon as it is created, which would undo the starting
    // view set in createCamera(). Save the view and restore it.

    const startRotation = camera.quaternion.clone();

    const orbit = new OrbitControls(
        camera,
        renderer.domElement
    );

    camera.quaternion.copy(startRotation);

    orbit.enabled = false;
    orbit.enableZoom = false;
    orbit.enablePan = false;
    orbit.enableDamping = false;

    controls.orbit = orbit;


    // Click to activate mouse navigation

    document.addEventListener("click", () => {

    if (!orbitMode && !controls.isLocked) {

        controls.lock();
    }
    });


    // Switch between navigation modes

    window.addEventListener("keydown", event => {

        if (event.code === "KeyO" && !event.repeat) {

            orbitMode = !orbitMode;

            if (orbitMode) {

                controls.unlock();

                const direction = new THREE.Vector3();

                camera.getWorldDirection(direction);

                orbit.target.copy(camera.position)
                    .addScaledVector(direction, 3);

                orbit.enabled = true;

                orbit.update();

            } else {

                orbit.enabled = false;

                camera.position.y = EYE_HEIGHT;
            }
        }
    });


    controls.update = function () {

        if (orbitMode) {

            orbit.update();
        }
    };

    return controls;
}


/* ========================================
   4. KEYBOARD INPUT
======================================== */

const keys = {};

const movementKeys = [
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight"
];


window.addEventListener("keydown", event => {

    if (movementKeys.includes(event.code)) {

        event.preventDefault();

        keys[event.code] = true;
    }
});


window.addEventListener("keyup", event => {

    keys[event.code] = false;
});


window.addEventListener("blur", () => {

    Object.keys(keys).forEach(key => {

        keys[key] = false;
    });
});


/* ========================================
   5. CAMERA MOVEMENT
======================================== */

export function updateCamera(camera, controls, delta) {

    if (orbitMode) {

        return;
    }

    const speed =
        MOVEMENT_SPEED * Math.min(delta, 0.05);

    let forward = 0;
    let sideways = 0;


    // Walk forward

    if (keys["ArrowUp"]) {

        forward += 1;
    }


    // Walk backward

    if (keys["ArrowDown"]) {

        forward -= 1;
    }


    // Walk left

    if (keys["ArrowLeft"]) {

        sideways -= 1;
    }


    // Walk right

    if (keys["ArrowRight"]) {

        sideways += 1;
    }


    // Prevent faster diagonal movement

    const length = Math.hypot(forward, sideways);

    if (length > 0) {

        forward /= length;
        sideways /= length;

        controls.moveForward(forward * speed);

        controls.moveRight(sideways * speed);
    }


    // Maintain human eye level

    camera.position.y = EYE_HEIGHT;
}


/* ========================================
   6. MOVEMENT BOUNDARIES
======================================== */

export function limitMovement(camera, controls) {

    const oldPosition = camera.position.clone();

    const margin = 2;


    // Left and right property boundaries

    const minX =
        -DIMENSIONS.width / 2 + margin;

    const maxX =
        DIMENSIONS.width / 2 - margin;


    // Back of the museum

    const minZ =
        -DIMENSIONS.depth / 2 + margin;


    // Front of the garden

    const maxZ =
        DIMENSIONS.depth / 2 + GARDEN.depth - margin;


    // Left and right boundaries

    camera.position.x = Math.max(
        minX,
        Math.min(maxX, camera.position.x)
    );


    // Front and back boundaries

    camera.position.z = Math.max(
        minZ,
        Math.min(maxZ, camera.position.z)
    );


    // Height restriction

    if (!orbitMode) {

        camera.position.y = EYE_HEIGHT;

    } else {

        camera.position.y = Math.max(
            EYE_HEIGHT,
            Math.min(
                DIMENSIONS.height - 2,
                camera.position.y
            )
        );

        const correction = camera.position.clone()
            .sub(oldPosition);

        controls.orbit.target.add(correction);
    }
}