import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { DIMENSIONS, COLORS } from "./config.js";
import { registerRotation, registerOscillation } from "./animation.js";


/* ========================================
   1. SHARED MUSEUM PALETTE & CONFIG
======================================== */

export const PALETTE = {
    ivory: 0xE8DCC5,
    sandstone: 0xC5AD8A,
    gold: 0xC6A15B,
    burgundy: 0x722D38,
    darkWood: 0x594638
};

/**
 * Curated Main Hall sculpture positions & Phase 2 spotlight anchors.
 * Every coordinate sits well inside the MAIN HALL (z: -25 .. +50),
 * completely clear of:
 *   - Central carpet (x: -5 .. +5)
 *   - Cross carpet (z: +7.5 .. +17.5)
 *   - Interior columns (x: ±7, z: -17.5, -2.5, 12.5, 27.5, 42.5)
 *   - Debug / Member 2 section anchors and Textile displays
 *   - Rear Masterpiece Gallery (z: -50 .. -25) — NEVER modified.
 */
export const SCULPTURE_SPOTS = {
    marbleBust: {
        position: { x: -15, y: 0, z: 22 },
        rotationY: Math.PI * 0.28,
        spotlightHeight: 16
    },
    abstractGeometric: {
        position: { x: 15, y: 0, z: 22 },
        rotationY: -Math.PI * 0.28,
        spotlightHeight: 16
    },
    ancientDecorative: {
        position: { x: 15, y: 0, z: -2 },
        rotationY: -Math.PI * 0.35,
        spotlightHeight: 16
    }
};


/* ========================================
   2. SHADOW & TEXTURE HELPERS
======================================== */

const textureLoader = new THREE.TextureLoader();

/**
 * Enable castShadow and receiveShadow on all meshes in an Object3D subtree,
 * except unlit MeshBasicMaterial accents/plaques where shadows aren't needed.
 */
function applyShadowSettings(root, cast = true, receive = true) {
    root.traverse(child => {
        if (child.isMesh) {
            const isBasic = child.material && child.material.isMeshBasicMaterial;
            child.castShadow = isBasic ? false : cast;
            child.receiveShadow = isBasic ? false : receive;
        }
    });
}

/**
 * Creates a procedural fallback CanvasTexture in the museum palette
 * when an external image fails to load.
 */
function createFallbackTexture(label = "Artwork") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#722D38";
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "#C6A15B";
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, 472, 472);

    ctx.strokeStyle = "#E8DCC5";
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 424, 424);

    // Subtle woven diamond motif
    ctx.strokeStyle = "rgba(198, 161, 91, 0.35)";
    ctx.lineWidth = 3;
    for (let y = 80; y < 440; y += 64) {
        for (let x = 80; x < 440; x += 64) {
            ctx.beginPath();
            ctx.moveTo(x, y - 20);
            ctx.lineTo(x + 20, y);
            ctx.lineTo(x, y + 20);
            ctx.lineTo(x - 20, y);
            ctx.closePath();
            ctx.stroke();
        }
    }

    ctx.fillStyle = "#E8DCC5";
    ctx.font = "bold 28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 256, 256);

    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
}

/**
 * Loads an external texture onto a MeshStandardMaterial with graceful fallback.
 * Preserved export for compatibility with textiles.js and existing rear paintings.
 *
 * options.painting (used by createFramedPlane, i.e. the gallery paintings):
 *  - Keeps the image at full resolution. Three.js r117 shrinks images whose
 *    sides are not powers of two (e.g. 960x1452 -> 512x1024) so it can build
 *    mipmaps, which makes paintings blurry. With mipmaps off and a plain
 *    linear filter, no resize is needed.
 *  - A missing file shows a plain grey canvas instead of the woven pattern.
 * Without options (textiles.js) the behaviour is unchanged.
 */
export function createImageMaterial(file, fallbackLabel = "Museum Exhibit", options = {}) {
    const material = new THREE.MeshStandardMaterial({
        color: 0xC5AD8A,
        roughness: 0.85,
        metalness: 0.0
    });

    textureLoader.load(
        "./textures/" + file,
        texture => {
            texture.encoding = THREE.sRGBEncoding;
            texture.anisotropy = 8;
            if (options.painting) {
                texture.generateMipmaps = false;
                texture.minFilter = THREE.LinearFilter;
            }
            material.map = texture;
            material.color.set(0xFFFFFF);
            material.needsUpdate = true;
        },
        undefined,
        () => {
            // One warning per missing file; the exhibit still appears
            if (options.painting) {
                console.warn("Missing texture: textures/" + file + " — showing a grey canvas.");
                material.color.set(0x8C8C8C);
                return;
            }
            console.warn("Missing texture: textures/" + file + " — using museum fallback pattern.");
            material.map = createFallbackTexture(fallbackLabel);
            material.color.set(0xFFFFFF);
            material.needsUpdate = true;
        }
    );

    return material;
}

/**
 * A textured plane with four frame bars facing +Z.
 * Preserved export for compatibility with textiles.js and existing rear paintings.
 */
