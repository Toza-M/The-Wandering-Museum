import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import {
    buildGrid,
    findPath,
    isFree,
    lineIsClear,
    viewingSpot,
    toCol,
    toRow
} from "./visitor.js";


/* ========================================
   SCHOOL TRIP
   A tour guide leads a class of children
   from exhibit to exhibit. At each one the
   class gathers, the guide points at the
   exhibit and talks, then they move on.
======================================== */

// HOW IT WORKS (overview)
// 1. PEOPLE: everyone is built from boxes by one builder,
//    buildPerson(). Children use the same body at 60% size
//    with a bigger head, which makes them look young.
// 2. GUIDE: plans a route to the next exhibit with the same
//    grid path-finder as the visitor (visitor.js).
// 3. TRAIL: while walking, the guide drops a "breadcrumb" every
//    0.3 units. Each child follows that trail a fixed distance
//    behind the guide, in pairs. The trail only goes where the
//    guide could walk, so the children never cut through walls.
// 4. AT AN EXHIBIT: the children gather in two rows behind the
//    guide, facing the exhibit. The guide points at it, then
//    turns to talk to the class. The children fidget: they hop,
//    put a hand up or look around.


/* ========================================
   1. SETTINGS
======================================== */

const GUIDE_SPEED = 2.4;            // units per second

const CHILD_MAX_SPEED = 3.8;        // children can hurry to catch up

const TALK_TIME = 10;               // seconds at each exhibit

const POINT_TIME = 3;               // first seconds: guide points at the exhibit

const CHILD_SCALE = 0.6;            // children are 60% of adult size

const CHILD_HEAD_SCALE = 1.3;       // ...with relatively bigger heads

const ADULT_STRIDE = 3.4;           // distance of one full step cycle

const TRAIL_STEP = 0.3;             // distance between breadcrumbs

const WAIT_FOR_CHILDREN = 4;        // guide pauses if a child lags this far

const PLAYER_CLEARANCE_GUIDE = 2;

const PLAYER_CLEARANCE_CHILD = 1.4;

const GIVE_UP_TIME = 4;             // seconds blocked by the player before skipping

// The class starts on the garden path, left of the player
const START_POSITION = new THREE.Vector3(-10, 0, 78);


// Shared colours

const COLORS = {
    jumper: 0x1F2D5A,       // navy school jumper
    trousers: 0x5A5D63,     // grey school trousers / skirt
    tights: 0x1F2D5A,
    vest: 0xE4EE3A,         // hi-vis yellow
    stripe: 0xC9CED6,       // reflective stripes
    shoes: 0x1B1A19,
    blazer: 0x2F5D50,       // guide's green blazer
    guideTrousers: 0x33363D,
    shirt: 0xF2F0EA,
    lanyard: 0xB0161E,
    badge: 0xFFFFFF,
    flag: 0xF07A1A,         // guide's orange flag
    pole: 0x2B2B2B,
    dark: 0x1B1410,
    eyeWhite: 0xF5F1E8,
    mouth: 0x8E3B3B
};


// Each child: skin, hair, hair style, skirt or trousers, backpack colour

const CHILDREN = [
    { skin: 0xF1C9A5, hair: 0x5A3A22, hairStyle: "short",     skirt: false, backpack: 0xC0392B },
    { skin: 0x8D5A3B, hair: 0x15110E, hairStyle: "ponytail",  skirt: true,  backpack: 0x2E86C1 },
    { skin: 0xE8B88A, hair: 0xE2C46B, hairStyle: "long",      skirt: true,  backpack: 0x8E44AD },
    { skin: 0xD9A066, hair: 0x15110E, hairStyle: "short",     skirt: false, backpack: 0x27AE60 },
    { skin: 0xF3D2B3, hair: 0xB5522B, hairStyle: "short",     skirt: false, backpack: 0xE67E22 },
    { skin: 0x6B4226, hair: 0x15110E, hairStyle: "long",      skirt: true,  backpack: 0xE84393 },
    { skin: 0xC68642, hair: 0x3B2416, hairStyle: "ponytail",  skirt: false, backpack: 0x16A085 },
    { skin: 0xF1C9A5, hair: 0xE2C46B, hairStyle: "short",     skirt: false, backpack: 0xF1C40F }
];

const GUIDE_LOOK = { skin: 0xD9A066, hair: 0x2A1B12, hairStyle: "short" };


