
import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { PointerLockControls } from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/examples/jsm/controls/PointerLockControls.js";

import { OrbitControls } from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/examples/jsm/controls/OrbitControls.js";


/* ========================================
   1. CAMERA SETTINGS
======================================== */

const EYE_HEIGHT = 1.7;
const MOVEMENT_SPEED = 8;

let orbitMode = false;


/* ========================================
   2. CREATE CAMERA
======================================== */

export function createCamera() {

    const camera = new THREE.PerspectiveCamera(
        70,
        window.innerWidth / window.innerHeight,
        0.05,
        1000
    );

    // Starting position inside the garden

    camera.position.set(0, EYE_HEIGHT, 83);

    // Face the museum

    camera.lookAt(0, EYE_HEIGHT, 30);

    return camera;
}


/* ========================================
   3. MOUSE CONTROLS
======================================== */

export function createControls(camera, renderer) {

    // First-person controls

    const controls = new PointerLockControls(
        camera,
        renderer.domElement
    );

    // Optional OrbitControls for inspection

    const orbit = new OrbitControls(
        camera,
        renderer.domElement
    );

    orbit.enabled = false;
    orbit.enableZoom = false;
    orbit.enablePan = false;
    orbit.enableDamping = false;

    controls.orbit = orbit;


    // Click to activate mouse movement

    renderer.domElement.addEventListener("click", () => {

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


    // Compatible with our existing main.js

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

    // Do not walk while using inspection mode

    if (orbitMode || !controls.isLocked) {

        return;
    }

    const speed = MOVEMENT_SPEED * Math.min(delta, 0.05);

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


    // Keep camera at human eye level

    camera.position.y = EYE_HEIGHT;
}


/* ========================================
   6. MOVEMENT BOUNDARIES
======================================== */

export function limitMovement(camera, controls) {

    const oldPosition = camera.position.clone();


    // Left and right property boundaries

    camera.position.x = Math.max(
        -48, Math.min(48, camera.position.x)
    );


    // Front and back property boundaries

    camera.position.z = Math.max(
        -48, Math.min(88, camera.position.z)
    );


    // Height restriction

    if (!orbitMode) {

        camera.position.y = EYE_HEIGHT;

    } else {

        camera.position.y = Math.max(
            EYE_HEIGHT, Math.min(8, camera.position.y)
        );

        const correction = camera.position.clone()
            .sub(oldPosition);

        controls.orbit.target.add(correction);
    }
}
