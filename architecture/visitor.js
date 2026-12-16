import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";


/* ========================================
   WANDERING VISITOR
   A blocky museum visitor that walks from
   exhibit to exhibit, looks at each one for
   6 seconds, then moves on, forever.
======================================== */

// HOW IT WORKS (overview)
// 1. BODY: the character is built from boxes. Arms and legs
//    hang from "pivot" groups placed at the shoulders, hips
//    and knees, so rotating a pivot swings the whole limb.
// 2. MAP: at start-up the floor is divided into a grid of
//    small squares. Every square under an obstacle (wall,
//    column, pedestal, hedge...) is marked as blocked.
// 3. PATH: to reach an exhibit, a breadth-first search (BFS)
//    finds the shortest route through free squares, and the
//    route is then simplified into a few straight lines.
// 4. STATES: the visitor is always either WALKING to the
//    next exhibit or LOOKING at the current one (6 seconds).
// 5. ANIMATION: while walking, a "step phase" angle grows
//    over time; sin(phase) swings the legs and arms in
//    opposite directions, like a real walk.


/* ========================================
   1. SETTINGS
======================================== */

const LOOK_TIME = 6;          // seconds spent at each exhibit
const WALK_SPEED = 3.2;       // world units per second
const TURN_SPEED = 5;         // radians per second
const STRIDE = 3.4;           // distance covered by one full step cycle

const LEG_SWING = 0.5;        // max hip angle (radians)
const ARM_SWING = 0.45;       // max shoulder angle (radians)
const KNEE_BEND = 0.9;        // max knee angle (radians)

const PLAYER_CLEARANCE = 2;   // stop this far from the player
const GIVE_UP_TIME = 4;       // seconds blocked before choosing another exhibit

const START_POSITION = new THREE.Vector3(5, 0, 80); // garden path, near the player

// Navigation grid (covers the museum and the garden)
const CELL = 0.5;             // size of one grid square
const GRID_MIN_X = -40, GRID_MAX_X = 40;
const GRID_MIN_Z = -50, GRID_MAX_Z = 100;
const BODY_RADIUS = 0.9;      // obstacles are widened by this much

const COLORS = {
    skin: 0xE0B48F,
    hair: 0x3A2618,
    shirt: 0x3B6E8F,
    trousers: 0x2F3542,
    shoes: 0x1E1A17,
    eyeWhite: 0xF5F1E8,
    dark: 0x1B1410,
    mouth: 0x8E3B3B
};


/* ========================================
   2. BUILD THE CHARACTER
======================================== */

function material(color) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0 });
}

