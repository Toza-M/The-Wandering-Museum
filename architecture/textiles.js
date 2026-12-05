import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { SECTIONS } from "./config.js";
import { PALETTE, createImageMaterial, createPlaque } from "./gallery.js";


/* ========================================
   1. TEXTILE EXHIBITS DATA & SOURCE CREDITS
======================================== */

/**
 * External Public-Domain Image Credits (CC0 / Open Access):
 *
 * 1. textures/textile-1.jpg
 *    "Carpet with Triple-Arch Design" (Ottoman, ca. 1575–1590)
 *    Silk, wool, and cotton.
 *    Source: The Metropolitan Museum of Art, New York (Accession No. 22.100.51)
 *
 * 2. textures/textile-2.jpg
 *    "Medallion Carpet" (Safavid Iran, 16th century, detail)
 *    Silk, wool, and metal-wrapped thread.
 *    Source: The Metropolitan Museum of Art, New York (Open Access Collection)
 */
export const TEXTILE_EXHIBITS = [
    {
        id: "textile-1",
        title: "Triple-Arch Ottoman Carpet",
        subtitle: "ca. 1575–1590 • The Met",
        description:
            "Woven silk, wool, and cotton prayer carpet featuring a classical triple-arch architectural motif (ca. 1575–1590). Image credit: The Metropolitan Museum of Art (Open Access).",
        file: "textile-1.jpg",
        credit: "The Metropolitan Museum of Art, New York (Open Access / CC0)",
        offsetZ: -6.2
    },
    {
        id: "textile-2",
        title: "Safavid Medallion Carpet",
        subtitle: "16th Century • The Met",
        description:
            "Intricate 16th-century Safavid medallion carpet woven with silk, wool, and gilt metal-wrapped thread. Image credit: The Metropolitan Museum of Art (Open Access).",
        file: "textile-2.jpg",
        credit: "The Metropolitan Museum of Art, New York (Open Access / CC0)",
        offsetZ: 6.2
    }
];

export const TEXTILE_DISPLAY_CONFIG = {
    xOffsetFromSection: 10, // Places displays at x = 32, well inside the 40-unit wall and clear of walkways
    panelWidth: 5.8,
    panelHeight: 7.6,
    plinthHeight: 1.35
};


/* ========================================
   2. DECORATIVE TEXTILE FRAME & STAND BUILDER
======================================== */

function createOrnateTextilePanel(width, height, file, title) {
    const panelGroup = new THREE.Group();
    panelGroup.name = title + " Framed Panel";

    const outerBorder = 0.44;
    const innerFillet = 0.14;
    const frameDepth = 0.42;

    // Lacquered dark wood outer frame (MeshPhongMaterial — glossy wood sheen)
    const darkWoodFrameMat = new THREE.MeshPhongMaterial({
        color: PALETTE.darkWood,
        specular: 0x8F755D,
        shininess: 68
    });

    // Specular gold inner molding fillet (MeshPhongMaterial)
    const goldFilletMat = new THREE.MeshPhongMaterial({
        color: PALETTE.gold,
        specular: 0xFFF4CE,
        shininess: 115
    });

    // Matte burgundy museum backing board (MeshStandardMaterial)
    const backingMat = new THREE.MeshStandardMaterial({
        color: PALETTE.burgundy,
        roughness: 0.9,
        metalness: 0.0
    });

    // Textured woven fabric plane (MeshStandardMaterial with missing-texture fallback)
    const textileMaterial = createImageMaterial(file, title);
    textileMaterial.roughness = 0.9;
    textileMaterial.metalness = 0.0;

    const fabricPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        textileMaterial
    );
    fabricPlane.position.z = 0.12;
    fabricPlane.receiveShadow = true;
    panelGroup.add(fabricPlane);

    // Solid burgundy backing panel so the display looks finished from the rear too
    const backing = new THREE.Mesh(
        new THREE.BoxGeometry(width + innerFillet * 2, height + innerFillet * 2, 0.18),
        backingMat
    );
    backing.position.z = 0.0;
    backing.castShadow = true;
    backing.receiveShadow = true;
    panelGroup.add(backing);

    // Helper to add horizontal/vertical frame bars
    function addBars(innerW, innerH, thickness, depth, zOffset, material) {
        const totalW = innerW + thickness * 2;
        const specs = [
            [totalW, thickness, 0, innerH / 2 + thickness / 2],
            [totalW, thickness, 0, -innerH / 2 - thickness / 2],
            [thickness, innerH, -innerW / 2 - thickness / 2, 0],
            [thickness, innerH, innerW / 2 + thickness / 2, 0]
        ];

        for (const [w, h, x, y] of specs) {
            const bar = new THREE.Mesh(
                new THREE.BoxGeometry(w, h, depth),
                material
            );
            bar.position.set(x, y, zOffset);
            bar.castShadow = true;
            bar.receiveShadow = true;
            panelGroup.add(bar);
        }
    }

    // Inner gold fillet trim
    addBars(width, height, innerFillet, 0.28, 0.06, goldFilletMat);

    // Outer dark wood decorative museum frame
    addBars(
        width + innerFillet * 2,
        height + innerFillet * 2,
        outerBorder,
        frameDepth,
        0.04,
        darkWoodFrameMat
    );

    // Corner gold rosette medallions on the four outer corners
    const cornerX = width / 2 + innerFillet + outerBorder / 2;
    const cornerY = height / 2 + innerFillet + outerBorder / 2;
    for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
            const rosette = new THREE.Mesh(
                new THREE.CylinderGeometry(0.16, 0.18, 0.08, 16),
                goldFilletMat
            );
            rosette.rotation.x = Math.PI / 2;
            rosette.position.set(sx * cornerX, sy * cornerY, frameDepth / 2 + 0.05);
            rosette.castShadow = true;
            panelGroup.add(rosette);
        }
    }

    return panelGroup;
}

