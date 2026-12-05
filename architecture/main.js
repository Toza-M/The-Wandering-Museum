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

import { showInfoPanel, hideInfoPanel } from "./ui.js";

// DELETE when real exhibits are integrated
import { addDebugExhibits } from "./debug-exhibits.js";


import { createGallery } from "./gallery.js";


import { createTextiles } from "./textiles.js";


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


/* ========================================
   5. BUILD MUSEUM
======================================== */

const museum = buildMuseum(scene);

const signs = createSigns(scene);

// DELETE when real exhibits are integrated
const debugExhibits = addDebugExhibits(scene);

const paintings = createGallery(scene);

const textiles = createTextiles(scene);

const interaction = initInteraction({
    scene,
    camera,
    renderer,
    controls,
    exhibits: [...debugExhibits, ...paintings, ...textiles],
    onSelect: function (exhibit) {

        // Exhibit clicked: show its panel and highlight it

        if (exhibit) {

            showInfoPanel(exhibit);

            highlightExhibit(exhibit);

        // Empty space clicked: hide both

        } else {

            hideInfoPanel();

            clearHighlight();
        }
    }
});


/* ========================================
   6. BUILD GARDEN
======================================== */

const { garden } = buildGarden(scene);


/* ========================================
   7. AMBIENT LIGHTING
======================================== */

const ambientLight = new THREE.AmbientLight(
    0xFFFFFF,
    0.35
);

scene.add(ambientLight);


const hemisphereLight = new THREE.HemisphereLight(
    0xE5E9EF,
    0x8C7055,
    0.25
);

scene.add(hemisphereLight);


/* ========================================
   8. OUTDOOR SUNLIGHT
======================================== */

const sunlight = new THREE.DirectionalLight(
    0xFFF4DF,
    0.65
);

sunlight.position.set(70, 100, 90);

sunlight.castShadow = true;


// Shadow resolution

sunlight.shadow.mapSize.width = 2048;
sunlight.shadow.mapSize.height = 2048;


// Shadow coverage

const shadowSize =
    Math.max(GARDEN.width, GARDEN.depth) * 0.65;

sunlight.shadow.camera.left = -shadowSize;
sunlight.shadow.camera.right = shadowSize;

sunlight.shadow.camera.top = shadowSize;
sunlight.shadow.camera.bottom = -shadowSize;

sunlight.shadow.camera.near = 0.5;
sunlight.shadow.camera.far = 400;

sunlight.shadow.bias = -0.0005;

sunlight.target.position.set(
    0,
    0,
    GARDEN.centerZ
);

scene.add(sunlight.target);
scene.add(sunlight);


/* ========================================
   9. TEMPORARY INTERIOR LIGHTING
======================================== */

const hallDepth =
    DIMENSIONS.depth - DIMENSIONS.galleryDepth;

const galleryZ =
    -DIMENSIONS.depth / 2 +
    DIMENSIONS.galleryDepth;

const lightHeight =
    DIMENSIONS.height * 0.65;


// Main hall lighting

const hallLightX = [
    -DIMENSIONS.width / 4,
    DIMENSIONS.width / 4
];


// Four rows of lights

for (let i = 0; i < 4; i++) {

    const z =
        galleryZ + hallDepth / 4 * (i + 0.5);

    for (const x of hallLightX) {

        const hallLight = new THREE.PointLight(
            COLORS.light,
            0.7,
            55,
            1
        );

        hallLight.position.set(
            x,
            lightHeight,
            z
        );

        scene.add(hallLight);
    }
}


// Gallery lighting

const galleryCenterZ =
    -DIMENSIONS.depth / 2 +
    DIMENSIONS.galleryDepth / 2;


for (const x of [
    -DIMENSIONS.width / 3,
    0,
    DIMENSIONS.width / 3
]) {

    const galleryLight = new THREE.PointLight(
        COLORS.light,
        0.8,
        45,
        1
    );

    galleryLight.position.set(
        x,
        lightHeight,
        galleryCenterZ
    );

    scene.add(galleryLight);
}


/* ========================================
   10. ANIMATION CLOCK
======================================== */

const clock = new THREE.Clock();


/* ========================================
   11. WINDOW RESIZE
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
   12. ANIMATION AND RENDER LOOP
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

    renderer.render(scene, camera);
}

animate();