export function createFramedPlane(width, height, file, frameColor) {
    const group = new THREE.Group();
    const border = 0.4;
    const depth = 0.4;

    const canvas = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        createImageMaterial(file, "Museum Exhibit", { painting: true })
    );
    canvas.position.z = 0.05;
    canvas.receiveShadow = true;
    group.add(canvas);

    const frameMaterial = new THREE.MeshPhongMaterial({
        color: frameColor,
        specular: 0x555555,
        shininess: 60
    });

    function addBar(w, h, x, y) {
        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, depth),
            frameMaterial
        );
        bar.position.set(x, y, 0);
        bar.castShadow = true;
        bar.receiveShadow = true;
        group.add(bar);
    }

    const outerWidth = width + border * 2;
    addBar(outerWidth, border, 0, height / 2 + border / 2);
    addBar(outerWidth, border, 0, -height / 2 - border / 2);
    addBar(border, height, -width / 2 - border / 2, 0);
    addBar(border, height, width / 2 + border / 2, 0);

    return group;
}


/* ========================================
   3. REUSABLE PLAQUE & PEDESTAL HELPERS
======================================== */

/**
 * Creates a museum title plaque using MeshBasicMaterial so typography
 * remains crisp and legible under all lighting modes.
 */
export function createPlaque(title, subtitle = "", width = 2.4, height = 0.62) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 132;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#594638";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#C6A15B";
    ctx.lineWidth = 7;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = "#E8DCC5";
    ctx.font = "bold 32px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, canvas.width / 2, subtitle ? 48 : 66);

    if (subtitle) {
        ctx.fillStyle = "#C6A15B";
        ctx.font = "italic 22px Georgia, serif";
        ctx.fillText(subtitle, canvas.width / 2, 92);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;

    const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({ map: texture })
    );
    plaque.name = title + " Plaque";
    return plaque;
}

/**
 * Reusable museum pedestal builder supporting three distinct architectural styles:
 * - "classical": fluted sandstone column pedestal with ivory plinth & gold moldings
 * - "modern": clean stepped sandstone & dark wood geometric plinth with gold reveal
 * - "ancient": wide tiered dark wood & burgundy ceremonial ziggurat plinth
 *
 * Returns { group, topY } so any sculpture can mount directly onto topY.
 */
export function createPedestal(options = {}) {
    const {
        style = "classical",
        height = 3.2,
        width = 2.6,
        title = "",
        subtitle = ""
    } = options;

    const group = new THREE.Group();
    group.name = (title ? title + " " : "") + "Pedestal";

    const sandstoneStd = new THREE.MeshStandardMaterial({
        color: PALETTE.sandstone,
        roughness: 0.84,
        metalness: 0.04
    });

    const ivoryStd = new THREE.MeshStandardMaterial({
        color: PALETTE.ivory,
        roughness: 0.72,
        metalness: 0.03
    });

    const darkWoodStd = new THREE.MeshStandardMaterial({
        color: PALETTE.darkWood,
        roughness: 0.62,
        metalness: 0.06
    });

    const burgundyStd = new THREE.MeshStandardMaterial({
        color: PALETTE.burgundy,
        roughness: 0.9,
        metalness: 0.0
    });

    const goldPhong = new THREE.MeshPhongMaterial({
        color: PALETTE.gold,
        specular: 0xFFF4D2,
        shininess: 110
    });

    const baseH = 0.45;
    const capH = 0.36;
    const shaftH = Math.max(1.0, height - baseH - capH);

    if (style === "classical") {
        // Stepped square ivory & sandstone base
        const lowerBase = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.55, 0.24, width + 0.55),
            sandstoneStd
        );
        lowerBase.position.y = 0.12;
        group.add(lowerBase);

        const upperBase = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.15, 0.21, width + 0.15),
            ivoryStd
        );
        upperBase.position.y = 0.345;
        group.add(upperBase);

        // Fluted cylindrical shaft
        const shaftRadius = width * 0.42;
        const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(shaftRadius * 0.94, shaftRadius, shaftH, 32),
            sandstoneStd
        );
        shaft.position.y = baseH + shaftH / 2;
        group.add(shaft);

        // 12 classical relief ribs around the shaft
        const fluteCount = 12;
        for (let i = 0; i < fluteCount; i++) {
            const angle = (i / fluteCount) * Math.PI * 2;
            const rib = new THREE.Mesh(
                new THREE.CylinderGeometry(0.065, 0.075, shaftH - 0.16, 8),
                ivoryStd
            );
            rib.position.set(
                Math.cos(angle) * (shaftRadius * 0.95),
                baseH + shaftH / 2,
                Math.sin(angle) * (shaftRadius * 0.95)
            );
            group.add(rib);
        }

        // Gold base & capital torus collars
        const lowerCollar = new THREE.Mesh(
            new THREE.TorusGeometry(shaftRadius + 0.05, 0.07, 12, 36),
            goldPhong
        );
        lowerCollar.rotation.x = Math.PI / 2;
        lowerCollar.position.y = baseH + 0.06;
        group.add(lowerCollar);

        const upperCollar = new THREE.Mesh(
            new THREE.TorusGeometry(shaftRadius * 0.96 + 0.05, 0.07, 12, 36),
            goldPhong
        );
        upperCollar.rotation.x = Math.PI / 2;
        upperCollar.position.y = baseH + shaftH - 0.05;
        group.add(upperCollar);

        // Burgundy accent band & square capital table
        const neckBand = new THREE.Mesh(
            new THREE.BoxGeometry(width - 0.08, 0.12, width - 0.08),
            burgundyStd
        );
        neckBand.position.y = baseH + shaftH + 0.06;
        group.add(neckBand);

        const cap = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.25, 0.24, width + 0.25),
            ivoryStd
        );
        cap.position.y = baseH + shaftH + 0.24;
        group.add(cap);
    } else if (style === "modern") {
        // Architectural stepped dark wood & sandstone pedestal
        const plinth = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.6, 0.3, width + 0.6),
            darkWoodStd
        );
        plinth.position.y = 0.15;
        group.add(plinth);

        const goldRevealBottom = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.2, 0.15, width + 0.2),
            goldPhong
        );
        goldRevealBottom.position.y = 0.375;
        group.add(goldRevealBottom);

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(width, shaftH, width),
            sandstoneStd
        );
        body.position.y = baseH + shaftH / 2;
        group.add(body);

        // Corner dark wood bevel pilasters
        const cornerOffset = width / 2 - 0.06;
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                const post = new THREE.Mesh(
                    new THREE.BoxGeometry(0.22, shaftH + 0.02, 0.22),
                    darkWoodStd
                );
                post.position.set(sx * cornerOffset, baseH + shaftH / 2, sz * cornerOffset);
                group.add(post);
            }
        }

        // Recessed burgundy velvet belt
        const belt = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.06, 0.14, width + 0.06),
            burgundyStd
        );
        belt.position.y = baseH + shaftH - 0.07;
        group.add(belt);

        // Gold top trim & dark wood deck
        const goldCapTrim = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.26, 0.12, width + 0.26),
            goldPhong
        );
        goldCapTrim.position.y = baseH + shaftH + 0.06;
        group.add(goldCapTrim);

        const deck = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.18, 0.24, width + 0.18),
            darkWoodStd
        );
        deck.position.y = baseH + shaftH + 0.24;
        group.add(deck);
    } else {
        // "ancient": wide ceremonial ziggurat plinth in dark wood, burgundy & gold
        const tier1 = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.85, 0.28, width + 0.85),
            darkWoodStd
        );
        tier1.position.y = 0.14;
        group.add(tier1);

        const tier2 = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.42, 0.22, width + 0.42),
            sandstoneStd
        );
        tier2.position.y = 0.39;
        group.add(tier2);

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(width, shaftH, width),
            darkWoodStd
        );
        body.position.y = baseH + shaftH / 2;
        group.add(body);

        // Framed burgundy recessed side panels
        const panelInset = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.06, shaftH * 0.56, width * 0.64),
            burgundyStd
        );
        panelInset.position.y = baseH + shaftH / 2;
        group.add(panelInset);

        const panelInsetZ = new THREE.Mesh(
            new THREE.BoxGeometry(width * 0.64, shaftH * 0.56, width + 0.06),
            burgundyStd
        );
        panelInsetZ.position.y = baseH + shaftH / 2;
        group.add(panelInsetZ);

        // Gold ceremonial molding bars
        const midTrim = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.16, 0.1, width + 0.16),
            goldPhong
        );
        midTrim.position.y = baseH + shaftH + 0.05;
        group.add(midTrim);

        const altarCap = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.35, 0.26, width + 0.35),
            darkWoodStd
        );
        altarCap.position.y = baseH + shaftH + 0.23;
        group.add(altarCap);
    }

    // Optional front-facing museum plaque (MeshBasicMaterial)
    if (title) {
        const plaque = createPlaque(title, subtitle, Math.min(width * 0.86, 2.3), 0.58);
        const frontZ = style === "classical"
            ? width * 0.46 + 0.12
            : width / 2 + 0.08;
        plaque.position.set(0, baseH + shaftH * 0.5, frontZ);
        group.add(plaque);
    }

    applyShadowSettings(group, true, true);
    return { group, topY: height };
}


