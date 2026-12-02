/* ========================================
   DELETE when real exhibits are integrated
   Temporary placeholder exhibits for
   testing raycasting in interaction.js
======================================== */

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { SECTIONS, COLORS } from "./config.js";


/* ========================================
   1. PLACEHOLDER DATA
======================================== */

const DEBUG_EXHIBITS = [

    {
        section: "jewelry",
        id: "debug-crown",
        title: "Debug Crown",
        description: "Placeholder exhibit for testing."
    },

    {
        section: "armory",
        id: "debug-shield",
        title: "Debug Shield",
        description: "Placeholder exhibit for testing."
    },

    {
        section: "artifacts",
        id: "debug-vase",
        title: "Debug Vase",
        description: "Placeholder exhibit for testing."
    }
];


/* ========================================
   2. CREATE ONE PLACEHOLDER
======================================== */

function createPlaceholder(data) {

    const section = SECTIONS[data.section];

    const group = new THREE.Group();

    group.name = data.title;

    group.position.set(
        section.x,
        section.y,
        section.z
    );

    group.userData = {
        id: data.id,
        title: data.title,
        description: data.description,
        audioPath: ""
    };


    // Child 1: pedestal

    const pedestal = new THREE.Mesh(

        new THREE.BoxGeometry(2, 3, 2),

        new THREE.MeshStandardMaterial({
            color: COLORS.darkWood
        })
    );

    pedestal.position.y = 1.5;

    pedestal.name = data.title + " Pedestal";

    group.add(pedestal);


    // Child 2: object on top

    const body = new THREE.Mesh(

        new THREE.CylinderGeometry(0.6, 0.6, 1.5, 24),

        new THREE.MeshStandardMaterial({
            color: COLORS.gold
        })
    );

    body.position.y = 3.75;

    body.name = data.title + " Body";

    group.add(body);


    // Child 3: small top piece

    const top = new THREE.Mesh(

        new THREE.BoxGeometry(0.6, 0.6, 0.6),

        new THREE.MeshStandardMaterial({
            color: COLORS.carpet
        })
    );

    top.position.y = 4.8;

    top.name = data.title + " Top";

    group.add(top);

    return group;
}


/* ========================================
   3. ADD ALL PLACEHOLDERS
======================================== */

export function addDebugExhibits(scene) {

    const exhibits = DEBUG_EXHIBITS.map(createPlaceholder);

    for (const exhibit of exhibits) {

        scene.add(exhibit);
    }


    // Rotating ring on the first exhibit, to test that
    // the selection highlight follows moving exhibits

    const ring = new THREE.Mesh(

        new THREE.TorusGeometry(1.4, 0.12, 12, 48),

        new THREE.MeshStandardMaterial({
            color: COLORS.gold
        })
    );

    ring.position.y = 6.2;

    ring.name = exhibits[0].userData.title + " Ring";

    exhibits[0].add(ring);


    // The ring animates itself, so main.js needs no change

    function spinRing() {

        requestAnimationFrame(spinRing);

        ring.rotation.x += 0.01;
        ring.rotation.y += 0.02;
    }

    spinRing();

    return exhibits;
}