// Add a box to a parent group and return it
function addBox(parent, w, h, d, x, y, z, mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

// The character faces +z in its own (local) space.
function buildCharacter() {
    const m = {
        skin: material(COLORS.skin),
        hair: material(COLORS.hair),
        shirt: material(COLORS.shirt),
        trousers: material(COLORS.trousers),
        shoes: material(COLORS.shoes),
        eyeWhite: material(COLORS.eyeWhite),
        dark: material(COLORS.dark),
        mouth: material(COLORS.mouth)
    };

    const root = new THREE.Group();     // moves around the museum
    root.name = "Wandering Visitor";
    root.userData = { type: "visitor", dynamic: true };   // dynamic: ignored by the obstacle map

    const body = new THREE.Group();     // bobs up and down while walking
    root.add(body);

    const HIP_Y = 2.15;


    // A. LEGS: hip pivot -> thigh, knee pivot -> shin + shoe

    function buildLeg(side) {
        const hip = new THREE.Group();
        hip.position.set(0.27 * side, HIP_Y, 0);
        body.add(hip);

        addBox(hip, 0.46, 0.95, 0.46, 0, -0.475, 0, m.trousers);   // thigh

        const knee = new THREE.Group();
        knee.position.y = -0.95;
        hip.add(knee);

        addBox(knee, 0.42, 0.95, 0.42, 0, -0.475, 0, m.trousers);  // shin
        addBox(knee, 0.5, 0.25, 0.75, 0, -1.07, 0.12, m.shoes);    // shoe

        return { hip, knee };
    }

    const leftLeg = buildLeg(1);
    const rightLeg = buildLeg(-1);


    // B. TORSO: one rectangular block (shirt)

    addBox(body, 1.2, 1.45, 0.65, 0, HIP_Y + 0.725, 0, m.shirt);


    // C. ARMS: shoulder pivot -> upper arm, elbow pivot -> forearm + hand

    function buildArm(side) {
        const shoulder = new THREE.Group();
        shoulder.position.set(0.78 * side, 3.45, 0);
        body.add(shoulder);

        addBox(shoulder, 0.34, 0.75, 0.36, 0, -0.375, 0, m.shirt);  // upper arm

        const elbow = new THREE.Group();
        elbow.position.y = -0.75;
        shoulder.add(elbow);

        addBox(elbow, 0.3, 0.6, 0.32, 0, -0.3, 0, m.skin);          // forearm
        addBox(elbow, 0.3, 0.25, 0.3, 0, -0.72, 0, m.skin);         // hand

        return { shoulder, elbow };
    }

    const leftArm = buildArm(1);
    const rightArm = buildArm(-1);


    // D. HEAD with a simple face (all on the +z side)

    addBox(body, 0.3, 0.2, 0.3, 0, 3.7, 0, m.skin);                 // neck

    const head = new THREE.Group();     // rotates to look up/down/around
    head.position.y = 3.8;
    body.add(head);

    addBox(head, 0.8, 0.85, 0.8, 0, 0.42, 0, m.skin);               // face block
    addBox(head, 0.86, 0.22, 0.86, 0, 0.8, 0, m.hair);              // hair on top
    addBox(head, 0.86, 0.55, 0.15, 0, 0.58, -0.38, m.hair);         // hair at back

    for (const side of [-1, 1]) {
        addBox(head, 0.17, 0.12, 0.02, 0.18 * side, 0.5, 0.405, m.eyeWhite); // eye
        addBox(head, 0.08, 0.09, 0.02, 0.18 * side, 0.5, 0.42, m.dark);      // pupil
        addBox(head, 0.2, 0.05, 0.02, 0.18 * side, 0.64, 0.405, m.dark);     // eyebrow
    }

    addBox(head, 0.1, 0.16, 0.12, 0, 0.36, 0.45, m.skin);           // nose
    addBox(head, 0.28, 0.05, 0.02, 0, 0.2, 0.405, m.mouth);         // mouth

    return { root, body, head, leftLeg, rightLeg, leftArm, rightArm };
}


/* ========================================
   3. NAVIGATION GRID
======================================== */

const COLS = Math.round((GRID_MAX_X - GRID_MIN_X) / CELL);
const ROWS = Math.round((GRID_MAX_Z - GRID_MIN_Z) / CELL);

export const toCol = x => Math.floor((x - GRID_MIN_X) / CELL);
export const toRow = z => Math.floor((z - GRID_MIN_Z) / CELL);
export const cellX = col => GRID_MIN_X + (col + 0.5) * CELL;   // centre of a square
export const cellZ = row => GRID_MIN_Z + (row + 0.5) * CELL;

// Build the grid: 1 = blocked, 0 = free.
// Only obstacles at body height count: floors, carpets and
// grass (below 0.2) and roofs or signs (above 4.6) are ignored.
// Moving characters (userData.dynamic) are ignored too, so one
// character's start position never becomes a wall for another.
function isDynamic(object) {
    for (let node = object; node; node = node.parent) {
        if (node.userData && node.userData.dynamic) return true;
    }
    return false;
}

export function buildGrid(scene) {
    const blocked = new Uint8Array(COLS * ROWS);

    scene.updateMatrixWorld(true);

    scene.traverseVisible(object => {
        if (!object.isMesh || isDynamic(object)) {
            return;
        }

        const box = new THREE.Box3().setFromObject(object);

        if (box.max.y < 0.2 || box.min.y > 4.6) {
            return;
        }

        // Mark every square under the (widened) obstacle
        const c0 = Math.max(0, toCol(box.min.x - BODY_RADIUS));
        const c1 = Math.min(COLS - 1, toCol(box.max.x + BODY_RADIUS));
        const r0 = Math.max(0, toRow(box.min.z - BODY_RADIUS));
        const r1 = Math.min(ROWS - 1, toRow(box.max.z + BODY_RADIUS));

        for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
                blocked[r * COLS + c] = 1;
            }
        }
    });

    return blocked;
}