/* ========================================
   2. BUILDING A PERSON
======================================== */

// One material per colour, shared by everyone who uses it

const materialCache = new Map();

function material(color) {

    if (!materialCache.has(color)) {

        materialCache.set(color, new THREE.MeshStandardMaterial({
            color,
            roughness: 0.8,
            metalness: 0
        }));
    }

    return materialCache.get(color);
}


function addBox(parent, w, h, d, x, y, z, color) {

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));

    mesh.position.set(x, y, z);

    mesh.castShadow = true;

    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}


/**
 * Builds a box person facing +z (same proportions as the visitor).
 * look: { skin, hair, hairStyle, top, sleeves, bottom, legs, skirt,
 *         vest, backpack, lanyard }
 * Arms and legs hang from pivot groups so they can swing.
 */
function buildPerson(look) {

    const root = new THREE.Group();

    // dynamic: the obstacle map ignores moving people
    root.userData = { type: "person", dynamic: true };

    const body = new THREE.Group();

    root.add(body);

    const HIP_Y = 2.15;


    // A. LEGS: hip pivot -> thigh, knee pivot -> shin + shoe

    const legColor = look.skirt ? look.legs : look.bottom;

    const legs = [1, -1].map(side => {

        const hip = new THREE.Group();

        hip.position.set(0.27 * side, HIP_Y, 0);

        body.add(hip);

        addBox(hip, 0.44, 0.95, 0.44, 0, -0.475, 0, legColor);

        const knee = new THREE.Group();

        knee.position.y = -0.95;

        hip.add(knee);

        addBox(knee, 0.4, 0.95, 0.4, 0, -0.475, 0, legColor);

        addBox(knee, 0.48, 0.25, 0.72, 0, -1.07, 0.12, COLORS.shoes);

        return { hip, knee };
    });

    if (look.skirt) {

        addBox(body, 1.24, 0.6, 0.72, 0, HIP_Y - 0.2, 0, look.bottom);
    }


    // B. TORSO (+ optional hi-vis vest, backpack, lanyard)

    addBox(body, 1.2, 1.45, 0.65, 0, HIP_Y + 0.725, 0, look.top);

    if (look.vest) {

        addBox(body, 1.26, 1.2, 0.71, 0, HIP_Y + 0.78, 0, COLORS.vest);

        addBox(body, 1.28, 0.08, 0.73, 0, HIP_Y + 0.5, 0, COLORS.stripe);

        addBox(body, 1.28, 0.08, 0.73, 0, HIP_Y + 1.0, 0, COLORS.stripe);
    }

    if (look.backpack) {

        addBox(body, 0.85, 0.95, 0.35, 0, HIP_Y + 0.8, -0.5, look.backpack);

        addBox(body, 0.87, 0.3, 0.37, 0, HIP_Y + 1.15, -0.5, COLORS.dark);  // flap
    }

    if (look.lanyard) {

        addBox(body, 0.5, 0.14, 0.5, 0, 3.62, 0, COLORS.shirt);             // shirt collar

        addBox(body, 0.06, 0.55, 0.02, 0, 3.25, 0.335, COLORS.lanyard);     // lanyard strap

        addBox(body, 0.28, 0.36, 0.03, 0, 2.86, 0.34, COLORS.badge);        // staff badge
    }


    // C. ARMS: shoulder pivot -> upper arm, elbow pivot -> forearm + hand.
    //    "hand" is an empty group where an item (flag) can be attached.
    //    The person faces +z, so their left side is +x.

    const sleeves = look.sleeves || look.top;

    const arms = {};

    for (const [name, side] of [["left", 1], ["right", -1]]) {

        const shoulder = new THREE.Group();

        shoulder.position.set(0.78 * side, 3.45, 0);

        body.add(shoulder);

        addBox(shoulder, 0.34, 0.75, 0.36, 0, -0.375, 0, sleeves);

        const elbow = new THREE.Group();

        elbow.position.y = -0.75;

        shoulder.add(elbow);

        addBox(elbow, 0.3, 0.6, 0.32, 0, -0.3, 0, sleeves);

        addBox(elbow, 0.3, 0.25, 0.3, 0, -0.72, 0, look.skin);

        const hand = new THREE.Group();

        hand.position.y = -0.75;

        elbow.add(hand);

        arms[name] = { shoulder, elbow, hand };
    }


    // D. HEAD with a face and hair

    addBox(body, 0.3, 0.2, 0.3, 0, 3.7, 0, look.skin);                      // neck

    const head = new THREE.Group();

    head.position.y = 3.8;

    body.add(head);

    addBox(head, 0.8, 0.85, 0.8, 0, 0.42, 0, look.skin);

    for (const side of [-1, 1]) {

        addBox(head, 0.17, 0.12, 0.02, 0.18 * side, 0.5, 0.405, COLORS.eyeWhite);

        addBox(head, 0.08, 0.09, 0.02, 0.18 * side, 0.5, 0.42, COLORS.dark);

        addBox(head, 0.2, 0.05, 0.02, 0.18 * side, 0.64, 0.405, look.hair);  // eyebrows match hair
    }

    addBox(head, 0.1, 0.16, 0.12, 0, 0.36, 0.45, look.skin);                // nose

    addBox(head, 0.3, 0.06, 0.02, 0, 0.2, 0.405, COLORS.mouth);             // smile

    addBox(head, 0.86, 0.22, 0.86, 0, 0.8, 0, look.hair);                   // hair on top

    if (look.hairStyle === "long") {

        addBox(head, 0.88, 0.95, 0.18, 0, 0.42, -0.38, look.hair);           // long hair at back

        for (const side of [-1, 1]) {
            addBox(head, 0.1, 0.7, 0.55, 0.43 * side, 0.5, -0.12, look.hair);  // sides
        }

    } else {

        addBox(head, 0.86, 0.55, 0.15, 0, 0.58, -0.38, look.hair);           // short hair at back
    }

    if (look.hairStyle === "ponytail") {

        addBox(head, 0.22, 0.5, 0.22, 0, 0.45, -0.56, look.hair);
    }

    return { root, body, head, legs, arms, stepPhase: 0 };
}


