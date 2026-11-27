
import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { buildMuseum } from "./environment.js";

import { buildGarden } from "./garden.js";

import {
    createCamera,
    createControls,
    updateCamera,
    limitMovement
} from "./camera.js";

import { COLORS } from "./config.js";


/* ========================================
   1. CREATE SCENE
======================================== */

const scene = new THREE.Scene();

// Outdoor sky color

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
   4. ORBIT CONTROLS
======================================== */

const controls = createControls(camera, renderer);


/* ========================================
   5. BUILD MUSEUM
======================================== */

const museum = buildMuseum(scene);


/* ========================================
   6. BUILD GARDEN
======================================== */

const {
    garden,
    updateGarden
} = buildGarden(scene);


/* ========================================
   7. AMBIENT LIGHTING
======================================== */

const ambientLight = new THREE.AmbientLight(
    0xFFFFFF,
    0.65
);

scene.add(ambientLight);


/* ========================================
   8. OUTDOOR SUNLIGHT
======================================== */

const sunlight = new THREE.DirectionalLight(
    0xFFF4DF,
    0.9
);

sunlight.position.set(35, 55, 45);

sunlight.castShadow = true;

sunlight.shadow.mapSize.width = 2048;
sunlight.shadow.mapSize.height = 2048;

sunlight.shadow.camera.left = -80;
sunlight.shadow.camera.right = 80;
sunlight.shadow.camera.top = 80;
sunlight.shadow.camera.bottom = -80;

sunlight.shadow.camera.near = 0.5;
sunlight.shadow.camera.far = 200;

sunlight.shadow.bias = -0.0005;

sunlight.target.position.set(0, 0, 20);

scene.add(sunlight.target);
scene.add(sunlight);


/* ========================================
   9. TEMPORARY INTERIOR LIGHTING
======================================== */

// Main hall light

const hallLight = new THREE.PointLight(
    COLORS.light,
    0.8,
    65
);

hallLight.position.set(0, 8, 10);

scene.add(hallLight);


// Gallery light

const galleryLight = new THREE.PointLight(
    COLORS.light,
    0.7,
    40
);

galleryLight.position.set(0, 8, -22);

scene.add(galleryLight);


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

function animate() {

    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    const time = clock.elapsedTime;


    // Animate fountain water

    updateGarden(time);


    // Update keyboard movement

    updateCamera(camera, controls, delta);


    // Update orbit controls

    controls.update();


    // Restrict movement to our property

    limitMovement(camera, controls);


    // Render scene

    renderer.render(scene, camera);
}

animate();