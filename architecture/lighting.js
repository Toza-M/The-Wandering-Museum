import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { COLORS, DIMENSIONS } from "./config.js";


/* ========================================
   1. MAIN HALL LIGHTING MODES & PRESETS
======================================== */

/**
 * Main Hall lighting presets (affecting ONLY the Main Hall).
 * The separate rear Masterpiece Gallery lighting is NEVER modified.
 */
// The L key and the Lighting button switch between "normal" and "gallery".
//   normal:  the original daylight look; exhibit spotlights are OFF (0).
//   gallery: dimmer ambient, fill and sun light, exhibit spotlights ON,
//            so the Main Hall exhibits stand out like in a real gallery.
// The sun keeps casting shadows in both modes.
export const LIGHTING_MODES = {
    normal: {
        label: "Warm Museum Daylight",
        ambientIntensity: 0.30,
        hemisphereIntensity: 0.20,
        sunIntensity: 1.05,
        hallPointIntensity: 0.45,
        spotlightIntensity: 0
    },
    evening: {
        label: "Evening Gallery Atmosphere",
        ambientIntensity: 0.18,
        hemisphereIntensity: 0.12,
        sunIntensity: 0.55,
        hallPointIntensity: 0.32,
        spotlightIntensity: 1.55
    },
    gallery: {
        label: "Gallery Spotlights",
        ambientIntensity: 0.20,
        hemisphereIntensity: 0.14,
        sunIntensity: 0.65,
        hallPointIntensity: 0.28,
        spotlightIntensity: 1.4
    },
    bright: {
        label: "Inspection Bright",
        ambientIntensity: 0.45,
        hemisphereIntensity: 0.30,
        sunIntensity: 1.15,
        hallPointIntensity: 0.68,
        spotlightIntensity: 1.0
    }
};

const SHADOW_PRESETS = {
    low: 1024,
    medium: 2048,
    high: 4096
};


/* ========================================
   2. RENDERER SHADOW COORDINATION (MEMBER 1)
======================================== */

/**
 * Coordinates WebGLRenderer shadow settings with Member 1 (main.js).
 * Member 1 already enables PCFSoftShadowMap and sRGBEncoding in main.js;
 * calling this helper guarantees consistent shadows if renderer settings change.
 *
 * @param {THREE.WebGLRenderer} renderer
 */
export function configureRendererShadows(renderer) {
    if (!renderer) {
        return;
    }

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
}


/* ========================================
   3. PHASE 2 HELPER: MAIN HALL SPOTLIGHTS
======================================== */

/**
 * Factory for Main Hall exhibit spotlights (Phase 2 ready).
 * Only intended for exhibits inside the MAIN HALL (z > -25).
 *
 * @param {THREE.Scene} scene
 * @param {THREE.Vector3} targetPosition
 * @param {object} options
 * @returns {THREE.SpotLight}
 */
export function createMainHallSpotlight(scene, targetPosition, options = {}) {
    const {
        lampPosition = new THREE.Vector3(targetPosition.x, 16, targetPosition.z + 3),
        color = COLORS.light,
        intensity = 1.15,
        distance = 32,
        angle = Math.PI / 6,
        penumbra = 0.45,
        castShadow = false
    } = options;

    const spot = new THREE.SpotLight(color, intensity, distance, angle, penumbra, 1.2);
    spot.position.copy(lampPosition);
    spot.target.position.copy(targetPosition);
    spot.castShadow = castShadow;

    if (castShadow) {
        spot.shadow.mapSize.set(1024, 1024);
        spot.shadow.bias = -0.0004;
    }

    scene.add(spot);
    scene.add(spot.target);
    return spot;
}


/* ========================================
   4. MAIN LIGHTING SETUP
======================================== */

/**
 * Sets up the museum lighting system:
 * - Warm AmbientLight + HemisphereLight bounce for a welcoming classical atmosphere.
 * - Shadow-casting DirectionalLight angled through the curved glass roof so
 *   sculptures, textiles, columns, and pedestals cast clear soft shadows in the Main Hall.
 * - Warm Main Hall point lights balanced so shadows stay crisp and visible.
 * - Rear Masterpiece Gallery point lights preserved completely untouched.
 *
 * @param {THREE.Scene} scene
 * @param {THREE.WebGLRenderer} [renderer] - Optional renderer for shadow coordination
 */