/* ========================================
   3. POSES AND MOVEMENT HELPERS
======================================== */

// Move a value smoothly towards a target

function approach(value, target, rate, dt) {

    return value + (target - value) * Math.min(1, rate * dt);
}


// Turn angle `from` towards `to` by at most `step`, the short way round

function turnTowards(from, to, step) {

    const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));

    return from + Math.max(-step, Math.min(step, diff));
}


// Turn the whole person to face a point

function face(person, point, dt) {

    const dx = point.x - person.root.position.x;

    const dz = point.z - person.root.position.z;

    if (Math.hypot(dx, dz) > 0.01) {

        person.root.rotation.y = turnTowards(person.root.rotation.y, Math.atan2(dx, dz), 5 * dt);
    }
}


// Walking: legs and arms swing in opposite directions.
// person.armHold.left/right, when set, keeps that arm at a fixed
// angle instead of swinging (e.g. the guide holding up the flag).

function poseWalking(person) {

    const s = Math.sin(person.stepPhase);

    const c = Math.cos(person.stepPhase);

    person.legs[0].hip.rotation.x = -s * 0.5;

    person.legs[1].hip.rotation.x = s * 0.5;

    person.legs[0].knee.rotation.x = Math.max(0, c) * 0.9;

    person.legs[1].knee.rotation.x = Math.max(0, -c) * 0.9;

    const hold = person.armHold || {};

    person.arms.left.shoulder.rotation.x = hold.left !== undefined ? hold.left : s * 0.45;

    person.arms.right.shoulder.rotation.x = hold.right !== undefined ? hold.right : -s * 0.45;

    person.body.position.y = -Math.abs(s) * 0.08;
}


// Standing: limbs relax back to straight (held arms stay where they are)

function poseStanding(person, dt) {

    for (const leg of person.legs) {

        leg.hip.rotation.x = approach(leg.hip.rotation.x, 0, 8, dt);

        leg.knee.rotation.x = approach(leg.knee.rotation.x, 0, 8, dt);
    }

    const hold = person.armHold || {};

    for (const name of ["left", "right"]) {

        const target = hold[name] !== undefined ? hold[name] : 0;

        person.arms[name].shoulder.rotation.x = approach(person.arms[name].shoulder.rotation.x, target, 6, dt);
    }

    person.body.position.y = approach(person.body.position.y, 0, 8, dt);
}


/**
 * Walk one frame towards a target point.
 * Returns the distance moved, 0 if already there,
 * or -1 if the player is in the way.
 */