/* ========================================
   4. SCULPTURE 1: CLASSICAL MARBLE BUST
======================================== */

/**
 * Builds "Bust of Aurelia" — a classical Greco-Roman marble bust
 * featuring polished ivory marble (MeshPhongMaterial), matte sandstone
 * classical pedestal (MeshStandardMaterial), golden laurel & fibula
 * accents, and an unlit museum plaque (MeshBasicMaterial).
 */
function createClassicalMarbleBust() {
    const exhibit = new THREE.Group();
    exhibit.name = "Classical Marble Bust";

    const { group: pedestal, topY } = createPedestal({
        style: "classical",
        height: 3.4,
        width: 2.5,
        title: "Bust of Aurelia",
        subtitle: "Classical Marble Sculpture"
    });
    exhibit.add(pedestal);

    const bustGroup = new THREE.Group();
    bustGroup.name = "Marble Bust Sculpture";
    bustGroup.position.y = topY;

    // Glossy polished Carrara ivory marble (MeshPhongMaterial — strong specular sheen)
    const marblePhong = new THREE.MeshPhongMaterial({
        color: PALETTE.ivory,
        specular: 0xFFFFFF,
        shininess: 95
    });

    // Slightly warmer satin ivory for sculpted drapery folds
    const marbleDrapery = new THREE.MeshPhongMaterial({
        color: 0xDFD1B8,
        specular: 0xFFF7E6,
        shininess: 68
    });

    // Brushed gold for classical laurel wreath & cloak clasp (MeshStandardMaterial)
    const goldMetal = new THREE.MeshStandardMaterial({
        color: PALETTE.gold,
        roughness: 0.28,
        metalness: 0.82
    });

    // 1. Turned classical marble socle (LatheGeometry)
    const soclePoints = [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.72, 0.0),
        new THREE.Vector2(0.72, 0.12),
        new THREE.Vector2(0.58, 0.2),
        new THREE.Vector2(0.34, 0.42),
        new THREE.Vector2(0.28, 0.62),
        new THREE.Vector2(0.42, 0.78),
        new THREE.Vector2(0.46, 0.88),
        new THREE.Vector2(0.01, 0.88)
    ];
    const socle = new THREE.Mesh(
        new THREE.LatheGeometry(soclePoints, 32),
        marblePhong
    );
    bustGroup.add(socle);

    // Subtle gold ring accent at socle collar
    const socleRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.035, 10, 32),
        goldMetal
    );
    socleRing.rotation.x = Math.PI / 2;
    socleRing.position.y = 0.56;
    bustGroup.add(socleRing);

    // 2. Sculpted classical chest & draped shoulders
    const torsoCore = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 28, 20),
        marblePhong
    );
    torsoCore.scale.set(1.22, 0.76, 0.62);
    torsoCore.position.set(0, 1.48, 0);
    bustGroup.add(torsoCore);

    // Classical shoulder ridges
    for (const side of [-1, 1]) {
        const shoulder = new THREE.Mesh(
            new THREE.SphereGeometry(0.48, 20, 16),
            marbleDrapery
        );
        shoulder.scale.set(1.05, 0.82, 0.78);
        shoulder.position.set(side * 0.94, 1.56, -0.02);
        bustGroup.add(shoulder);
    }

    // Diagonal Roman toga drapery folds sweeping across chest
    for (let i = 0; i < 3; i++) {
        const fold = new THREE.Mesh(
            new THREE.TorusGeometry(0.92 - i * 0.08, 0.085, 12, 32, Math.PI * 1.15),
            marbleDrapery
        );
        fold.position.set(0.08 - i * 0.06, 1.45 - i * 0.14, 0.16);
        fold.rotation.set(0.42, 0.18, -0.58);
        bustGroup.add(fold);
    }

    // Golden classical fibula brooch pinning the toga on the left shoulder
    const fibula = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.07, 20),
        goldMetal
    );
    fibula.rotation.x = Math.PI / 2;
    fibula.position.set(-0.68, 1.88, 0.42);
    bustGroup.add(fibula);

    // 3. Neck & collarbone transition
    const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.34, 0.68, 24),
        marblePhong
    );
    neck.position.set(0, 2.34, 0.02);
    bustGroup.add(neck);

    // 4. Sculpted Classical Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.95, 0.05);
    headGroup.rotation.y = 0.08; // Gentle classical contrapposto turn

    // Cranium
    const cranium = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 28, 24),
        marblePhong
    );
    cranium.scale.set(0.86, 1.08, 0.94);
    headGroup.add(cranium);

    // Jawline & chin contour
    const chin = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 20, 16),
        marblePhong
    );
    chin.scale.set(0.8, 0.78, 0.78);
    chin.position.set(0, -0.34, 0.18);
    headGroup.add(chin);

    // Sculpted straight Greco-Roman nose bridge
    const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.085, 0.32, 4),
        marblePhong
    );
    nose.position.set(0, -0.02, 0.51);
    nose.rotation.set(0.22, Math.PI / 4, 0);
    headGroup.add(nose);

    // Subtle sculpted brow arch
    const brow = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.07, 0.14),
        marblePhong
    );
    brow.position.set(0, 0.13, 0.43);
    headGroup.add(brow);

    // Subtle classical cheekbones
    for (const side of [-1, 1]) {
        const cheek = new THREE.Mesh(
            new THREE.SphereGeometry(0.15, 14, 12),
            marblePhong
        );
        cheek.scale.set(1.1, 0.7, 0.7);
        cheek.position.set(side * 0.22, -0.08, 0.38);
        headGroup.add(cheek);
    }

    // Classical wavy hair crown (sculpted curls around crown + rear chignon bun)
    const hairWaveCount = 14;
    for (let i = 0; i < hairWaveCount; i++) {
        const theta = (i / hairWaveCount) * Math.PI * 2;
        // Leave face area open (front z > 0.35 and lower)
        const isFront = Math.sin(theta) > 0.55;
        const wave = new THREE.Mesh(
            new THREE.SphereGeometry(isFront ? 0.16 : 0.2, 14, 12),
            marbleDrapery
        );
        wave.scale.set(1.0, 0.85, 1.0);
        wave.position.set(
            Math.cos(theta) * 0.44,
            isFront ? 0.44 : 0.24 + Math.cos(theta * 2) * 0.08,
            Math.sin(theta) * 0.45 - 0.06
        );
        headGroup.add(wave);
    }

    // Back classical hair chignon bun
    const chignon = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 18, 14),
        marbleDrapery
    );
    chignon.scale.set(1.05, 0.92, 0.85);
    chignon.position.set(0, 0.05, -0.54);
    headGroup.add(chignon);

    // Golden Laurel Circlet Crown
    const laurelBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.49, 0.032, 10, 36),
        goldMetal
    );
    laurelBand.rotation.x = Math.PI / 2 - 0.22;
    laurelBand.position.set(0, 0.32, -0.02);
    headGroup.add(laurelBand);

    for (let i = -4; i <= 4; i++) {
        if (i === 0) {
            continue;
        }
        const angle = i * 0.34;
        const leaf = new THREE.Mesh(
            new THREE.ConeGeometry(0.055, 0.22, 6),
            goldMetal
        );
        leaf.position.set(
            Math.sin(angle) * 0.51,
            0.35 + Math.cos(angle) * 0.06,
            Math.cos(angle) * 0.47 - 0.02
        );
        leaf.rotation.set(0.3, angle, -Math.sign(i) * 0.55);
        headGroup.add(leaf);
    }

    bustGroup.add(headGroup);
    exhibit.add(bustGroup);

    const spot = SCULPTURE_SPOTS.marbleBust;
    exhibit.position.set(spot.position.x, spot.position.y, spot.position.z);
    exhibit.rotation.y = spot.rotationY;

    exhibit.userData = {
        id: "classical-marble-bust",
        title: "Bust of Aurelia",
        description:
            "A classical Greco-Roman style marble bust crowned with a gilded laurel circlet and draped toga, sculpted in glossy ivory marble on a fluted sandstone pedestal.",
        audioPath: "",
        category: "3d-sculpture",
        materials: ["MeshPhongMaterial (marble)", "MeshStandardMaterial (sandstone & gold)", "MeshBasicMaterial (plaque)"]
    };

    applyShadowSettings(exhibit, true, true);
    return exhibit;
}