export function setupLighting(scene, renderer = null) {
    if (renderer) {
        configureRendererShadows(renderer);
    }

    let currentMode = "normal";
    const initial = LIGHTING_MODES[currentMode];

    // 1. Warm ivory AmbientLight (required light type #1)
    const ambient = new THREE.AmbientLight(0xFFF5E4, initial.ambientIntensity);
    ambient.name = "Main Hall Ambient Light";
    scene.add(ambient);

    // Subtle warm sky-to-sandstone bounce for natural shading on curved marble & wood
    const hemisphere = new THREE.HemisphereLight(
        0xF2EDE4,
        0x8A6E52,
        initial.hemisphereIntensity
    );
    hemisphere.name = "Main Hall Hemisphere Fill";
    scene.add(hemisphere);

    // 2. Shadow-casting DirectionalLight (required light type #2)
    // Angled steeply enough to pass through the curved glass roof onto every
    // Main Hall exhibit while creating clear ~2.5-unit soft shadows on the floor.
    const sun = new THREE.DirectionalLight(0xFFF1D6, initial.sunIntensity);
    sun.name = "Main Hall Directional Sunlight";
    sun.target.position.set(0, 0, 12);
    sun.position.set(26, 95, 34);
    sun.castShadow = true;

    sun.shadow.mapSize.set(2048, 2048);

    const shadowFrustum = 78;
    sun.shadow.camera.left = -shadowFrustum;
    sun.shadow.camera.right = shadowFrustum;
    sun.shadow.camera.top = shadowFrustum;
    sun.shadow.camera.bottom = -shadowFrustum;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 260;
    sun.shadow.bias = -0.0004;

    scene.add(sun.target);
    scene.add(sun);

    // 3. Warm Main Hall interior fill lights
    const lightY = DIMENSIONS.height * 0.65;
    const galleryZ = -DIMENSIONS.depth / 2 + DIMENSIONS.galleryDepth;
    const hallDepth = DIMENSIONS.depth - DIMENSIONS.galleryDepth;

    function addPointLight(intensity, distance, x, z, name) {
        const light = new THREE.PointLight(COLORS.light, intensity, distance, 1);
        light.position.set(x, lightY, z);
        light.name = name;
        scene.add(light);
        return light;
    }

    const hallLights = [];
    for (let i = 0; i < 4; i++) {
        const z = galleryZ + (hallDepth / 4) * (i + 0.5);
        for (const x of [-DIMENSIONS.width / 4, DIMENSIONS.width / 4]) {
            hallLights.push(
                addPointLight(
                    initial.hallPointIntensity,
                    55,
                    x,
                    z,
                    "Main Hall Point Light " + (hallLights.length + 1)
                )
            );
        }
    }

    // 4. Separate Rear Masterpiece Gallery lighting — PRESERVED COMPLETELY UNTOUCHED
    // (Original Member 1/existing rear gallery lights; never altered by Main Hall mode toggles.)
    const galleryCenterZ = -DIMENSIONS.depth / 2 + DIMENSIONS.galleryDepth / 2;
    const galleryLights = [-DIMENSIONS.width / 3, 0, DIMENSIONS.width / 3].map(
        (x, idx) => addPointLight(0.8, 45, x, galleryCenterZ, "Rear Gallery Light " + (idx + 1))
    );

    // Phase 2 container for optional Main Hall exhibit spotlights
    const mainHallSpotlights = [];

    // 5. Main Hall lighting mode setter (does NOT modify rear Masterpiece Gallery lights)
    //
    // setMode(mode) switches the lighting to one of LIGHTING_MODES:
    //  1. Look up the preset (unknown names fall back to "normal").
    //  2. Copy its brightness values onto the lights that already exist:
    //     ambient, hemisphere fill, sun, the 8 hall point lights and
    //     the exhibit spotlights.
    //  3. Return the mode now active, so callers can show its name.
    // It only changes .intensity; no light is added or removed. Three.js
    // rebuilds its shaders whenever the NUMBER of lights changes, so
    // keeping the same lights and changing brightness makes switching
    // instant. The rear gallery point lights are never touched.
    // It is defined inside setupLighting so it can reach these lights,
    // and it is returned at the end so main.js can call it.
    function setMode(mode) {
        const preset = LIGHTING_MODES[mode] || LIGHTING_MODES.normal;
        currentMode = LIGHTING_MODES[mode] ? mode : "normal";

        ambient.intensity = preset.ambientIntensity;
        hemisphere.intensity = preset.hemisphereIntensity;
        sun.intensity = preset.sunIntensity;

        hallLights.forEach(light => {
            light.intensity = preset.hallPointIntensity;
        });

        mainHallSpotlights.forEach(spot => {
            spot.intensity = preset.spotlightIntensity;
        });

        // Intentionally leaves galleryLights untouched so the rear room is unchanged.
        return currentMode;
    }

    // Phase 2 convenience toggle callable by Member 4 UI controls
    function toggleMode() {
        const order = ["normal", "evening", "bright"];
        const nextIndex = (order.indexOf(currentMode) + 1) % order.length;
        return setMode(order[nextIndex]);
    }

    // Phase 2 shadow map quality / performance tuner
    function setShadowQuality(quality = "medium") {
        const resolution = SHADOW_PRESETS[quality] || SHADOW_PRESETS.medium;
        sun.shadow.mapSize.set(resolution, resolution);
        if (sun.shadow.map) {
            sun.shadow.map.dispose();
            sun.shadow.map = null;
        }
    }

    // Phase 2 registration hook to attach Main Hall spotlights.
    // A new spotlight starts at the current mode's brightness
    // (so it is dark in "normal" and lit in "gallery").
    function addMainHallSpotlight(targetPosition, options = {}) {
        const spot = createMainHallSpotlight(scene, targetPosition, options);
        spot.intensity = LIGHTING_MODES[currentMode].spotlightIntensity;
        mainHallSpotlights.push(spot);
        return spot;
    }

    // One spotlight above each Main Hall exhibit. Positions come from the
    // exhibits themselves (the centre of each one's bounding box), so a
    // moved or newly added exhibit is lit automatically. Exhibits behind
    // the partition wall (the rear gallery paintings) are skipped, because
    // the rear gallery has its own lights. Spotlights do not cast shadows:
    // every shadow-casting light renders the scene once more per frame;
    // the sun already provides the shadows.
    function addExhibitSpotlights(exhibits) {
        const partitionZ = -DIMENSIONS.depth / 2 + DIMENSIONS.galleryDepth;

        exhibits.filter(Boolean).forEach(exhibit => {
            const center = new THREE.Box3().setFromObject(exhibit)
                .getCenter(new THREE.Vector3());

            if (center.z > partitionZ) {
                addMainHallSpotlight(center);
            }
        });

        return mainHallSpotlights.length;
    }

    return {
        ambient,
        hemisphere,
        sun,
        hallLights,
        galleryLights,
        mainHallSpotlights,
        getMode: () => currentMode,
        setMode,
        toggleMode,
        setShadowQuality,
        addMainHallSpotlight,
        addExhibitSpotlights
    };
}
