import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import {
    DIMENSIONS,
    GARDEN,
    GARDEN_COLORS
} from "./config.js";


export function buildGarden(scene) {

    const garden = new THREE.Group();

    garden.name = "Garden";

    scene.add(garden);


    const museumFront = DIMENSIONS.depth / 2;
    const museumBack = -DIMENSIONS.depth / 2;

    const gardenLeft = -GARDEN.width / 2;
    const gardenRight = GARDEN.width / 2;

    const gardenFront =
        GARDEN.centerZ + GARDEN.depth / 2;

    const gardenBack =
        GARDEN.centerZ - GARDEN.depth / 2;


    /* ========================================
       1. MATERIALS AND TEXTURES
    ======================================== */

    const textureLoader = new THREE.TextureLoader();


    // A. Texture loading helper

    function loadTexture(
        filename,
        repeatX,
        repeatY,
        isColor = true
    ) {

        const texture = textureLoader.load(
            "./textures/" + filename
        );

        if (isColor) {
            texture.encoding = THREE.sRGBEncoding;
        }

        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;

        texture.repeat.set(repeatX, repeatY);

        texture.anisotropy = 8;

        return texture;
    }


    // B. Grass material
    // Used for the ground, trees and hedges

    function createGrassMaterial(repeatX, repeatY) {

        return new THREE.MeshStandardMaterial({

            color: 0xFFFFFF,

            map: loadTexture(
                "grassC.jpg",
                repeatX,
                repeatY
            ),

            normalMap: loadTexture(
                "grassN.jpg",
                repeatX,
                repeatY,
                false
            ),

            roughnessMap: loadTexture(
                "grassR.jpg",
                repeatX,
                repeatY,
                false
            ),

            normalScale: new THREE.Vector2(1, 1),

            roughness: 1,

            metalness: 0
        });
    }


    // C. Grass ground material

    const grassTileSize = 4;

    const grassMaterial = createGrassMaterial(

        GARDEN.width / grassTileSize,

        GARDEN.depth / grassTileSize
    );


    // D. Tree foliage material
    // Same grass texture with smaller repetition

    const leafMaterial = createGrassMaterial(
        4,
        3
    );


    // E. Hedge material

    function createHedgeMaterial(width, height, depth) {

        const hedgeTileSize = 2;

        const frontMaterial = createGrassMaterial(
            width / hedgeTileSize,
            height / hedgeTileSize
        );

        const sideMaterial = createGrassMaterial(
            depth / hedgeTileSize,
            height / hedgeTileSize
        );

        const topMaterial = createGrassMaterial(
            width / hedgeTileSize,
            depth / hedgeTileSize
        );

        return [
            sideMaterial,
            sideMaterial,
            topMaterial,
            topMaterial,
            frontMaterial,
            frontMaterial
        ];
    }


    // F. Stone pathway material

    const stoneTileSize = 2;


    function createPathMaterial(width, depth) {

        const repeatX = width / stoneTileSize;

        const repeatY = depth / stoneTileSize;


        return new THREE.MeshStandardMaterial({

            color: 0xFFFFFF,

            map: loadTexture(
                "stone-path.jpg",
                repeatX,
                repeatY
            ),

            normalMap: loadTexture(
                "stone-path-normal.jpg",
                repeatX,
                repeatY,
                false
            ),

            roughnessMap: loadTexture(
                "stone-path-roughness.jpg",
                repeatX,
                repeatY,
                false
            ),

            normalScale: new THREE.Vector2(1, 1),

            roughness: 1,

            metalness: 0
        });
    }


    // G. Tree trunk material

    const trunkMaterial = new THREE.MeshStandardMaterial({

        color: GARDEN_COLORS.treeTrunk,

        roughness: 0.9,

        metalness: 0
    });


    /* ========================================
       2. HELPER FUNCTIONS
    ======================================== */

    function createMesh(
        geometry,
        material,
        x, y, z
    ) {

        const mesh = new THREE.Mesh(
            geometry,
            material
        );

        mesh.position.set(x, y, z);

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        garden.add(mesh);

        return mesh;
    }


    // Create a box

    function createBox(
        width,
        height,
        depth,
        x, y, z,
        material
    ) {

        const geometry = new THREE.BoxGeometry(
            width,
            height,
            depth
        );

        return createMesh(
            geometry,
            material,
            x, y, z
        );
    }


    // Create a cylinder

    function createCylinder(
        topRadius,
        bottomRadius,
        height,
        x, y, z,
        material
    ) {

        const geometry = new THREE.CylinderGeometry(
            topRadius,
            bottomRadius,
            height,
            32
        );

        return createMesh(
            geometry,
            material,
            x, y, z
        );
    }


    /* ========================================
       3. TEXTURED GRASS GROUND
    ======================================== */

    const ground = createBox(

        GARDEN.width,

        0.3,

        GARDEN.depth,

        0,

        -0.35,

        GARDEN.centerZ,

        grassMaterial
    );


    ground.name = "Grass Ground";

    ground.castShadow = false;

    ground.receiveShadow = true;


    /* ========================================
       4. STONE PATHWAYS
    ======================================== */

    // A. Main entrance pathway

    const pathStart = museumFront + 10;

    const pathLength = gardenFront - pathStart;


    createBox(

        GARDEN.pathwayWidth,

        0.2,

        pathLength,

        0,

        -0.1,

        pathStart + pathLength / 2,

        createPathMaterial(
            GARDEN.pathwayWidth,
            pathLength
        )
    );


    // B. Horizontal garden pathway

    createBox(

        GARDEN.width - 24,

        0.2,

        6,

        0,

        -0.09,

        GARDEN.fountainZ,

        createPathMaterial(
            GARDEN.width - 24,
            6
        )
    );


    // C. Side pathways

    const sidePathX =
        DIMENSIONS.width / 2 + 10;

    const sidePathLength =
        DIMENSIONS.depth + 20;


    const sidePathMaterial =
        createPathMaterial(
            6,
            sidePathLength
        );


    // Left pathway

    createBox(

        6,

        0.2,

        sidePathLength,

        -sidePathX,

        -0.1,

        0,

        sidePathMaterial
    );


    // Right pathway

    createBox(

        6,

        0.2,

        sidePathLength,

        sidePathX,

        -0.1,

        0,

        sidePathMaterial
    );


    // D. Connecting pathway in front of the museum

    createBox(

        sidePathX * 2 + 6,

        0.2,

        6,

        0,

        -0.09,

        museumFront + 10,

        createPathMaterial(
            sidePathX * 2 + 6,
            6
        )
    );


    /* ========================================
       5. TEXTURED TREES
    ======================================== */

    function createTree(x, z) {

        const treeScale =
            GARDEN.treeHeight / 7.2;


        // A. Wooden tree trunk

        createCylinder(

            0.25 * treeScale,

            0.4 * treeScale,

            3 * treeScale,

            x,

            1.5 * treeScale - 0.2,

            z,

            trunkMaterial
        );


        // B. Main tree foliage

        const leaves = createMesh(

            new THREE.SphereGeometry(
                1.8 * treeScale,
                32,
                24
            ),

            leafMaterial,

            x,

            4.5 * treeScale - 0.2,

            z
        );


        leaves.scale.set(1, 1.4, 1);


        // C. Upper tree foliage

        createMesh(

            new THREE.SphereGeometry(
                1.2 * treeScale,
                32,
                24
            ),

            leafMaterial,

            x,

            6 * treeScale - 0.2,

            z
        );
    }


    // Trees along the left and right garden sides

    for (
        let z = gardenBack + 10;
        z <= gardenFront - 10;
        z += 12
    ) {

        createTree(
            gardenLeft + 8,
            z
        );

        createTree(
            gardenRight - 8,
            z
        );
    }


    // Trees behind the museum

    for (
        let x = gardenLeft + 15;
        x <= gardenRight - 15;
        x += 12
    ) {

        createTree(
            x,
            museumBack - 10
        );
    }


    // Trees beside the garden entrance

    createTree(
        -16,
        gardenFront - 10
    );

    createTree(
        16,
        gardenFront - 10
    );


    /* ========================================
       6. TEXTURED GARDEN HEDGES
    ======================================== */

    function createHedge(
        width,
        depth,
        x,
        z,
        height = GARDEN.hedgeHeight
    ) {

        const hedgeMaterial = createHedgeMaterial(
            width,
            height,
            depth
        );


        createBox(

            width,

            height,

            depth,

            x,

            height / 2 - 0.2,

            z,

            hedgeMaterial
        );
    }


    // A. Left hedge

    createHedge(

        2,

        GARDEN.depth - 4,

        gardenLeft + 2,

        GARDEN.centerZ
    );


    // B. Right hedge

    createHedge(

        2,

        GARDEN.depth - 4,

        gardenRight - 2,

        GARDEN.centerZ
    );


    // C. Back hedge

    createHedge(

        GARDEN.width - 4,

        2,

        0,

        gardenBack + 2
    );


    // D. Front hedge with an entrance opening

    const openingWidth =
        GARDEN.pathwayWidth + 4;


    const hedgeWidth =
        (GARDEN.width - 4 - openingWidth) / 2;


    const hedgeX =
        openingWidth / 2 + hedgeWidth / 2;


    // Front left hedge

    createHedge(

        hedgeWidth,

        2,

        -hedgeX,

        gardenFront - 2
    );


    // Front right hedge

    createHedge(

        hedgeWidth,

        2,

        hedgeX,

        gardenFront - 2
    );


    /* ========================================
       7. RETURN GARDEN
    ======================================== */

    return { garden };
}