export function isFree(grid, col, row) {
    return col >= 0 && row >= 0 && col < COLS && row < ROWS &&
        grid[row * COLS + col] === 0;
}

// If a point is inside an obstacle, find the closest free square
// by searching outwards in growing square rings.
export function nearestFreeCell(grid, x, z) {
    const col = toCol(x), row = toRow(z);

    for (let ring = 0; ring < 40; ring++) {
        for (let dr = -ring; dr <= ring; dr++) {
            for (let dc = -ring; dc <= ring; dc++) {
                if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
                if (isFree(grid, col + dc, row + dr)) {
                    return { col: col + dc, row: row + dr };
                }
            }
        }
    }
    return null;
}

// Is the straight line from a to b clear of obstacles?
export function lineIsClear(grid, a, b) {
    const steps = Math.ceil(a.distanceTo(b) / (CELL * 0.5));
    for (let i = 0; i <= steps; i++) {
        const t = i / Math.max(steps, 1);
        const x = a.x + (b.x - a.x) * t;
        const z = a.z + (b.z - a.z) * t;
        if (!isFree(grid, toCol(x), toRow(z))) return false;
    }
    return true;
}

// Breadth-first search from start to goal over free squares.
// Returns a short list of points to walk through, or null.
export function findPath(grid, from, to) {
    const start = nearestFreeCell(grid, from.x, from.z);
    const goal = nearestFreeCell(grid, to.x, to.z);
    if (!start || !goal) return null;

    const startIndex = start.row * COLS + start.col;
    const goalIndex = goal.row * COLS + goal.col;

    // cameFrom[i] = the square we reached square i from (-1 = not visited)
    const cameFrom = new Int32Array(COLS * ROWS).fill(-1);
    cameFrom[startIndex] = startIndex;

    const queue = [startIndex];
    let head = 0;

    // 8 directions: 4 straight + 4 diagonal
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

    while (head < queue.length) {
        const current = queue[head++];
        if (current === goalIndex) break;

        const col = current % COLS;
        const row = (current - col) / COLS;

        for (const [dc, dr] of dirs) {
            const nc = col + dc, nr = row + dr;
            if (!isFree(grid, nc, nr)) continue;

            // Diagonal moves may not cut the corner of an obstacle
            if (dc !== 0 && dr !== 0 &&
                (!isFree(grid, col + dc, row) || !isFree(grid, col, row + dr))) continue;

            const next = nr * COLS + nc;
            if (cameFrom[next] !== -1) continue;

            cameFrom[next] = current;
            queue.push(next);
        }
    }

    if (cameFrom[goalIndex] === -1) return null;   // unreachable

    // Walk backwards from the goal to rebuild the route
    const cells = [];
    for (let i = goalIndex; i !== startIndex; i = cameFrom[i]) {
        const col = i % COLS;
        cells.push(new THREE.Vector3(cellX(col), 0, cellZ((i - col) / COLS)));
    }
    cells.reverse();

    // Simplify: from each point, jump to the farthest point that can
    // be reached in a straight line. This removes the zig-zag of grid
    // squares and leaves a few long, natural-looking segments.
    const path = [];
    let anchor = from.clone().setY(0);
    let i = 0;
    while (i < cells.length) {
        let far = i;
        for (let j = cells.length - 1; j > i; j--) {
            if (lineIsClear(grid, anchor, cells[j])) { far = j; break; }
        }
        path.push(cells[far]);
        anchor = cells[far];
        i = far + 1;
    }
    return path;
}


/* ========================================
   4. WHERE TO STAND FOR EACH EXHIBIT
======================================== */