/* ========================================
   5. SCULPTURE 2: ABSTRACT GEOMETRIC SCULPTURE
======================================== */

/**
 * Builds "Solaris Kinetic Monolith" — a contemporary abstract geometric
 * composition combining TorusGeometry, SphereGeometry, ConeGeometry,
 * OctahedronGeometry, CylinderGeometry, and TorusKnotGeometry with
 * gold and sandstone accents. Its central kinetic armillary core rotates
 * continuously via animation.js.
 */
function createAbstractGeometricSculpture() {
    const exhibit = new THREE.Group();
    exhibit.name = "Abstract Geometric Sculpture";

    const { group: pedestal, topY } = createPedestal({
        style: "modern",
        height: 3.0,
        width: 2.6,
        title: "Solaris Monolith",
        subtitle: "Abstract Kinetic Sculpture"
    });
    exhibit.add(pedestal);

    const sculptureGroup = new THREE.Group();
    sculptureGroup.name = "Solaris Composition";
    sculptureGroup.position.y = topY;

    // Matte sandstone (MeshStandardMaterial)
    const sandstoneStd = new THREE.MeshStandardMaterial({
        color: PALETTE.sandstone,
        roughness: 0.85,
        metalness: 0.04
    });

    // Deep velvet burgundy accent (MeshStandardMaterial)
    const burgundyStd = new THREE.MeshStandardMaterial({
        color: PALETTE.burgundy,
        roughness: 0.82,
        metalness: 0.08
    });

    // High-gloss mirror gold (MeshPhongMaterial — visibly distinct specular highlight)
    const goldPhong = new THREE.MeshPhongMaterial({
        color: PALETTE.gold,
        specular: 0xFFF9E2,
        shininess: 130
    });

    // Unlit luminous gold/ivory core halo (MeshBasicMaterial — ignores scene lights)
    const luminousBasic = new THREE.MeshBasicMaterial({
        color: PALETTE.ivory
    });

    // 1. Static sculptural sandstone & gold cradle base
    const baseCone = new THREE.Mesh(
        new THREE.ConeGeometry(1.12, 0.85, 8),
        sandstoneStd
    );
    baseCone.position.y = 0.425;
    sculptureGroup.add(baseCone);

    const baseCollar = new THREE.Mesh(
        new THREE.TorusGeometry(0.96, 0.075, 14, 48),
        goldPhong
    );
    baseCollar.rotation.x = Math.PI / 2;
    baseCollar.position.y = 0.2;
    sculptureGroup.add(baseCollar);

    // Three sweeping angled sandstone monolith struts cradling the kinetic core
    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2;
        const strutGroup = new THREE.Group();
        strutGroup.rotation.y = angle;

        const lowerStrut = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.17, 1.55, 12),
            sandstoneStd
        );
        lowerStrut.position.set(0.75, 0.95, 0);
        lowerStrut.rotation.z = -0.36;
        strutGroup.add(lowerStrut);

        const capSphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 16, 14),
            goldPhong
        );
        capSphere.position.set(1.02, 1.66, 0);
        strutGroup.add(capSphere);

        sculptureGroup.add(strutGroup);
    }

    // 2. Rotating Kinetic Armillary Core (animated via animation.js)
    const kineticCore = new THREE.Group();
    kineticCore.name = "Solaris Kinetic Rotor";
    kineticCore.position.y = 2.68;

    // Outer tilted polished gold torus ring
    const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.38, 0.085, 20, 64),
        goldPhong
    );
    outerRing.rotation.set(0.45, 0.2, 0.32);
    kineticCore.add(outerRing);

    // Inner counter-tilted polished gold torus ring
    const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.04, 0.068, 18, 56),
        goldPhong
    );
    innerRing.rotation.set(-0.62, 0.95, -0.45);
    kineticCore.add(innerRing);

    // Faceted sandstone central crystal (OctahedronGeometry)
    const centralCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.56, 0),
        sandstoneStd
    );
    centralCrystal.scale.set(1.0, 1.28, 1.0);
    kineticCore.add(centralCrystal);

    // Unlit equatorial light-ring encircling the core (MeshBasicMaterial)
    const energyHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.74, 0.042, 12, 48),
        luminousBasic
    );
    energyHalo.rotation.x = Math.PI / 2;
    kineticCore.add(energyHalo);

    // Four orbital satellite spheres & cones mounted on the outer ring
    for (let i = 0; i < 4; i++) {
        const theta = (i / 4) * Math.PI * 2;
        const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.19, 18, 16),
            i % 2 === 0 ? burgundyStd : goldPhong
        );
        orb.position.set(
            Math.cos(theta) * 1.38,
            Math.sin(theta) * 0.56,
            Math.sin(theta) * 1.18
        );
        kineticCore.add(orb);

        const pointer = new THREE.Mesh(
            new THREE.ConeGeometry(0.08, 0.34, 8),
            goldPhong
        );
        pointer.position.set(
            Math.cos(theta) * 1.04,
            0.22 * (i % 2 === 0 ? 1 : -1),
            Math.sin(theta) * 1.04
        );
        pointer.rotation.z = Math.PI / 2;
        pointer.rotation.y = -theta;
        kineticCore.add(pointer);
    }

    // Crowning golden TorusKnot & vertical spire finial
    const finialKnot = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.28, 0.072, 64, 12, 2, 3),
        goldPhong
    );
    finialKnot.position.y = 1.62;
    kineticCore.add(finialKnot);

    const spire = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.72, 12),
        sandstoneStd
    );
    spire.position.y = 2.28;
    kineticCore.add(spire);

    sculptureGroup.add(kineticCore);
    exhibit.add(sculptureGroup);

    const spot = SCULPTURE_SPOTS.abstractGeometric;
    exhibit.position.set(spot.position.x, spot.position.y, spot.position.z);
    exhibit.rotation.y = spot.rotationY;

    exhibit.userData = {
        id: "abstract-geometric-sculpture",
        title: "Solaris Kinetic Monolith",
        description:
            "An abstract geometric art installation uniting matte sandstone monolith struts, specular gold armillary rings, burgundy counterweights, and an unlit luminous core in continuous rotational balance.",
        audioPath: "",
        category: "3d-sculpture",
        rotatablePart: kineticCore,
        materials: ["MeshStandardMaterial (sandstone & burgundy)", "MeshPhongMaterial (polished gold)", "MeshBasicMaterial (core halo & plaque)"]
    };

    applyShadowSettings(exhibit, true, true);

    // Register kinetic assembly for smooth delta-time continuous rotation
    registerRotation(kineticCore, 0.65, "y", "Solaris Kinetic Monolith Rotor");
    registerOscillation(kineticCore, 0.08, 1.35, "Solaris Kinetic Monolith Float");

    return exhibit;
}


