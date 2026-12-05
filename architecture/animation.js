import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { SECTIONS } from "./config.js";


/* ========================================
   1. ANIMATION REGISTRIES & PALETTE
======================================== */

const PALETTE = {
    ivory: 0xE8DCC5,
    sandstone: 0xC5AD8A,
    gold: 0xC6A15B,
    burgundy: 0x722D38,
    darkWood: 0x594638
};

const rotating = [];
const oscillating = [];
let elapsedSeconds = 0;
let animationsPaused = false;


/* ========================================
   2. REGISTRATION HELPERS
======================================== */

/**
 * Register any Object3D for continuous delta-time rotation.
 * Prevents duplicate registration of the same object.
 *
 * @param {THREE.Object3D} object
 * @param {number} speed - Radians per second
 * @param {string} axis - "x", "y", "z", or "precess"
 * @param {string} label - Descriptive label for debugging
 */
export function registerRotation(object, speed = 1, axis = "y", label = "") {
    if (!object) {
        return;
    }

    const existing = rotating.find(item => item.object === object);
    if (existing) {
        existing.speed = speed;
        existing.axis = axis;
        return;
    }

    rotating.push({
        object,
        speed,
        axis,
        label: label || object.name || "Unnamed Rotating Exhibit"
    });
}

/**
 * Register gentle sinusoidal vertical float (bobbing) for a centerpiece.
 *
 * @param {THREE.Object3D} object
 * @param {number} amplitude - Vertical travel in world units
 * @param {number} speed - Frequency multiplier (rad/sec)
 * @param {string} label
 */
export function registerOscillation(object, amplitude = 0.12, speed = 1.6, label = "") {
    if (!object) {
        return;
    }

    const existing = oscillating.find(item => item.object === object);
    if (existing) {
        return;
    }

    oscillating.push({
        object,
        baseY: object.position.y,
        amplitude,
        speed,
        phase: oscillating.length * 1.1,
        label: label || object.name || "Unnamed Floating Exhibit"
    });
}


/* ========================================
   3. MEMBER 2 RING COORDINATION
======================================== */

/**
 * Locate Member 2's ring artifact in the scene if already integrated,
 * avoiding debug placeholders and our own fallback ring display.
 *
 * @param {THREE.Scene} scene
 * @returns {THREE.Object3D|null}
 */
export function findMember2Ring(scene) {
    if (!scene) {
        return null;
    }

    let found = null;

    scene.traverse(obj => {
        if (found) {
            return;
        }

        const id = (obj.userData && obj.userData.id) ? String(obj.userData.id).toLowerCase() : "";
        const name = obj.name ? obj.name.toLowerCase() : "";
        const isDebug = id.startsWith("debug-") || name.includes("debug");
        const isFallback = obj.userData && obj.userData.source === "member3-fallback-ring";

        if (isDebug || isFallback) {
            return;
        }

        if (id === "ring" || id === "artifact-ring" || (obj.userData && obj.userData.artifactType === "ring")) {
            found = obj;
        }
    });

    return found;
}

/**
 * Coordinate animation target:
 * - Animates Member 2's existing ring if available.
 * - Otherwise animates the provided fallback (e.g., Abstract Geometric Sculpture).
 *
 * @param {THREE.Scene} scene
 * @param {THREE.Object3D|null} fallbackObject
 * @returns {THREE.Object3D|null}
 */
export function bindRotatingExhibit(scene, fallbackObject = null) {
    const member2Ring = findMember2Ring(scene);

    if (member2Ring) {
        const spinPart = member2Ring.userData.rotatablePart || member2Ring;
        registerRotation(spinPart, 1.1, "y", "Member 2 Ring Artifact");
        return spinPart;
    }

    if (fallbackObject) {
        registerRotation(fallbackObject, 0.75, "y", "Abstract Geometric Sculpture Rotor");
        return fallbackObject;
    }

    return null;
}


/* ========================================
   4. ROYAL RING DISPLAY (COORDINATED WITH MEMBER 2)
======================================== */

function createRingPlaque(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 112;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#594638";
    ctx.fillRect(0, 0, 512, 112);

    ctx.strokeStyle = "#C6A15B";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 96);

    ctx.fillStyle = "#E8DCC5";
    ctx.font = "bold 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 44);

    ctx.fillStyle = "#C6A15B";
    ctx.font = "italic 22px Georgia, serif";
    ctx.fillText("Rotating Display — Royal Jewelry", 256, 80);

    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;

    return new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 0.46),
        new THREE.MeshBasicMaterial({ map: texture })
    );
}

/**
 * Coordinates the rotating Royal Ring exhibit in the Main Hall.
 * - If Member 2 has already added a ring artifact to the scene, attaches
 *   continuous rotation directly to it without duplicating the exhibit.
 * - Otherwise creates a polished classical display pedestal with a rotating
 *   golden royal signet ring in the Royal Jewelry zone.
 *
 * @param {THREE.Scene} scene
 * @returns {THREE.Object3D}
 */
