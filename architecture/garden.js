import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { DIMENSIONS, GARDEN } from "./config.js";


export function buildGarden(scene) {

    const garden = new THREE.Group();

    garden.name = "Garden";

    scene.add(garden);


    const museumFront = DIMENSIONS.depth / 2;

    const gardenCenterZ =
        museumFront + GARDEN.depth / 2;

    const gardenFront =
        museumFront + GARDEN.depth;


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

    const grassTileSize = 4;

    const grassRepeatX =
        GARDEN.width / grassTileSize;

    const grassRepeatY =
        GARDEN.depth / grassTileSize;


    const grassMaterial = new THREE.MeshStandardMaterial({

        color: 0xFFFFFF,

        map: loadTexture(
            "grassC.jpg",
            grassRepeatX,
            grassRepeatY
        ),

        normalMap: loadTexture(
            "grassN.jpg",
            grassRepeatX,
            grassRepeatY,
            false
        ),

        roughnessMap: loadTexture(
            "grassR.jpg",
            grassRepeatX,
            grassRepeatY,
            false
        ),

        normalScale: new THREE.Vector2(0.5, 0.5),

        roughness: 1,

        metalness: 0
    });


    // C. Stone pathway material

    function createPathMaterial(width, depth) {

        const stoneTileSize = 2;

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


    /* ========================================
       2. HELPER FUNCTION
    ======================================== */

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

        const mesh = new THREE.Mesh(
            geometry,
            material
        );

        mesh.position.set(x, y, z);

        mesh.castShadow = false;

        mesh.receiveShadow = true;

        garden.add(mesh);

        return mesh;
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

        gardenCenterZ,

        grassMaterial
    );

    ground.name = "Grass Ground";


    /* ========================================
       4. MAIN STONE PATHWAY
    ======================================== */

    const pathStart = museumFront + 10;

    const pathLength = gardenFront - pathStart;


    const pathway = createBox(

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

    pathway.name = "Main Pathway";

    /* ========================================
     5. GARDEN HEDGES
    ======================================== */

    const hedgeHeight = 5;
    const hedgeThickness = 2;

    function createHedge(width, depth, x, z) {

    const hedge = createBox(
        width,
        hedgeHeight,
        depth,
        x,
        hedgeHeight / 2 - 0.2,
        z,
        grassMaterial
    );

    hedge.name = "Garden Hedge";

    hedge.castShadow = true;

    return hedge;
    }


    // A. Left hedge

    createHedge(
    hedgeThickness,
    GARDEN.depth,
    -GARDEN.width / 2 + hedgeThickness / 2,
    gardenCenterZ
    );


    // B. Right hedge

    createHedge(
    hedgeThickness,
    GARDEN.depth,
    GARDEN.width / 2 - hedgeThickness / 2,
    gardenCenterZ
    );


    // C. Front hedges with an entrance opening

    const openingWidth = GARDEN.pathwayWidth;

    const hedgeWidth =
    (GARDEN.width - openingWidth) / 2;

    const hedgeX =
    openingWidth / 2 + hedgeWidth / 2;


    // Front left hedge

    createHedge(
    hedgeWidth,
    hedgeThickness,
    -hedgeX,
    gardenFront - hedgeThickness / 2
    );


    // Front right hedge

    createHedge(
    hedgeWidth,
    hedgeThickness,
    hedgeX,
    gardenFront - hedgeThickness / 2
    );
    /* ========================================
       6. RETURN GARDEN
    ======================================== */

    return { garden };
}