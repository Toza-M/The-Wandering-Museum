import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";


/* ========================================
   DOOR GUARDS
   Two ceremonial guards at the main entrance,
   dressed like the British Household Cavalry
   (the mounted guards at Horse Guards, London):
   red tunic, white breeches, silver breastplate,
   steel helmet with a white plume, black boots,
   white gloves and a sword held upright.
======================================== */

// HOW IT WORKS
// 1. BODY: built from boxes, like the visitor (visitor.js).
//    The head sits on a pivot group so it can turn.
// 2. POSE: the guards stand at attention, holding their swords
//    upright against the right shoulder ("carry swords").
// 3. ANIMATION: a tiny breathing movement, and when the player
//    comes close the guard's head turns to watch them.


/* ========================================
   1. SETTINGS
======================================== */

// Either side of the main entrance (x = -7.5 .. 7.5, z = 50),
// just outside, facing the garden (+z)

const GUARD_POSITIONS = [
    { x: -9.5, z: 53 },
    { x: 9.5, z: 53 }
];

const WATCH_DISTANCE = 14;     // start watching the player within this range

const MAX_HEAD_TURN = 0.7;     // radians (about 40 degrees)

const COLORS = {
    tunic: 0xB0161E,       // scarlet red
    breeches: 0xF4F1EA,    // white
    boots: 0x111111,       // polished black
    steel: 0xD6D8DC,       // helmet and breastplate
    gold: 0xC6A15B,
    collar: 0x1F2A4A,      // dark blue collar
    plume: 0xFFFFFF,
    skin: 0xE0B48F,
    dark: 0x1B1410,
    eyeWhite: 0xF5F1E8,
    mouth: 0x8E3B3B
};


/* ========================================
   2. MATERIALS AND HELPERS
======================================== */

function createMaterials() {

    const plain = color => new THREE.MeshStandardMaterial({
        color,
        roughness: 0.8,
        metalness: 0
    });

    return {
        tunic: plain(COLORS.tunic),
        breeches: plain(COLORS.breeches),
        collar: plain(COLORS.collar),
        plume: plain(COLORS.plume),
        skin: plain(COLORS.skin),
        dark: plain(COLORS.dark),
        eyeWhite: plain(COLORS.eyeWhite),
        mouth: plain(COLORS.mouth),

        // Shiny materials: low roughness reflects the lights
        boots: new THREE.MeshStandardMaterial({ color: COLORS.boots, roughness: 0.25, metalness: 0.1 }),
        steel: new THREE.MeshStandardMaterial({ color: COLORS.steel, roughness: 0.25, metalness: 0.6 }),
        gold: new THREE.MeshStandardMaterial({ color: COLORS.gold, roughness: 0.3, metalness: 0.6 })
    };
}


// Add a box to a parent group and return it

function addBox(parent, w, h, d, x, y, z, material) {

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);

    mesh.position.set(x, y, z);

    mesh.castShadow = true;

    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}


/* ========================================
   3. BUILD ONE GUARD
======================================== */

// The guard faces +z in its own (local) space.

