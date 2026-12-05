import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { SECTIONS, COLORS } from "./config.js";

const rotating = [];

// Any object can be registered, including Member 2's ring
export function registerRotation(object, speed = 1) {
    rotating.push({ object, speed });
}

// Call once per frame with the clock delta (seconds)
export function updateAnimations(delta) {
    for (const item of rotating) {
        item.object.rotation.y += item.speed * delta;
    }
}

// Temporary ring until Member 2's ring is ready
export function createRingDisplay(scene) {
    const group = new THREE.Group();

    const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.4, 3, 32),
        new THREE.MeshStandardMaterial({ color: COLORS.darkWood })
    );
    pedestal.position.y = 1.5;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    group.add(pedestal);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.9, 0.18, 16, 64),
        new THREE.MeshPhongMaterial({
            color: COLORS.gold,
            specular: 0xFFFFFF,
            shininess: 100
        })
    );
    ring.position.y = 4.4;
    ring.castShadow = true;
    group.add(ring);

    const section = SECTIONS.jewelry;
    group.position.set(section.x, section.y, section.z + 9);
    group.name = "Royal Ring";
    group.userData = {
        id: "royal-ring",
        title: "Royal Ring",
        description: "A golden ring on a rotating display.",
        audioPath: ""
    };

    scene.add(group);
    registerRotation(ring, 1.2);
    return group;
}