/* ========================================
   6. SCULPTURE 3: ANCIENT DECORATIVE SCULPTURE
======================================== */

/**
 * Builds "Reliquary Stele of the Sun Temple" — an ancient ceremonial
 * decorative sculpture crafted from dark wood, polished ivory, and gold
 * filigree, visually distinct from both the bust and abstract kinetic sculpture.
 */
function createAncientDecorativeSculpture() {
    const exhibit = new THREE.Group();
    exhibit.name = "Ancient Decorative Sculpture";

    const { group: pedestal, topY } = createPedestal({
        style: "ancient",
        height: 2.8,
        width: 2.8,
        title: "Sun Temple Reliquary",
        subtitle: "Ancient Ceremonial Sculpture"
    });
    exhibit.add(pedestal);

    const totemGroup = new THREE.Group();
    totemGroup.name = "Ancient Reliquary Totem";
    totemGroup.position.y = topY;

    // Carved dark wood (MeshStandardMaterial)
    const darkWoodStd = new THREE.MeshStandardMaterial({
        color: PALETTE.darkWood,
        roughness: 0.68,
        metalness: 0.06
    });

    // Polished ancient ivory (MeshPhongMaterial)
    const ivoryPhong = new THREE.MeshPhongMaterial({
        color: PALETTE.ivory,
        specular: 0xFFF7E5,
        shininess: 85
    });

    // Brushed ceremonial gold (MeshStandardMaterial metallic)
    const goldMetal = new THREE.MeshStandardMaterial({
        color: PALETTE.gold,
        roughness: 0.3,
        metalness: 0.85
    });

    // Ceremonial burgundy sash (MeshStandardMaterial)
    const burgundyStd = new THREE.MeshStandardMaterial({
        color: PALETTE.burgundy,
        roughness: 0.88,
        metalness: 0.0
    });

    // Unlit sacred solar seal (MeshBasicMaterial)
    const solarSealBasic = new THREE.MeshBasicMaterial({
        color: PALETTE.gold
    });

    // 1. Two-tier stepped dark wood & gold altar deck
    const step1 = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.24, 2.3),
        darkWoodStd
    );
    step1.position.y = 0.12;
    totemGroup.add(step1);

    const step1Trim = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 0.07, 2.38),
        goldMetal
    );
    step1Trim.position.y = 0.26;
    totemGroup.add(step1Trim);

    const step2 = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.22, 1.75),
        darkWoodStd
    );
    step2.position.y = 0.4;
    totemGroup.add(step2);

    // 2. Central carved dark-wood ceremonial amphora/urn (LatheGeometry)
    const urnPoints = [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.56, 0.0),
        new THREE.Vector2(0.42, 0.25),
        new THREE.Vector2(0.32, 0.52),
        new THREE.Vector2(0.68, 1.05),
        new THREE.Vector2(0.76, 1.55),
        new THREE.Vector2(0.62, 2.02),
        new THREE.Vector2(0.38, 2.36),
        new THREE.Vector2(0.54, 2.66),
        new THREE.Vector2(0.48, 2.76),
        new THREE.Vector2(0.01, 2.76)
    ];
    const urn = new THREE.Mesh(
        new THREE.LatheGeometry(urnPoints, 28),
        darkWoodStd
    );
    urn.position.y = 0.5;
    totemGroup.add(urn);

    // Burgundy ceremonial belly band & golden filigree collars around the vessel
    const bellyBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.77, 0.75, 0.34, 28, 1, true),
        burgundyStd
    );
    bellyBand.position.y = 2.0;
    totemGroup.add(bellyBand);

    for (const ringY of [1.78, 2.22, 2.86]) {
        const radius = ringY === 2.86 ? 0.41 : 0.76;
        const band = new THREE.Mesh(
            new THREE.TorusGeometry(radius, 0.055, 10, 32),
            goldMetal
        );
        band.rotation.x = Math.PI / 2;
        band.position.y = ringY;
        totemGroup.add(band);
    }

    // 3. Four carved ivory corner columns framing the reliquary vessel
    const pillarOffsets = [
        [-0.88, -0.88],
        [0.88, -0.88],
        [-0.88, 0.88],
        [0.88, 0.88]
    ];

    for (const [px, pz] of pillarOffsets) {
        const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.14, 2.75, 16),
            ivoryPhong
        );
        pillar.position.set(px, 1.88, pz);
        totemGroup.add(pillar);

        // Gold base ring & lotus finial atop each ivory pillar
        const footRing = new THREE.Mesh(
            new THREE.CylinderGeometry(0.19, 0.21, 0.12, 16),
            goldMetal
        );
        footRing.position.set(px, 0.56, pz);
        totemGroup.add(footRing);

        const lotusCup = new THREE.Mesh(
            new THREE.ConeGeometry(0.19, 0.24, 8),
            goldMetal
        );
        lotusCup.rotation.x = Math.PI;
        lotusCup.position.set(px, 3.34, pz);
        totemGroup.add(lotusCup);

        const lotusPearl = new THREE.Mesh(
            new THREE.SphereGeometry(0.1, 14, 12),
            ivoryPhong
        );
        lotusPearl.position.set(px, 3.54, pz);
        totemGroup.add(lotusPearl);
    }

    // 4. Upper carved dark-wood canopy lintel connecting the four pillars
    const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(2.08, 0.22, 2.08),
        darkWoodStd
    );
    lintel.position.y = 3.24;
    totemGroup.add(lintel);

    const lintelGold = new THREE.Mesh(
        new THREE.BoxGeometry(2.16, 0.08, 2.16),
        goldMetal
    );
    lintelGold.position.y = 3.38;
    totemGroup.add(lintelGold);

    // 5. Ancient Ceremonial Solar Disc & Ivory Crescent Crest
    const crestGroup = new THREE.Group();
    crestGroup.position.y = 4.35;

    // Carved ivory crescent cradle (half TorusGeometry)
    const crescent = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.11, 16, 40, Math.PI),
        ivoryPhong
    );
    crescent.rotation.z = Math.PI;
    crescent.position.y = 0.08;
    crestGroup.add(crescent);

    // Central dark-wood & gold medallion disc
    const sunDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.56, 0.16, 32),
        goldMetal
    );
    sunDisc.rotation.x = Math.PI / 2;
    crestGroup.add(sunDisc);

    // Unlit luminous solar seal inlays on both front and back faces (MeshBasicMaterial)
    for (const faceZ of [0.09, -0.09]) {
        const seal = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.32, 0.02, 24),
            solarSealBasic
        );
        seal.rotation.x = Math.PI / 2;
        seal.position.z = faceZ;
        crestGroup.add(seal);
    }

    // 10 radiating golden sunbeams around the medallion
    const rayCount = 10;
    for (let i = 0; i < rayCount; i++) {
        const angle = (i / rayCount) * Math.PI * 2;
        const ray = new THREE.Mesh(
            new THREE.ConeGeometry(0.08, 0.36, 4),
            i % 2 === 0 ? goldMetal : ivoryPhong
        );
        ray.position.set(
            Math.cos(angle) * 0.72,
            Math.sin(angle) * 0.72,
            0
        );
        ray.rotation.z = angle - Math.PI / 2;
        crestGroup.add(ray);
    }

    // Small dark wood pedestal neck linking lintel to solar crest
    const crestNeck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.36, 0.48, 16),
        darkWoodStd
    );
    crestNeck.position.y = -0.68;
    crestGroup.add(crestNeck);

    totemGroup.add(crestGroup);
    exhibit.add(totemGroup);

    const spot = SCULPTURE_SPOTS.ancientDecorative;
    exhibit.position.set(spot.position.x, spot.position.y, spot.position.z);
    exhibit.rotation.y = spot.rotationY;

    exhibit.userData = {
        id: "ancient-decorative-sculpture",
        title: "Reliquary Stele of the Sun Temple",
        description:
            "An ancient ceremonial temple sculpture combining a carved dark-wood reliquary amphora, four polished ivory pillars with lotus finials, and a gilded solar disc crest.",
        audioPath: "",
        category: "3d-sculpture",
        materials: ["MeshStandardMaterial (dark wood, gold & burgundy)", "MeshPhongMaterial (polished ivory)", "MeshBasicMaterial (solar seal & plaque)"]
    };

    applyShadowSettings(exhibit, true, true);
    return exhibit;
}