// Every exhibit faces its own local +z direction (paintings face
// out of the wall, textiles and sculptures face the hall), so the
// visitor stands a little in front of it, along that direction.
export function viewingSpot(exhibit) {
    const box = new THREE.Box3().setFromObject(exhibit);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    const front = new THREE.Vector3(0, 0, 1)
        .applyQuaternion(exhibit.getWorldQuaternion(new THREE.Quaternion()));
    front.y = 0;
    front.normalize();

    // Half the exhibit's depth along "front", plus room to step back
    // for tall exhibits (paintings and textiles)
    const halfDepth = (Math.abs(front.x) * size.x + Math.abs(front.z) * size.z) / 2;
    const distance = halfDepth + 1.5 + size.y * 0.3;

    return {
        exhibit,
        stand: center.clone().addScaledVector(front, distance).setY(0),
        lookAt: center
    };
}


/* ========================================
   5. SMALL HELPERS
======================================== */

// Turn angle `from` towards `to` by at most `step`, the short way round
function turnTowards(from, to, step) {
    let diff = to - from;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));   // wrap to -PI..PI
    return from + Math.max(-step, Math.min(step, diff));
}

// Move a value smoothly towards a target (used to relax limbs)
function approach(value, target, rate, delta) {
    return value + (target - value) * Math.min(1, rate * delta);
}


/* ========================================
   6. CREATE THE VISITOR
======================================== */

/**
 * Adds the visitor to the scene. Call after every exhibit and the
 * garden exist, so they are all treated as obstacles.
 *
 * @param {THREE.Scene} scene
 * @param {THREE.Object3D[]} exhibits - exhibit groups to visit
 * @returns {{ group: THREE.Group, update: Function }}
 */
