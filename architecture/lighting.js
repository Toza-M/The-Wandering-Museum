import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { COLORS, DIMENSIONS } from "./config.js";

export function setupLighting(scene) {
    // 1. Soft light everywhere
    const ambient = new THREE.AmbientLight(0xFFFFFF, 0.35);
    scene.add(ambient);

    const hemisphere = new THREE.HemisphereLight(0xE5E9EF, 0x8C7055, 0.25);
    scene.add(hemisphere);

    // 2. Sun with shadows covering the gallery, hall and garden
    const sun = new THREE.DirectionalLight(0xFFF4DF, 0.65);
    sun.target.position.set(0, 0, 25);
    sun.position.set(30, 120, 60);   // steep, through the glass roof
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);

    const size = 90;
    sun.shadow.camera.left = -size;
    sun.shadow.camera.right = size;
    sun.shadow.camera.top = size;
    sun.shadow.camera.bottom = -size;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 400;
    sun.shadow.bias = -0.0005;

    scene.add(sun.target);
    scene.add(sun);

    // 3. Warm interior lights
    const lightY = DIMENSIONS.height * 0.65;
    const galleryZ = -DIMENSIONS.depth / 2 + DIMENSIONS.galleryDepth;
    const hallDepth = DIMENSIONS.depth - DIMENSIONS.galleryDepth;

    function addPointLight(intensity, distance, x, z) {
        const light = new THREE.PointLight(COLORS.light, intensity, distance, 1);
        light.position.set(x, lightY, z);
        scene.add(light);
        return light;
    }

    const hallLights = [];
    for (let i = 0; i < 4; i++) {
        const z = galleryZ + hallDepth / 4 * (i + 0.5);
        for (const x of [-DIMENSIONS.width / 4, DIMENSIONS.width / 4]) {
            hallLights.push(addPointLight(0.7, 55, x, z));
        }
    }

    const galleryCenterZ = -DIMENSIONS.depth / 2 + DIMENSIONS.galleryDepth / 2;
    const galleryLights = [-DIMENSIONS.width / 3, 0, DIMENSIONS.width / 3]
        .map(x => addPointLight(0.8, 45, x, galleryCenterZ));

    // "normal" or "gallery" (dimmer hall). Member 4 can call this later.
    function setMode(mode) {
        const dim = mode === "gallery";
        ambient.intensity = dim ? 0.2 : 0.35;
        hallLights.forEach(light => { light.intensity = dim ? 0.3 : 0.7; });
        galleryLights.forEach(light => { light.intensity = dim ? 1.1 : 0.8; });
    }

    return { ambient, hemisphere, sun, hallLights, galleryLights, setMode };
}