/* ========================================
   7. REAR MASTERPIECE GALLERY
   The first three paintings are unchanged on the back wall.
   Three more hang on the side walls and on the gallery side of
   the partition wall (Task 4, six paintings in total).
======================================== */

// Each painting: id, title, short description (full text lives in
// exhibit-info.js), file in textures/, size, and where it hangs:
//   wall: "back" (default), "left", "right" or "front"
//         ("front" = the gallery side of the partition wall)
//   x: position along the back/front wall, z: along a side wall.
// Every painting is 8 units tall; widths follow the real canvas
// proportions.

const EXISTING_REAR_PAINTINGS = [
    {
        id: "mona-lisa",
        title: "Mona Lisa",
        description: "Leonardo da Vinci, early 16th century. Louvre, Paris.",
        file: "mona-lisa.jpg",
        x: -24, width: 5.3, height: 8
    },
    {
        id: "starry-night",
        title: "The Starry Night",
        description: "Vincent van Gogh, 1889. Museum of Modern Art, New York.",
        file: "starry-night.jpg",
        x: 0, width: 10, height: 8
    },
    {
        id: "pearl-earring",
        title: "Girl with a Pearl Earring",
        description: "Johannes Vermeer, about 1665. Mauritshuis, The Hague.",
        file: "pearl-earring.jpg",
        x: 24, width: 6.75, height: 8
    },

    // Left side wall, centred, facing into the gallery (48 x 63 cm canvas)
    {
        id: "impression-sunrise",
        title: "Impression, Sunrise",
        description: "Claude Monet, 1872. Musée Marmottan Monet, Paris.",
        file: "impression-sunrise.jpg",
        wall: "left", z: -37.5, width: 10.5, height: 8
    },

    // Right side wall, centred, facing the Monet (130 x 185 cm canvas)
    {
        id: "hay-wain",
        title: "The Hay Wain",
        description: "John Constable, 1821. National Gallery, London.",
        file: "hay-wain.jpg",
        wall: "right", z: -37.5, width: 11.39, height: 8
    },

    // Partition wall, left of the doorway, opposite the Mona Lisa
    // (91 x 73.5 cm). x = +24 on this wall is still free.
    {
        id: "the-scream",
        title: "The Scream",
        description: "Edvard Munch, 1893. National Museum, Oslo.",
        file: "the-scream.jpg",
        wall: "front", x: -24, width: 6.46, height: 8
    }
];