export function createVisitor(scene, exhibits) {

    // Build the map BEFORE adding the visitor, so it does not
    // see its own body as an obstacle
    const grid = buildGrid(scene);

    const spots = exhibits.filter(Boolean).map(viewingSpot);

    const character = buildCharacter();
    const { root, body, head, leftLeg, rightLeg, leftArm, rightArm } = character;

    const start = nearestFreeCell(grid, START_POSITION.x, START_POSITION.z);
    root.position.set(cellX(start.col), 0, cellZ(start.row));
    root.rotation.y = Math.PI;          // face the museum (-z)
    scene.add(root);


    // ---- State ----
    let state = "walking";      // "walking" or "looking"
    let path = [];              // points still to walk through
    let target = null;          // the spot being walked to / looked at
    let lookTimer = 0;
    let blockedTimer = 0;
    let stepPhase = 0;
    let time = 0;
    const visited = new Set();


    // Choose the closest exhibit not seen yet in this round
    function chooseNextExhibit() {
        if (visited.size >= spots.length) {
            visited.clear();            // seen everything: start a new round
            if (target) visited.add(target);
        }

        const candidates = spots
            .filter(spot => !visited.has(spot))
            .sort((a, b) =>
                a.stand.distanceTo(root.position) - b.stand.distanceTo(root.position));

        for (const spot of candidates) {
            const route = findPath(grid, root.position, spot.stand);
            if (route) {
                target = spot;
                path = route;
                state = "walking";
                blockedTimer = 0;
                return;
            }
            visited.add(spot);          // unreachable: skip it this round
            console.warn("visitor.js: cannot reach " + spot.exhibit.userData.id);
        }
    }

    chooseNextExhibit();


    // ---- Animation poses ----

    // Walking: legs and arms swing in opposite directions.
    // Negative x-rotation moves a limb forward.
    function poseWalking() {
        const s = Math.sin(stepPhase);
        const c = Math.cos(stepPhase);

        leftLeg.hip.rotation.x = -s * LEG_SWING;
        rightLeg.hip.rotation.x = s * LEG_SWING;

        // A knee bends while its leg swings forward (lifting the foot)
        leftLeg.knee.rotation.x = Math.max(0, c) * KNEE_BEND;
        rightLeg.knee.rotation.x = Math.max(0, -c) * KNEE_BEND;

        // Each arm swings with the opposite leg
        leftArm.shoulder.rotation.x = s * ARM_SWING;
        rightArm.shoulder.rotation.x = -s * ARM_SWING;
        leftArm.elbow.rotation.x = -0.25;
        rightArm.elbow.rotation.x = -0.25;

        // The body is lowest when the legs are furthest apart
        body.position.y = -Math.abs(s) * 0.08;
    }

    // Standing: limbs relax back to straight
    function poseStanding(delta) {
        for (const joint of [leftLeg.hip, rightLeg.hip, leftLeg.knee, rightLeg.knee,
                             leftArm.shoulder, rightArm.shoulder]) {
            joint.rotation.x = approach(joint.rotation.x, 0, 8, delta);
        }
        leftArm.elbow.rotation.x = approach(leftArm.elbow.rotation.x, -0.1, 8, delta);
        rightArm.elbow.rotation.x = approach(rightArm.elbow.rotation.x, -0.1, 8, delta);
        body.position.y = approach(body.position.y, 0, 8, delta);
    }


    // ---- Per-frame update ----

    /**
     * Call once per frame from the animation loop.
     * @param {number} delta - seconds since the last frame
     * @param {THREE.Vector3} playerPosition - the camera position
     */
    function update(delta, playerPosition) {
        const dt = Math.min(Math.max(delta || 0, 0), 0.1);  // avoid jumps after tab switches
        time += dt;

        if (!target) {
            chooseNextExhibit();
            poseStanding(dt);
            return;
        }


        // A. LOOKING: face the exhibit and study it for LOOK_TIME seconds

        if (state === "looking") {
            const toExhibit = target.lookAt.clone().sub(root.position);
            root.rotation.y = turnTowards(
                root.rotation.y, Math.atan2(toExhibit.x, toExhibit.z), TURN_SPEED * dt);

            // Tilt the head up towards the exhibit and turn it slowly,
            // as if studying the details
            const eyeHeight = 4.3;
            const horizontal = Math.hypot(toExhibit.x, toExhibit.z);
            const pitch = -Math.atan2(target.lookAt.y - eyeHeight, horizontal);
            head.rotation.x = approach(head.rotation.x, Math.max(-0.5, Math.min(0.4, pitch)), 3, dt);
            head.rotation.y = Math.sin(time * 0.8) * 0.2;

            poseStanding(dt);

            lookTimer += dt;
            if (lookTimer >= LOOK_TIME) {
                visited.add(target);
                chooseNextExhibit();
            }
            return;
        }


        // B. WALKING: follow the path points one by one

        head.rotation.x = approach(head.rotation.x, 0, 4, dt);
        head.rotation.y = approach(head.rotation.y, 0, 4, dt);

        const waypoint = path[0];

        if (!waypoint) {
            // Reached the viewing spot
            state = "looking";
            lookTimer = 0;
            return;
        }

        const toWaypoint = waypoint.clone().sub(root.position).setY(0);
        const distance = toWaypoint.length();

        if (distance < 0.15) {
            path.shift();
            return;
        }

        // Face the walking direction (smooth turn)
        root.rotation.y = turnTowards(
            root.rotation.y, Math.atan2(toWaypoint.x, toWaypoint.z), TURN_SPEED * dt);

        const step = Math.min(WALK_SPEED * dt, distance);
        const next = root.position.clone().addScaledVector(toWaypoint.normalize(), step);


        // C. DON'T WALK INTO THE PLAYER
        // The player collides with the visitor, so walking into the
        // player could trap them. Wait instead; if the player keeps
        // blocking the way, go and see a different exhibit.

        if (playerPosition) {
            const gapNow = Math.hypot(playerPosition.x - root.position.x, playerPosition.z - root.position.z);
            const gapNext = Math.hypot(playerPosition.x - next.x, playerPosition.z - next.z);

            if (gapNext < PLAYER_CLEARANCE && gapNext < gapNow) {
                poseStanding(dt);
                blockedTimer += dt;
                if (blockedTimer > GIVE_UP_TIME) {
                    visited.add(target);
                    chooseNextExhibit();
                }
                return;
            }
        }

        blockedTimer = 0;
        root.position.copy(next);


        // D. WALK CYCLE: one full cycle (2 steps) per STRIDE units,
        // so the feet keep pace with the ground instead of sliding

        stepPhase += (step / STRIDE) * Math.PI * 2;
        poseWalking();
    }

    return { group: root, update };
}
