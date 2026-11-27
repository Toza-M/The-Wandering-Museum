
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

    const galleryZ = -D / 2 + DIMENSIONS.galleryDepth;

    const hallDepth = D - DIMENSIONS.galleryDepth;

    const hallCenterZ = (galleryZ + D / 2) / 2;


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
        color: COLORS.galleryWall,
        roughness: 0.8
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
        DIMENSIONS.entranceWidth + 6,
        0.3,
        10,

        0, -0.15, D / 2 + 5,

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

    const entranceWidth =
        DIMENSIONS.entranceWidth;

    const entranceHeight =
        DIMENSIONS.entranceHeight;

    const frontWallWidth =
        (W - entranceWidth) / 2;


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

    const entranceUpperHeight =
        H - entranceHeight;

    createBox(
        entranceWidth,
        entranceUpperHeight,
        T,

        0,
        entranceHeight + entranceUpperHeight / 2,
        D / 2,

        wallMaterial
    );


    /* ========================================
       6. ART GALLERY PARTITION WALL
    ======================================== */

    const galleryEntrance =
        DIMENSIONS.galleryEntranceWidth;

    const galleryEntranceHeight =
        DIMENSIONS.galleryEntranceHeight;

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

    const galleryUpperHeight =
        H - galleryEntranceHeight;

    createBox(
        galleryEntrance,
        galleryUpperHeight,
        T,

        0,
        galleryEntranceHeight + galleryUpperHeight / 2,
        galleryZ,

        galleryMaterial
    );


    /* ========================================
       7. COLUMNS
    ======================================== */

    function createColumn(x, z) {

        const radius = DIMENSIONS.columnRadius;

        const columnHeight = H;

        const baseHeight = 0.8;

        const capitalHeight = 0.8;

        const shaftHeight =
            columnHeight - baseHeight - capitalHeight;


        // Column base

        createBox(
            radius * 3,
            baseHeight,
            radius * 3,

            x,
            baseHeight / 2,
            z,

            columnMaterial
        );


        // Main cylindrical column

        const geometry = new THREE.CylinderGeometry(
            radius * 0.85,
            radius,
            shaftHeight,
            48
        );

        const column = new THREE.Mesh(
            geometry,
            columnMaterial
        );

        column.position.set(
            x,
            baseHeight + shaftHeight / 2,
            z
        );

        column.castShadow = true;
        column.receiveShadow = true;

        museum.add(column);


        // Column capital

        createBox(
            radius * 2.8,
            capitalHeight,
            radius * 2.8,

            x,
            columnHeight - capitalHeight / 2,
            z,

            columnMaterial
        );


        // Upper gold decoration

        createBox(
            radius * 2.85,
            0.2,
            radius * 2.85,

            x,
            columnHeight - capitalHeight,
            z,

            goldMaterial
        );


        // Lower gold decoration

        createBox(
            radius * 3.05,
            0.15,
            radius * 3.05,

            x,
            baseHeight,
            z,

            goldMaterial
        );
    }


    // Symmetrical column positions

    const columnPositions = [];

    const numberOfRows = 5;

    const columnSpacing =
        hallDepth / numberOfRows;


    for (let i = 0; i < numberOfRows; i++) {

        columnPositions.push(
            galleryZ + columnSpacing * (i + 0.5)
        );
    }


    // Distance from central pathway

    const columnX = DIMENSIONS.carpetWidth / 2 + 3;


    columnPositions.forEach(z => {

        createColumn(-columnX, z);

        createColumn(columnX, z);

    });


    /* ========================================
       8. CARPET PATHWAYS
    ======================================== */

    const carpetWidth =
        DIMENSIONS.carpetWidth;

    const sideCarpetWidth =
        DIMENSIONS.sideCarpetWidth;

    const crossCarpetLength =
        W - 8;

    const crossCarpetZ =
        hallCenterZ;


    // Main burgundy carpet

    createBox(
        carpetWidth,
        0.025,
        D - T,

        0, 0.013, 0,

        carpetMaterial
    );


    // Cross pathway

    createBox(
        crossCarpetLength,
        0.025,
        sideCarpetWidth,

        0, 0.014, crossCarpetZ,

        carpetMaterial
    );


    // Gold borders of main carpet

    const carpetBorderX =
        carpetWidth / 2 - 0.15;


    createBox(
        0.12, 0.03, D - T,

        -carpetBorderX,
        0.016,
        0,

        goldMaterial
    );


    createBox(
        0.12, 0.03, D - T,

        carpetBorderX,
        0.016,
        0,

        goldMaterial
    );


    // Gold borders of cross pathway

    const sideBorder =
        sideCarpetWidth / 2 - 0.15;


    createBox(
        crossCarpetLength, 0.03, 0.12,

        0,
        0.017,
        crossCarpetZ - sideBorder,

        goldMaterial
    );


    createBox(
        crossCarpetLength, 0.03, 0.12,

        0,
        0.017,
        crossCarpetZ + sideBorder,

        goldMaterial
    );


    /* ========================================
       9. ENTRANCE DECORATIONS
    ======================================== */

    function decorateEntrance(width, height, z) {

        const pillarWidth = 1.2;


        // Left decorative pillar

        createBox(
            pillarWidth,
            height,
            1.5,

            -width / 2 - pillarWidth / 2,
            height / 2,
            z,

            columnMaterial
        );


        // Right decorative pillar

        createBox(
            pillarWidth,
            height,
            1.5,

            width / 2 + pillarWidth / 2,
            height / 2,
            z,

            columnMaterial
        );


        // Golden horizontal decoration

        createBox(
            width + pillarWidth * 2,
            0.35,
            1.6,

            0,
            height + 0.175,
            z,

            goldMaterial
        );


        // Decorative upper stone frame

        createBox(
            width + pillarWidth * 2 + 0.5,
            0.6,
            1.8,

            0,
            height + 0.65,
            z,

            columnMaterial
        );
    }


    decorateEntrance(
        entranceWidth,
        entranceHeight,
        D / 2
    );


    decorateEntrance(
        galleryEntrance,
        galleryEntranceHeight,
        galleryZ
    );


    /* ========================================
       10. WALL DECORATIONS
    ======================================== */

    // Horizontal decorative wall strips

    const stripHeights = [
        1.2,
        H * 0.45,
        H - 2
    ];


    stripHeights.forEach(y => {

        // Left wall

        createBox(
            0.12, 0.2, D,

            -W / 2 + T / 2 + 0.06,
            y,
            0,

            goldMaterial
        );


        // Right wall

        createBox(
            0.12, 0.2, D,

            W / 2 - T / 2 - 0.06,
            y,
            0,

            goldMaterial
        );


        // Back wall

        createBox(
            W, 0.2, 0.12,

            0,
            y,
            -D / 2 + T / 2 + 0.06,

            goldMaterial
        );
    });


    /* ========================================
       11. CEILING
    ======================================== */

    const ceiling = createBox(
        W, 0.3, D,

        0, H + 0.15, 0,

        ceilingMaterial
    );

    ceiling.name = "Ceiling";

    ceiling.castShadow = false;


    /* ========================================
       12. CEILING DECORATIONS
    ======================================== */

    // Horizontal ceiling beams

    for (let z = -D / 2 + 5;
         z < D / 2;
         z += 10) {

        createBox(
            W - T,
            0.6,
            0.8,

            0,
            H - 0.3,
            z,

            columnMaterial
        );
    }


    // Longitudinal ceiling beams

    for (let x = -W / 2 + 10;
         x < W / 2;
         x += 10) {

        createBox(
            0.8,
            0.6,
            D - T,

            x,
            H - 0.3,
            0,

            columnMaterial
        );
    }


    /* ========================================
       13. RETURN MUSEUM
    ======================================== */

    return museum;
}