function createTextileMuseumStand(width, panelHeight, plinthHeight, title, subtitle) {
    const standGroup = new THREE.Group();
    standGroup.name = title + " Display Stand";

    const sandstoneStd = new THREE.MeshStandardMaterial({
        color: PALETTE.sandstone,
        roughness: 0.84,
        metalness: 0.04
    });

    const darkWoodStd = new THREE.MeshStandardMaterial({
        color: PALETTE.darkWood,
        roughness: 0.65,
        metalness: 0.06
    });

    const burgundyStd = new THREE.MeshStandardMaterial({
        color: PALETTE.burgundy,
        roughness: 0.92,
        metalness: 0.0
    });

    const goldPhong = new THREE.MeshPhongMaterial({
        color: PALETTE.gold,
        specular: 0xFFF4D2,
        shininess: 115
    });

    const baseWidth = width + 1.8;

    // 1. Stepped sandstone & dark wood plinth
    const lowerPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(baseWidth + 0.5, 0.32, 2.2),
        sandstoneStd
    );
    lowerPlinth.position.y = 0.16;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    standGroup.add(lowerPlinth);

    const upperPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(baseWidth, 0.42, 1.65),
        darkWoodStd
    );
    upperPlinth.position.y = 0.32 + 0.21;
    upperPlinth.castShadow = true;
    upperPlinth.receiveShadow = true;
    standGroup.add(upperPlinth);

    // Burgundy recessed velvet strip across the plinth
    const velvetStrip = new THREE.Mesh(
        new THREE.BoxGeometry(baseWidth + 0.04, 0.12, 1.69),
        burgundyStd
    );
    velvetStrip.position.y = 0.53;
    standGroup.add(velvetStrip);

    // Gold top cap trim
    const plinthTrim = new THREE.Mesh(
        new THREE.BoxGeometry(baseWidth + 0.14, 0.08, 1.78),
        goldPhong
    );
    plinthTrim.position.y = 0.78;
    plinthTrim.castShadow = true;
    standGroup.add(plinthTrim);

    // 2. Twin turned display support posts with brass collars & top finials
    const postX = width / 2 + 0.56;
    const postHeight = panelHeight + 1.45;
    for (const sx of [-1, 1]) {
        const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.17, postHeight, 16),
            darkWoodStd
        );
        post.position.set(sx * postX, 0.8 + postHeight / 2, 0.04);
        post.castShadow = true;
        post.receiveShadow = true;
        standGroup.add(post);

        // Brass base collar
        const baseCollar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.27, 0.18, 16),
            goldPhong
        );
        baseCollar.position.set(sx * postX, 0.9, 0.04);
        baseCollar.castShadow = true;
        standGroup.add(baseCollar);

        // Crowning golden finial orb
        const finial = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 16, 14),
            goldPhong
        );
        finial.position.set(sx * postX, 0.8 + postHeight + 0.16, 0.04);
        finial.castShadow = true;
        standGroup.add(finial);
    }

    // 3. Low museum barrier bollards & burgundy velvet cord along front of plinth
    const bollardZ = 0.95;
    const bollardSpan = width / 2 + 0.2;
    for (const sx of [-1, 1]) {
        const bollard = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.08, 0.95, 12),
            darkWoodStd
        );
        bollard.position.set(sx * bollardSpan, 0.32 + 0.475, bollardZ);
        bollard.castShadow = true;
        standGroup.add(bollard);

        const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.1, 12, 10),
            goldPhong
        );
        cap.position.set(sx * bollardSpan, 1.3, bollardZ);
        cap.castShadow = true;
        standGroup.add(cap);
    }

    // Gently sagging velvet barrier cord (TubeGeometry along a 3-point curve)
    const ropeCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-bollardSpan, 1.16, bollardZ),
        new THREE.Vector3(0, 0.96, bollardZ + 0.04),
        new THREE.Vector3(bollardSpan, 1.16, bollardZ)
    );
    const rope = new THREE.Mesh(
        new THREE.TubeGeometry(ropeCurve, 20, 0.035, 8, false),
        burgundyStd
    );
    rope.castShadow = true;
    standGroup.add(rope);

    // 4. Museum title & attribution plaque on front plinth (MeshBasicMaterial)
    const plaque = createPlaque(title, subtitle, 2.8, 0.62);
    plaque.position.set(0, 0.54, 1.12);
    plaque.rotation.x = -0.22;
    standGroup.add(plaque);

    return standGroup;
}