function buildGuard(m) {

    const root = new THREE.Group();

    root.name = "Door Guard";

    root.userData = { type: "guard" };

    const body = new THREE.Group();     // moves slightly when breathing

    root.add(body);

    const HIP_Y = 2.15;


    // A. LEGS: white breeches above, tall black boots below

    for (const side of [-1, 1]) {

        const x = 0.27 * side;

        addBox(body, 0.46, 0.95, 0.46, x, HIP_Y - 0.475, 0, m.breeches);   // thigh (breeches)

        addBox(body, 0.48, 0.95, 0.48, x, HIP_Y - 1.4, 0, m.boots);        // boot shaft

        addBox(body, 0.54, 0.22, 0.54, x, HIP_Y - 0.88, 0, m.boots);       // boot top, above the knee

        addBox(body, 0.5, 0.25, 0.78, x, 0.125, 0.12, m.boots);            // foot
    }


    // B. TUNIC: red body with a short skirt below a white belt

    addBox(body, 1.2, 1.45, 0.65, 0, HIP_Y + 0.725, 0, m.tunic);          // chest

    addBox(body, 1.26, 0.35, 0.7, 0, HIP_Y - 0.05, 0, m.tunic);           // tunic skirt

    addBox(body, 1.24, 0.14, 0.69, 0, HIP_Y + 0.15, 0, m.breeches);       // white belt

    addBox(body, 0.18, 0.12, 0.04, 0, HIP_Y + 0.15, 0.36, m.gold);        // belt buckle


    // C. SILVER BREASTPLATE (cuirass), front and back

    addBox(body, 1.08, 1.0, 0.1, 0, HIP_Y + 0.85, 0.36, m.steel);         // front plate

    addBox(body, 1.08, 1.0, 0.1, 0, HIP_Y + 0.85, -0.36, m.steel);        // back plate

    for (const side of [-1, 1]) {

        // Gold shoulder straps holding the two plates together
        addBox(body, 0.16, 0.06, 0.74, 0.38 * side, HIP_Y + 1.42, 0, m.gold);
    }


    // D. ARMS: red sleeves and white gauntlet gloves.
    //    The right hand holds the sword upright.

    for (const side of [-1, 1]) {

        const x = 0.78 * side;

        addBox(body, 0.34, 1.1, 0.36, x, 2.9, 0, m.tunic);               // sleeve

        addBox(body, 0.4, 0.28, 0.42, x, 2.25, 0, m.breeches);           // gauntlet cuff

        addBox(body, 0.3, 0.28, 0.3, x, 1.98, 0.02, m.breeches);         // gloved hand
    }

    const sword = new THREE.Group();

    sword.position.set(-0.78, 1.98, 0.25);      // in the right hand (guard's right = -x)

    body.add(sword);

    addBox(sword, 0.1, 0.32, 0.1, 0, 0, 0, m.dark);                       // grip

    addBox(sword, 0.38, 0.07, 0.14, 0, 0.19, 0, m.gold);                  // hand guard

    addBox(sword, 0.08, 2.1, 0.03, 0, 1.28, 0, m.steel);                  // blade, resting on the shoulder


    // E. HEAD with a face, on a pivot so it can turn

    addBox(body, 0.5, 0.14, 0.5, 0, 3.66, 0, m.collar);                   // high dark-blue collar

    const head = new THREE.Group();

    head.position.y = 3.75;

    body.add(head);

    addBox(head, 0.8, 0.85, 0.8, 0, 0.42, 0, m.skin);                     // face block

    for (const side of [-1, 1]) {

        addBox(head, 0.17, 0.12, 0.02, 0.18 * side, 0.45, 0.405, m.eyeWhite);   // eye

        addBox(head, 0.08, 0.09, 0.02, 0.18 * side, 0.45, 0.42, m.dark);        // pupil

        addBox(head, 0.2, 0.05, 0.02, 0.18 * side, 0.58, 0.405, m.dark);        // eyebrow

        addBox(head, 0.03, 0.4, 0.03, 0.41 * side, 0.32, 0.25, m.gold);         // chin chain
    }

    addBox(head, 0.1, 0.16, 0.12, 0, 0.31, 0.45, m.skin);                 // nose

    addBox(head, 0.26, 0.05, 0.02, 0, 0.16, 0.405, m.mouth);              // straight, serious mouth


    // F. STEEL HELMET with a white plume

    addBox(head, 0.9, 0.42, 0.9, 0, 0.9, 0, m.steel);                     // helmet bowl

    addBox(head, 0.98, 0.07, 1.0, 0, 0.7, 0.03, m.steel);                 // brim

    addBox(head, 0.12, 0.25, 0.12, 0, 1.22, 0, m.gold);                   // spike holder on top

    addBox(head, 0.28, 0.2, 0.28, 0, 1.38, 0, m.plume);                   // top of the plume

    addBox(head, 0.3, 1.0, 0.22, 0, 0.92, -0.5, m.plume);                 // plume falling down the back

    return { root, body, head };
}


/* ========================================
   4. CREATE THE GUARDS
======================================== */

/**
 * Adds the door guards to the scene. Call before the visitor is
 * created, so the visitor's route planner walks around them.
 *
 * @param {THREE.Scene} scene
 * @returns {{ group: THREE.Group, update: Function }}
 */
export function createGuards(scene) {

    const group = new THREE.Group();

    group.name = "Door Guards";

    scene.add(group);

    const materials = createMaterials();     // shared by both guards

    const guards = GUARD_POSITIONS.map((spot, index) => {

        const guard = buildGuard(materials);

        guard.root.position.set(spot.x, 0, spot.z);

        group.add(guard.root);

        // Different breathing timing, so they don't move in sync
        guard.phase = index * 1.7;

        return guard;
    });


    let time = 0;

    const toPlayer = new THREE.Vector3();


    /**
     * Call once per frame from the animation loop.
     * @param {number} delta - seconds since the last frame
     * @param {THREE.Vector3} playerPosition - the camera position
     */
    function update(delta, playerPosition) {

        const dt = Math.min(Math.max(delta || 0, 0), 0.1);

        time += dt;

        for (const guard of guards) {

            // A. Breathing: a very small up-and-down movement

            guard.body.position.y = Math.sin(time * 1.6 + guard.phase) * 0.012;


            // B. Watch the player when they are near and in front.
            //    atan2 gives the angle to the player; the guard faces
            //    +z, so that angle is how far the head must turn.

            let targetTurn = 0;

            if (playerPosition) {

                toPlayer.subVectors(playerPosition, guard.root.position);

                const distance = Math.hypot(toPlayer.x, toPlayer.z);

                if (distance < WATCH_DISTANCE && toPlayer.z > -1) {

                    const angle = Math.atan2(toPlayer.x, toPlayer.z);

                    targetTurn = Math.max(-MAX_HEAD_TURN, Math.min(MAX_HEAD_TURN, angle));
                }
            }

            // Turn smoothly instead of snapping
            guard.head.rotation.y += (targetTurn - guard.head.rotation.y) * Math.min(1, 4 * dt);
        }
    }

    return { group, update };
}