// Where a painting hangs: position on the wall and which way it faces.
// A framed plane faces +z, so it is turned to face into the room.
// 0.4 = half the frame depth (0.2) + half the wall thickness (0.2),
// the same offset the original back-wall paintings use.

function getWallPlacement(data, centerY) {
    const halfWidth = DIMENSIONS.width / 2;
    const galleryZ = -DIMENSIONS.depth / 2 + DIMENSIONS.galleryDepth;

    switch (data.wall) {
        case "left":
            return { x: -halfWidth + 0.4, y: centerY, z: data.z, rotationY: Math.PI / 2 };
        case "right":
            return { x: halfWidth - 0.4, y: centerY, z: data.z, rotationY: -Math.PI / 2 };
        case "front":
            return { x: data.x, y: centerY, z: galleryZ - 0.4, rotationY: Math.PI };
        default:
            return { x: data.x, y: centerY, z: -DIMENSIONS.depth / 2 + 0.4, rotationY: 0 };
    }
}

function createRearPlaque(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 96;

    const context = canvas.getContext("2d");
    context.fillStyle = "#594638";
    context.fillRect(0, 0, 512, 96);
    context.fillStyle = "#E8DCC5";
    context.font = "bold 34px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, 256, 48);

    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;

    return new THREE.Mesh(
        new THREE.PlaneGeometry(5, 0.94),
        new THREE.MeshBasicMaterial({ map: texture })
    );
}