export function createRingDisplay(scene) {
    const existingRing = findMember2Ring(scene);
    if (existingRing) {
        bindRotatingExhibit(scene, null);
        return existingRing;
    }

    const group = new THREE.Group();

    const woodMaterial = new THREE.MeshStandardMaterial({
        color: PALETTE.darkWood,
        roughness: 0.65,
        metalness: 0.06
    });

    const sandstoneMaterial = new THREE.MeshStandardMaterial({
        color: PALETTE.sandstone,
        roughness: 0.82,
        metalness: 0.04
    });

    const velvetMaterial = new THREE.MeshStandardMaterial({
        color: PALETTE.burgundy,
        roughness: 0.92,
        metalness: 0.0
    });

    const goldPhongMaterial = new THREE.MeshPhongMaterial({
        color: PALETTE.gold,
        specular: 0xFFF7DC,
        shininess: 120
    });

    const gemMaterial = new THREE.MeshPhongMaterial({
        color: PALETTE.burgundy,
        specular: 0xFFD0D8,
        shininess: 140
    });

    // Stepped sandstone base plinth
    const basePlinth = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.75, 0.38, 32),
        sandstoneMaterial
    );
    basePlinth.position.y = 0.19;
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    group.add(basePlinth);

    // Tapered dark wood column shaft
    const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.38, 2.45, 32),
        woodMaterial
    );
    pedestal.position.y = 0.38 + 1.225;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    group.add(pedestal);

    // Gold collar trim rings
    const lowerTrim = new THREE.Mesh(
        new THREE.TorusGeometry(1.38, 0.06, 12, 36),
        goldPhongMaterial
    );
    lowerTrim.rotation.x = Math.PI / 2;
    lowerTrim.position.y = 0.42;
    lowerTrim.castShadow = true;
    group.add(lowerTrim);

    const upperTrim = new THREE.Mesh(
        new THREE.TorusGeometry(1.22, 0.06, 12, 36),
        goldPhongMaterial
    );
    upperTrim.rotation.x = Math.PI / 2;
    upperTrim.position.y = 2.86;
    upperTrim.castShadow = true;
    group.add(upperTrim);

    // Burgundy velvet display cushion
    const cushion = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.22, 0.24, 32),
        velvetMaterial
    );
    cushion.position.y = 2.98;
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    group.add(cushion);

    // Rotating Royal Ring assembly
    const ringAssembly = new THREE.Group();
    ringAssembly.name = "Royal Ring Rotor";
    ringAssembly.position.y = 4.35;

    const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.92, 0.18, 20, 64),
        goldPhongMaterial
    );
    band.castShadow = true;
    band.receiveShadow = true;
    ringAssembly.add(band);

    // Bezel setting & faceted royal ruby-burgundy gemstone on top of the ring
    const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.26, 0.22, 16),
        goldPhongMaterial
    );
    bezel.position.y = 1.04;
    bezel.castShadow = true;
    ringAssembly.add(bezel);

    const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        gemMaterial
    );
    gem.scale.set(1, 0.72, 1);
    gem.position.y = 1.22;
    gem.castShadow = true;
    ringAssembly.add(gem);

    // Subtle unlit gold inner halo (MeshBasicMaterial)
    const innerGlow = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.03, 10, 48),
        new THREE.MeshBasicMaterial({ color: PALETTE.ivory })
    );
    ringAssembly.add(innerGlow);

    group.add(ringAssembly);

    // Front readable museum plaque (MeshBasicMaterial)
    const plaque = createRingPlaque("Royal Signet Ring");
    plaque.position.set(0, 1.6, 1.32);
    group.add(plaque);

    const section = SECTIONS.jewelry;
    group.position.set(section.x, section.y, section.z + 9);
    group.name = "Royal Ring";
    group.userData = {
        id: "royal-ring",
        title: "Royal Signet Ring",
        description:
            "A ceremonial gold signet ring crowned with a faceted burgundy gemstone, rotating continuously on a dark wood and velvet museum pedestal.",
        audioPath: "",
        source: "member3-fallback-ring",
        rotatablePart: ringAssembly
    };

    scene.add(group);
    registerRotation(ringAssembly, 1.15, "y", "Royal Ring Assembly");
    registerOscillation(ringAssembly, 0.1, 1.8, "Royal Ring Float");

    return group;
}


/* ========================================
   5. FRAME-RATE-INDEPENDENT UPDATE LOOP
======================================== */

/**
 * Call once per frame with clock.getDelta() (in seconds).
 * Runs continuously and independently of user input.
 *
 * @param {number} delta - Seconds since last frame
 */
export function updateAnimations(delta) {
    if (animationsPaused) {
        return;
    }

    // Clamp delta to prevent large jumps when returning to an inactive browser tab
    const safeDelta = Math.min(Math.max(delta || 0, 0), 0.1);
    elapsedSeconds += safeDelta;

    for (const item of rotating) {
        if (item.axis === "x") {
            item.object.rotation.x += item.speed * safeDelta;
        } else if (item.axis === "z") {
            item.object.rotation.z += item.speed * safeDelta;
        } else if (item.axis === "precess") {
            item.object.rotation.y += item.speed * safeDelta;
            item.object.rotation.x = Math.sin(elapsedSeconds * 0.9) * 0.25;
        } else {
            item.object.rotation.y += item.speed * safeDelta;
        }
    }

    for (const item of oscillating) {
        item.object.position.y =
            item.baseY + Math.sin(elapsedSeconds * item.speed + item.phase) * item.amplitude;
    }
}

export function setAnimationsPaused(paused) {
    animationsPaused = Boolean(paused);
}

export function getAnimatedExhibits() {
    return {
        rotating: rotating.map(item => ({
            label: item.label,
            speed: item.speed,
            axis: item.axis
        })),
        oscillating: oscillating.map(item => ({
            label: item.label,
            amplitude: item.amplitude,
            speed: item.speed
        }))
    };
}
