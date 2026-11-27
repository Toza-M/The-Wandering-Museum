
import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { DIMENSIONS, COLORS } from "./config.js";


export function buildMuseum(scene) {

    const museum = new THREE.Group();

    museum.name = "Museum";

    scene.add(museum);

    const W = DIMENSIONS.width;
    const D = DIMENSIONS.depth;
    const H = DIMENSIONS.height;
    const T = DIMENSIONS.wallThickness;


    /* ========================================
       1. MATERIALS
    ======================================== */

    const wallMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.wall,
        roughness: 0.8
    });

    const floorMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.floor,
        roughness: 0.4
    });

    const columnMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.column,
        roughness: 0.7
    });

    const goldMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.gold,
        metalness: 0.6,
        roughness: 0.35
    });

    const carpetMaterial = new THREE.MeshLambertMaterial({
        color: COLORS.carpet
    });

    const galleryMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.galleryWall
    });

    const ceilingMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.ceiling,
        side: THREE.DoubleSide
    });


    /* ========================================
       2. HELPER FUNCTION - CREATE BOX
    ======================================== */

    function createBox(width, height, depth,
                       x, y, z, material) {

        const geometry = new THREE.BoxGeometry(
            width, height, depth
        );

        const mesh = new THREE.Mesh(
            geometry, material
        );

        mesh.position.set(x, y, z);

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        museum.add(mesh);

        return mesh;
    }


    /* ========================================
       3. FLOOR
    ======================================== */

    createBox(
        W, 0.3, D,
        0, -0.15, 0,
        floorMaterial
    );

    // Outside entrance platform

    createBox(
        12, 0.3, 8,
        0, -0.15, 34,
        floorMaterial
    );


    /* ========================================
       4. EXTERIOR WALLS
    ======================================== */

    // Left wall

    createBox(
        T, H, D,
        -W / 2, H / 2, 0,
        wallMaterial
    );

    // Right wall

    createBox(
        T, H, D,
        W / 2, H / 2, 0,
        wallMaterial
    );

    // Back wall

    createBox(
        W, H, T,
        0, H / 2, -D / 2,
        wallMaterial
    );


    /* ========================================
       5. FRONT WALL AND MAIN ENTRANCE
    ======================================== */

    const entranceWidth = DIMENSIONS.entranceWidth;

    const frontWallWidth = (W - entranceWidth) / 2;

    // Left side of entrance

    createBox(
        frontWallWidth, H, T,
        -(entranceWidth / 2 + frontWallWidth / 2),
        H / 2,
        D / 2,
        wallMaterial
    );

    // Right side of entrance

    createBox(
        frontWallWidth, H, T,
        entranceWidth / 2 + frontWallWidth / 2,
        H / 2,
        D / 2,
        wallMaterial
    );

    // Upper part of entrance

    createBox(
        entranceWidth, 3, T,
        0, 8.5, D / 2,
        wallMaterial
    );


    /* ========================================
       6. ART GALLERY PARTITION WALL
    ======================================== */

    const galleryZ = -D / 2 + DIMENSIONS.galleryDepth;

    const galleryEntrance =
        DIMENSIONS.galleryEntranceWidth;

    const galleryWallWidth =
        (W - galleryEntrance) / 2;

    // Left partition wall

    createBox(
        galleryWallWidth, H, T,
        -(galleryEntrance / 2 + galleryWallWidth / 2),
        H / 2,
        galleryZ,
        galleryMaterial
    );

    // Right partition wall

    createBox(
        galleryWallWidth, H, T,
        galleryEntrance / 2 + galleryWallWidth / 2,
        H / 2,
        galleryZ,
        galleryMaterial
    );

    // Upper part of gallery entrance

    createBox(
        galleryEntrance, 3, T,
        0, 8.5, galleryZ,
        galleryMaterial
    );


    /* ========================================
       7. COLUMNS
    ======================================== */

    function createColumn(x, z) {

        // Column base

        createBox(
            1.8, 0.4, 1.8,
            x, 0.2, z,
            columnMaterial
        );

        // Main cylindrical column

        const geometry = new THREE.CylinderGeometry(
            0.5,
            0.6,
            8.7,
            32
        );

        const column = new THREE.Mesh(
            geometry,
            columnMaterial
        );

        column.position.set(x, 4.75, z);

        column.castShadow = true;
        column.receiveShadow = true;

        museum.add(column);

        // Column capital

        createBox(
            1.6, 0.4, 1.6,
            x, 9.3, z,
            columnMaterial
        );

        // Gold decoration

        createBox(
            1.65, 0.12, 1.65,
            x, 9.05, z,
            goldMaterial
        );

        createBox(
            1.85, 0.1, 1.85,
            x, 0.4, z,
            goldMaterial
        );
    }

    // Symmetrical columns

    const columnPositions = [-10, 4, 18, 27];

    columnPositions.forEach(z => {

        createColumn(-4.5, z);
        createColumn(4.5, z);

    });


    /* ========================================
       8. CARPET PATHWAYS
    ======================================== */

    // Main burgundy carpet

    createBox(
        4, 0.025, 60,
        0, 0.013, 0,
        carpetMaterial
    );

    // Cross pathway separating the sections

    createBox(
        36, 0.025, 3,
        0, 0.014, 7,
        carpetMaterial
    );

    // Gold borders of main carpet

    createBox(
        0.08, 0.03, 60,
        -1.85, 0.016, 0,
        goldMaterial
    );

    createBox(
        0.08, 0.03, 60,
        1.85, 0.016, 0,
        goldMaterial
    );

    // Gold borders of cross pathway

    createBox(
        36, 0.03, 0.08,
        0, 0.017, 5.65,
        goldMaterial
    );

    createBox(
        36, 0.03, 0.08,
        0, 0.017, 8.35,
        goldMaterial
    );


    /* ========================================
       9. ENTRANCE DECORATIONS
    ======================================== */

    function decorateEntrance(width, z) {

        // Left decorative pillar

        createBox(
            0.5, 7, 0.8,
            -width / 2 - 0.25, 3.5, z,
            columnMaterial
        );

        // Right decorative pillar

        createBox(
            0.5, 7, 0.8,
            width / 2 + 0.25, 3.5, z,
            columnMaterial
        );

        // Golden horizontal decoration

        createBox(
            width + 1, 0.2, 0.8,
            0, 7.1, z,
            goldMaterial
        );
    }

    decorateEntrance(entranceWidth, D / 2);

    decorateEntrance(galleryEntrance, galleryZ);


    /* ========================================
       10. WALL DECORATIONS
    ======================================== */

    // Left wall gold strip

    createBox(
        0.08, 0.12, D,
        -W / 2 + T / 2 + 0.04,
        8.5, 0,
        goldMaterial
    );

    // Right wall gold strip

    createBox(
        0.08, 0.12, D,
        W / 2 - T / 2 - 0.04,
        8.5, 0,
        goldMaterial
    );

    // Back wall gold strip

    createBox(
        W, 0.12, 0.08,
        0, 8.5, -D / 2 + T / 2 + 0.04,
        goldMaterial
    );


    /* ========================================
       11. CEILING
    ======================================== */

    const ceiling = createBox(
        W, 0.3, D,
        0, H + 0.15, 0,
        ceilingMaterial
    );

    ceiling.name = "Ceiling";

    // Disable ceiling shadows during initial testing

    ceiling.castShadow = false;


    /* ========================================
       12. CEILING DECORATIONS
    ======================================== */

    for (let z = -26; z <= 26; z += 8) {

        createBox(
            W - 0.5, 0.3, 0.5,
            0, H - 0.15, z,
            columnMaterial
        );
    }


    /* ========================================
       13. RETURN MUSEUM
    ======================================== */

    return museum;
}