function walkTowards(person, target, maxStep, stride, player, clearance, dt) {

    const position = person.root.position;

    const dx = target.x - position.x;

    const dz = target.z - position.z;

    const distance = Math.hypot(dx, dz);

    if (distance < 0.05) {
        return 0;
    }

    person.root.rotation.y = turnTowards(person.root.rotation.y, Math.atan2(dx, dz), 6 * dt);

    const step = Math.min(maxStep, distance);

    const nextX = position.x + dx / distance * step;

    const nextZ = position.z + dz / distance * step;


    // Never walk into the player (the player collides with people,
    // so walking into them could trap them)

    if (player) {

        const gapNow = Math.hypot(player.x - position.x, player.z - position.z);

        const gapNext = Math.hypot(player.x - nextX, player.z - nextZ);

        if (gapNext < clearance && gapNext < gapNow) {
            return -1;
        }
    }

    position.x = nextX;

    position.z = nextZ;


    // One full step cycle per stride, so the feet keep pace

    person.stepPhase += (step / stride) * Math.PI * 2;

    poseWalking(person);

    return step;
}


/* ========================================
   4. CREATE THE SCHOOL TRIP
======================================== */

/**
 * Adds the tour guide and the class to the scene.
 *
 * @param {THREE.Scene} scene
 * @param {THREE.Object3D[]} exhibits - exhibit groups to visit
 * @returns {{ group: THREE.Group, update: Function }}
 */