function createExistingRearPaintings(scene) {
    const centerY = 7.5;

    return EXISTING_REAR_PAINTINGS.map(data => {
        const painting = createFramedPlane(
            data.width, data.height, data.file, COLORS.gold
        );

        const plaque = createRearPlaque(data.title);
        plaque.position.set(0, -data.height / 2 - 1.3, 0.05);
        painting.add(plaque);

        const place = getWallPlacement(data, centerY);
        painting.position.set(place.x, place.y, place.z);
        painting.rotation.y = place.rotationY;
        painting.name = data.title;
        painting.userData = {
            id: data.id,
            title: data.title,
            description: data.description,
            audioPath: ""
        };

        scene.add(painting);
        return painting;
    });
}


/* ========================================
   8. PUBLIC GALLERY BUILDERS & PHASE 2 HOOKS
======================================== */

/**
 * Builds the three new 3D sculptural art installations in the MAIN HALL.
 */
export function createSculptureGallery(scene) {
    const sculptures = [
        createClassicalMarbleBust(),
        createAbstractGeometricSculpture(),
        createAncientDecorativeSculpture()
    ];

    for (const sculpture of sculptures) {
        scene.add(sculpture);
    }

    return sculptures;
}

/**
 * Phase 2 helper: returns world-space target coordinates for Main Hall
 * sculpture spotlights without touching the rear Masterpiece Gallery.
 */
export function getMainHallSpotlightTargets() {
    return Object.entries(SCULPTURE_SPOTS).map(([key, spot]) => ({
        id: key,
        target: new THREE.Vector3(spot.position.x, 4.5, spot.position.z),
        lampPosition: new THREE.Vector3(
            spot.position.x * 0.82,
            spot.spotlightHeight,
            spot.position.z + 2.5
        )
    }));
}

/**
 * Main entry point called by main.js.
 * Preserves the existing rear Masterpiece Gallery completely untouched,
 * and adds Member 3's three 3D sculptural installations to the MAIN HALL.
 */
export function createGallery(scene) {
    const existingRearPaintings = createExistingRearPaintings(scene);
    const mainHallSculptures = createSculptureGallery(scene);

    return [...existingRearPaintings, ...mainHallSculptures];
}