/* ========================================
   3. PUBLIC BUILDER & PHASE 2 HOOKS
======================================== */

/**
 * Builds the two museum textile displays in the MAIN HALL's
 * Textiles & Carpets collection zone.
 *
 * @param {THREE.Scene} scene
 * @returns {THREE.Group[]}
 */
export function createTextiles(scene) {
    const section = SECTIONS.textiles;
    const { xOffsetFromSection, panelWidth, panelHeight, plinthHeight } = TEXTILE_DISPLAY_CONFIG;

    return TEXTILE_EXHIBITS.map(data => {
        const group = new THREE.Group();

        const stand = createTextileMuseumStand(
            panelWidth,
            panelHeight,
            plinthHeight,
            data.title,
            data.subtitle
        );
        group.add(stand);

        const panel = createOrnateTextilePanel(
            panelWidth,
            panelHeight,
            data.file,
            data.title
        );
        panel.position.y = plinthHeight + panelHeight / 2 + 0.45;
        group.add(panel);

        group.position.set(
            section.x + xOffsetFromSection,
            section.y,
            section.z + data.offsetZ
        );
        group.rotation.y = -Math.PI / 2; // Face the center of the Main Hall
        group.name = data.title;
        group.userData = {
            id: data.id,
            title: data.title,
            description: data.description,
            credit: data.credit,
            audioPath: "",
            category: "textile-exhibit"
        };

        scene.add(group);
        return group;
    });
}

/**
 * Phase 2 helper: returns Main Hall spotlight coordinates for each textile display.
 */
export function getTextileSpotlightTargets() {
    const section = SECTIONS.textiles;
    return TEXTILE_EXHIBITS.map(data => ({
        id: data.id,
        target: new THREE.Vector3(
            section.x + TEXTILE_DISPLAY_CONFIG.xOffsetFromSection,
            5.2,
            section.z + data.offsetZ
        ),
        lampPosition: new THREE.Vector3(
            section.x + TEXTILE_DISPLAY_CONFIG.xOffsetFromSection - 7,
            15,
            section.z + data.offsetZ
        )
    }));
}