export function createSchoolTrip(scene, exhibits) {

    const grid = buildGrid(scene);

    const spots = exhibits.filter(Boolean).map(viewingSpot);

    const group = new THREE.Group();

    group.name = "School Trip";

    scene.add(group);


    // ---- The guide, with the orange flag raised in the left hand ----

    const guide = buildPerson({
        ...GUIDE_LOOK,
        top: COLORS.blazer,
        bottom: COLORS.guideTrousers,
        lanyard: true
    });

    guide.root.name = "Tour Guide";

    addBox(guide.arms.left.hand, 0.05, 1.6, 0.05, 0, -0.6, 0, COLORS.pole);   // flag pole

    addBox(guide.arms.left.hand, 0.04, 0.45, 0.65, 0, -1.15, 0.33, COLORS.flag); // flag

    guide.armHold = { left: -2.9 };      // arm raised, so the flag points up

    guide.root.position.copy(START_POSITION);

    guide.root.rotation.y = Math.PI;     // face the museum

    group.add(guide.root);


    // ---- The children, in pairs behind the guide ----

    const children = CHILDREN.map((look, index) => {

        const child = buildPerson({
            ...look,
            top: COLORS.jumper,
            bottom: COLORS.trousers,
            legs: COLORS.tights,
            vest: true
        });

        child.root.name = "School Child " + (index + 1);

        child.root.scale.setScalar(CHILD_SCALE);

        child.head.scale.setScalar(CHILD_HEAD_SCALE);

        // Pair number and side: 0 = first pair, side -1/+1
        child.followDistance = 1.8 + Math.floor(index / 2) * 1.1;

        child.side = index % 2 === 0 ? -1 : 1;

        child.fidget = { action: null, timer: 1 + Math.random() * 4, time: 0, lookTurn: 0 };

        child.root.position.set(
            START_POSITION.x + child.side * 0.5,
            0,
            START_POSITION.z + child.followDistance
        );

        child.root.rotation.y = Math.PI;

        group.add(child.root);

        return child;
    });


    /* ---- Breadcrumb trail ---- */

    // Each point: { pos, dist } where dist is how far the guide
    // had walked when dropping it. Pre-filled with a straight line
    // behind the start, where the children are standing.

    let guideDistance = 12;

    let trailStart = 0;

    let trail = [];

    for (let d = 0; d <= 12; d += TRAIL_STEP) {

        trail.push({
            pos: new THREE.Vector3(START_POSITION.x, 0, START_POSITION.z + 12 - d),
            dist: d
        });
    }


    // The point on the trail at a given walked distance,
    // and the walking direction there

    function trailPoint(dist) {

        let i = trail.length - 1;

        while (i > 0 && trail[i].dist > dist) {
            i--;
        }

        const a = trail[i];

        const b = trail[Math.min(i + 1, trail.length - 1)];

        const span = b.dist - a.dist;

        const t = span > 0 ? Math.min(1, Math.max(0, (dist - a.dist) / span)) : 0;

        const pos = a.pos.clone().lerp(b.pos, t);

        const dir = b.pos.clone().sub(a.pos);

        if (dir.lengthSq() < 1e-6 && i > 0) {
            dir.copy(a.pos).sub(trail[i - 1].pos);
        }

        return { pos, dir: dir.normalize() };
    }


    /* ---- Tour state ---- */

    let state = "walking";          // "walking" or "presenting"

    let path = [];

    let target = null;

    let presentTimer = 0;

    let blockedTimer = 0;

    let waitTimer = 0;

    let time = 0;

    const visited = new Set();


    // Choose the closest exhibit the class has not seen this round

    function chooseNextExhibit() {

        if (visited.size >= spots.length) {

            visited.clear();

            if (target) visited.add(target);
        }

        const candidates = spots
            .filter(spot => !visited.has(spot))
            .sort((a, b) =>
                a.stand.distanceTo(guide.root.position) - b.stand.distanceTo(guide.root.position));

        for (const spot of candidates) {

            const route = findPath(grid, guide.root.position, spot.stand);

            if (route) {

                target = spot;

                path = route;

                state = "walking";

                blockedTimer = 0;

                // New walk: the trail restarts at the guide. Children
                // wait in place until the guide is far enough ahead.
                trail = [{ pos: guide.root.position.clone().setY(0), dist: guideDistance }];

                trailStart = guideDistance;

                return;
            }

            visited.add(spot);
        }
    }

    chooseNextExhibit();


    // When the guide arrives: give every child a place in two rows
    // behind the guide, facing the exhibit. A place inside an obstacle,
    // or one the child cannot walk straight to, keeps the child where it is.

    function assignGatherPlaces() {

        const toExhibit = target.lookAt.clone().sub(guide.root.position).setY(0).normalize();

        const across = new THREE.Vector3(toExhibit.z, 0, -toExhibit.x);

        const offsets = [-2.1, -0.7, 0.7, 2.1];

        children.forEach((child, index) => {

            const row = Math.floor(index / 4);

            const place = guide.root.position.clone()
                .addScaledVector(toExhibit, -(2.4 + row * 1.3))
                .addScaledVector(across, offsets[index % 4] + row * 0.35)
                .setY(0);

            const ok = isFree(grid, toCol(place.x), toRow(place.z)) &&
                lineIsClear(grid, child.root.position, place);

            child.gatherPlace = ok ? place : child.root.position.clone();
        });
    }


    /* ---- Children ---- */

    // Small random actions while listening: hop, hand up, look around

    function updateFidget(child, dt) {

        const f = child.fidget;

        if (!f.action) {

            f.timer -= dt;

            if (f.timer <= 0) {

                f.action = ["hop", "hand", "look"][Math.floor(Math.random() * 3)];

                f.time = 0;

                f.lookTurn = (Math.random() * 2 - 1) * 0.7;
            }

            return;
        }

        f.time += dt;

        const durations = { hop: 0.45, hand: 1.6, look: 1.4 };

        if (f.action === "hop") {

            child.body.position.y = Math.sin(Math.PI * f.time / durations.hop) * 0.5;
        }

        if (f.action === "hand") {

            child.armHold = { right: -2.8 };     // "I have a question!"
        }

        if (f.action === "look") {

            child.head.rotation.y = approach(child.head.rotation.y, f.lookTurn, 6, dt);
        }

        if (f.time >= durations[f.action]) {

            f.action = null;

            f.timer = 2 + Math.random() * 5;

            child.armHold = null;

            child.body.position.y = 0;
        }
    }


    function updateChildren(dt, player) {

        let maxLag = 0;

        for (const child of children) {

            const stride = ADULT_STRIDE * CHILD_SCALE;

            const clearance = PLAYER_CLEARANCE_CHILD;


            // A. LISTENING: walk to the gather place, then face the exhibit

            if (state === "presenting" && child.gatherPlace) {

                const moved = walkTowards(child, child.gatherPlace, 2.5 * dt, stride, player, clearance, dt);

                if (moved <= 0) {

                    face(child, target.lookAt, dt);

                    if (!child.fidget.action || child.fidget.action !== "hop") {
                        poseStanding(child, dt);
                    }

                    updateFidget(child, dt);
                }

                continue;
            }


            // B. FOLLOWING: aim for the trail point this child's
            //    distance behind the guide, a little to its side

            child.fidget.action = null;

            child.armHold = null;

            child.head.rotation.y = approach(child.head.rotation.y, 0, 5, dt);

            const wanted = guideDistance - child.followDistance;

            if (wanted < trailStart) {

                // The guide has only just set off: wait and watch the guide
                face(child, guide.root.position, dt);

                poseStanding(child, dt);

                continue;
            }

            const { pos, dir } = trailPoint(wanted);

            const sideStep = new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(child.side * 0.5);

            const besidePos = pos.clone().add(sideStep);

            const goal = isFree(grid, toCol(besidePos.x), toRow(besidePos.z)) ? besidePos : pos;

            const lag = Math.hypot(goal.x - child.root.position.x, goal.z - child.root.position.z);

            maxLag = Math.max(maxLag, lag);

            // Hurry when far behind, slow down when close
            const speed = Math.min(CHILD_MAX_SPEED, 0.6 + lag * 2.5);

            const moved = walkTowards(child, goal, speed * dt, stride, player, clearance, dt);

            if (moved <= 0) {

                poseStanding(child, dt);
            }
        }

        return maxLag;
    }


    /* ---- Guide ---- */

    function updateGuide(dt, player, maxLag) {

        if (!target) {

            chooseNextExhibit();

            poseStanding(guide, dt);

            return;
        }


        // A. PRESENTING: point at the exhibit, then talk to the class

        if (state === "presenting") {

            presentTimer += dt;

            if (presentTimer < POINT_TIME) {

                face(guide, target.lookAt, dt);

                guide.armHold = { left: -2.9, right: -1.5 };       // pointing

            } else {

                const classCentre = new THREE.Vector3();

                children.forEach(child => classCentre.add(child.root.position));

                classCentre.divideScalar(children.length);

                face(guide, classCentre, dt);

                // Talking gestures with the free hand
                guide.armHold = { left: -2.9, right: -0.5 + Math.sin(time * 3) * 0.35 };

                guide.head.rotation.x = Math.sin(time * 4) * 0.06;  // small nods
            }

            poseStanding(guide, dt);

            if (presentTimer >= TALK_TIME) {

                visited.add(target);

                guide.armHold = { left: -2.9 };

                guide.head.rotation.x = 0;

                children.forEach(child => { child.gatherPlace = null; });

                chooseNextExhibit();
            }

            return;
        }


        // B. WALKING: wait if the class has fallen behind

        if (maxLag > WAIT_FOR_CHILDREN && waitTimer < 6) {

            waitTimer += dt;

            poseStanding(guide, dt);

            return;
        }

        waitTimer = 0;

        const waypoint = path[0];

        if (!waypoint) {

            // Arrived at the exhibit
            state = "presenting";

            presentTimer = 0;

            assignGatherPlaces();

            return;
        }

        const moved = walkTowards(guide, waypoint, GUIDE_SPEED * dt, ADULT_STRIDE, player, PLAYER_CLEARANCE_GUIDE, dt);

        if (moved === 0) {

            path.shift();

            return;
        }

        if (moved < 0) {

            // The player is in the way
            poseStanding(guide, dt);

            blockedTimer += dt;

            if (blockedTimer > GIVE_UP_TIME) {

                visited.add(target);

                chooseNextExhibit();
            }

            return;
        }

        blockedTimer = 0;

        guideDistance += moved;


        // Drop a breadcrumb for the children

        if (guideDistance - trail[trail.length - 1].dist >= TRAIL_STEP) {

            trail.push({ pos: guide.root.position.clone().setY(0), dist: guideDistance });

            // Forget breadcrumbs no child needs any more
            while (trail.length > 2 && trail[1].dist < guideDistance - 20) {
                trail.shift();
            }
        }
    }


    /**
     * Call once per frame from the animation loop.
     * @param {number} delta - seconds since the last frame
     * @param {THREE.Vector3} playerPosition - the camera position
     */
    function update(delta, playerPosition) {

        const dt = Math.min(Math.max(delta || 0, 0), 0.1);

        time += dt;

        const maxLag = updateChildren(dt, playerPosition);

        updateGuide(dt, playerPosition, maxLag);
    }

    return { group, update };
}
