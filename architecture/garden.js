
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


    // Museum boundaries

    const museumFront = DIMENSIONS.depth / 2;

    const museumBack = -DIMENSIONS.depth / 2;


    // Garden boundaries

    const gardenLeft = -GARDEN.width / 2;

    const gardenRight = GARDEN.width / 2;

    const gardenFront =
        GARDEN.centerZ + GARDEN.depth / 2;

    const gardenBack =
        GARDEN.centerZ - GARDEN.depth / 2;


    /* ========================================
       1. GARDEN MATERIALS
    ======================================== */

    const grassMaterial = new THREE.MeshStandardMaterial({
        color: GARDEN_COLORS.grass,
        roughness: 1
    });

    const pathMaterial = new THREE.MeshStandardMaterial({
        color: GARDEN_COLORS.pathway,
        roughness: 0.9
    });

    const trunkMaterial = new THREE.MeshStandardMaterial({
        color: GARDEN_COLORS.treeTrunk
    });

    const leafMaterial = new THREE.MeshStandardMaterial({
        color: GARDEN_COLORS.treeLeaves,
        roughness: 0.9
    });

    const hedgeMaterial = new THREE.MeshStandardMaterial({
        color: GARDEN_COLORS.hedge,
        roughness: 1
    });

    const stoneMaterial = new THREE.MeshStandardMaterial({
        color: GARDEN_COLORS.fountain,
        roughness: 0.5
    });

    const waterMaterial = new THREE.MeshPhongMaterial({
        color: GARDEN_COLORS.water,
        transparent: true,
        opacity: 0.8,
        shininess: 100
    });

    const woodMaterial = new THREE.MeshStandardMaterial({
        color: GARDEN_COLORS.benchWood
    });

    const metalMaterial = new THREE.MeshStandardMaterial({
        color: GARDEN_COLORS.metal,
        metalness: 0.5,
        roughness: 0.4
    });

    const lampMaterial = new THREE.MeshBasicMaterial({
        color: GARDEN_COLORS.lamp
    });

    const flowerMaterials = [

        new THREE.MeshLambertMaterial({
            color: GARDEN_COLORS.flowerPink
        }),

        new THREE.MeshLambertMaterial({
            color: GARDEN_COLORS.flowerWhite
        }),

        new THREE.MeshLambertMaterial({
            color: GARDEN_COLORS.flowerPurple
        })
    ];


    /* ========================================
       2. HELPER FUNCTIONS
    ======================================== */

    function createMesh(geometry, material, x, y, z) {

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


    function createBox(w, h, d, x, y, z, material) {

        return createMesh(
            new THREE.BoxGeometry(w, h, d),
            material,
            x, y, z
        );
    }


    function createCylinder(
        top, bottom, height,
        x, y, z, material
    ) {

        return createMesh(

            new THREE.CylinderGeometry(
                top,
                bottom,
                height,
                32
            ),

            material,

            x, y, z
        );
    }


    /* ========================================
       3. GRASS AND GROUND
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

    ground.castShadow = false;


    /* ========================================
       4. STONE PATHWAYS
    ======================================== */

    // Main pathway from garden to museum

    const pathStart = museumFront + 10;

    const pathLength = gardenFront - pathStart;

    createBox(

        GARDEN.pathwayWidth,
        0.2,
        pathLength,

        0,
        -0.1,
        pathStart + pathLength / 2,

        pathMaterial
    );


    // Horizontal pathway

    createBox(

        GARDEN.width - 24,
        0.2,
        6,

        0,
        -0.09,
        GARDEN.fountainZ,

        pathMaterial
    );


    // Circular pathway around fountain

    createCylinder(

        GARDEN.fountainRadius + 5,
        GARDEN.fountainRadius + 5,
        0.22,

        0,
        -0.09,
        GARDEN.fountainZ,

        pathMaterial
    );


    // Side pathway dimensions

    const sidePathX =
        DIMENSIONS.width / 2 + 10;

    const sidePathLength =
        DIMENSIONS.depth + 20;


    // Left pathway beside museum

    createBox(

        6,
        0.2,
        sidePathLength,

        -sidePathX,
        -0.1,
        0,

        pathMaterial
    );


    // Right pathway beside museum

    createBox(

        6,
        0.2,
        sidePathLength,

        sidePathX,
        -0.1,
        0,

        pathMaterial
    );


    // Connect side pathways to entrance

    createBox(

        sidePathX * 2 + 6,
        0.2,
        6,

        0,
        -0.09,
        museumFront + 10,

        pathMaterial
    );


    /* ========================================
       5. TREES
    ======================================== */

    function createTree(x, z) {

        const treeScale = GARDEN.treeHeight / 7.2;


        // Tree trunk

        createCylinder(

            0.25 * treeScale,
            0.4 * treeScale,
            3 * treeScale,

            x,
            1.5 * treeScale - 0.2,
            z,

            trunkMaterial
        );


        // Main leaves

        const leaves = createMesh(

            new THREE.SphereGeometry(
                1.8 * treeScale,
                16,
                12
            ),

            leafMaterial,

            x,
            4.5 * treeScale - 0.2,
            z
        );

        leaves.scale.set(1, 1.4, 1);


        // Upper leaves

        createMesh(

            new THREE.SphereGeometry(
                1.2 * treeScale,
                16,
                12
            ),

            leafMaterial,

            x,
            6 * treeScale - 0.2,
            z
        );
    }


    // Trees along property boundaries

    for (
        let z = gardenBack + 10;
        z <= gardenFront - 10;
        z += 12
    ) {

        createTree(gardenLeft + 8, z);

        createTree(gardenRight - 8, z);
    }


    // Trees behind the museum

    for (
        let x = gardenLeft + 15;
        x <= gardenRight - 15;
        x += 12
    ) {

        createTree(x, museumBack - 10);
    }


    // Trees near garden entrance

    createTree(-16, gardenFront - 10);

    createTree(16, gardenFront - 10);


    /* ========================================
       6. HEDGES
    ======================================== */

    function createHedge(
        w, d, x, z,
        height = GARDEN.hedgeHeight
    ) {

        createBox(

            w,
            height,
            d,

            x,
            height / 2 - 0.2,
            z,

            hedgeMaterial
        );
    }


    // Left boundary hedge

    createHedge(

        2,
        GARDEN.depth - 4,

        gardenLeft + 2,
        GARDEN.centerZ
    );


    // Right boundary hedge

    createHedge(

        2,
        GARDEN.depth - 4,

        gardenRight - 2,
        GARDEN.centerZ
    );


    // Back boundary hedge

    createHedge(

        GARDEN.width - 4,
        2,

        0,
        gardenBack + 2
    );


    // Front boundary with open entrance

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
       7. FLOWER BEDS
    ======================================== */

    // Reusable flower geometries

    const stemGeometry = new THREE.CylinderGeometry(
        0.025,
        0.025,
        0.4,
        6
    );

    const flowerGeometry = new THREE.SphereGeometry(
        0.14,
        8,
        6
    );


    function createFlower(x, z, material) {

        // Flower stem

        createMesh(

            stemGeometry,

            hedgeMaterial,

            x,
            0.15,
            z
        );


        // Flower head

        createMesh(

            flowerGeometry,

            material,

            x,
            0.42,
            z
        );
    }


    function createFlowerBed(x, z) {

        // Short hedges surrounding flowers

        createHedge(14, 0.8, x, z - 4, 0.8);

        createHedge(14, 0.8, x, z + 4, 0.8);

        createHedge(0.8, 8, x - 7, z, 0.8);

        createHedge(0.8, 8, x + 7, z, 0.8);


        // Rows of flowers

        for (let i = -5; i <= 5; i += 1.5) {

            for (let j = -2; j <= 2; j += 1.3) {

                const index = Math.floor(

                    Math.random() *
                    flowerMaterials.length
                );

                createFlower(

                    x + i,
                    z + j,

                    flowerMaterials[index]
                );
            }
        }
    }


    // Four symmetrical flower beds

    createFlowerBed(
        -28,
        GARDEN.fountainZ - 13
    );

    createFlowerBed(
        28,
        GARDEN.fountainZ - 13
    );

    createFlowerBed(
        -28,
        GARDEN.fountainZ + 13
    );

    createFlowerBed(
        28,
        GARDEN.fountainZ + 13
    );


    /* ========================================
       8. CENTRAL FOUNTAIN
    ======================================== */

    const fountainZ = GARDEN.fountainZ;

    const fountainRadius = GARDEN.fountainRadius;


    // Fountain base

    createCylinder(

        fountainRadius,
        fountainRadius + 0.3,
        0.4,

        0,
        0.2,
        fountainZ,

        stoneMaterial
    );


    // Circular fountain border

    const fountainBorder = createMesh(

        new THREE.TorusGeometry(

            fountainRadius - 0.3,
            0.35,
            12,
            64
        ),

        stoneMaterial,

        0,
        0.65,
        fountainZ
    );

    fountainBorder.rotation.x = Math.PI / 2;


    // Water surface

    const water = createCylinder(

        fountainRadius - 0.65,
        fountainRadius - 0.65,
        0.15,

        0,
        0.5,
        fountainZ,

        waterMaterial
    );

    water.castShadow = false;


    // Central fountain pedestal

    createCylinder(

        0.65,
        1.2,
        2.5,

        0,
        1.65,
        fountainZ,

        stoneMaterial
    );


    // Upper fountain bowl

    createCylinder(

        1.5,
        0.65,
        0.5,

        0,
        3.1,
        fountainZ,

        stoneMaterial
    );


    // Fountain top

    createMesh(

        new THREE.SphereGeometry(
            0.35,
            16,
            12
        ),

        stoneMaterial,

        0,
        3.6,
        fountainZ
    );


    /* ========================================
       9. FOUNTAIN WATER PARTICLES
    ======================================== */

    const particleCount = 300;

    const positions = new Float32Array(
        particleCount * 3
    );

    const particleGeometry =
        new THREE.BufferGeometry();

    particleGeometry.setAttribute(

        "position",

        new THREE.BufferAttribute(
            positions,
            3
        )
    );


    const particleMaterial = new THREE.PointsMaterial({

        color: 0xBCEAFF,

        size: 0.12,

        transparent: true,

        opacity: 0.85
    });


    const waterParticles = new THREE.Points(

        particleGeometry,

        particleMaterial
    );

    waterParticles.frustumCulled = false;

    garden.add(waterParticles);


    /* ========================================
       10. GARDEN BENCHES
    ======================================== */

    function createBench(x, z, rotation) {

        const bench = new THREE.Group();


        function benchPart(
            w, h, d,
            px, py, pz,
            material
        ) {

            const mesh = new THREE.Mesh(

                new THREE.BoxGeometry(w, h, d),

                material
            );

            mesh.position.set(px, py, pz);

            mesh.castShadow = true;

            mesh.receiveShadow = true;

            bench.add(mesh);
        }


        // Wooden seat

        benchPart(

            3, 0.15, 0.9,

            0, 0.8, 0,

            woodMaterial
        );


        // Wooden backrest

        benchPart(

            3, 0.65, 0.15,

            0, 1.3, -0.4,

            woodMaterial
        );


        // Four metal legs

        for (const px of [-1.2, 1.2]) {

            for (const pz of [-0.3, 0.3]) {

                benchPart(

                    0.15, 0.8, 0.15,

                    px, 0.4, pz,

                    metalMaterial
                );
            }
        }


        // Backrest supports

        for (const px of [-1.2, 1.2]) {

            benchPart(

                0.12, 0.7, 0.12,

                px, 1.1, -0.4,

                metalMaterial
            );
        }


        bench.position.set(x, 0, z);

        bench.rotation.y = rotation;

        garden.add(bench);
    }


    // Benches facing the fountain

    const benchX =
        GARDEN.fountainRadius + 7;


    createBench(

        -benchX,

        fountainZ - 6,

        Math.PI / 2
    );


    createBench(

        benchX,

        fountainZ - 6,

        -Math.PI / 2
    );


    createBench(

        -benchX,

        fountainZ + 6,

        Math.PI / 2
    );


    createBench(

        benchX,

        fountainZ + 6,

        -Math.PI / 2
    );


    /* ========================================
       11. GARDEN LAMPS
    ======================================== */

    function createLamp(x, z) {

        // Lamp base

        createCylinder(

            0.3, 0.45, 0.3,

            x, 0.15, z,

            metalMaterial
        );


        // Lamp pole

        createCylinder(

            0.08, 0.12, 3.5,

            x, 1.9, z,

            metalMaterial
        );


        // Lamp housing

        createBox(

            0.6, 0.7, 0.6,

            x, 3.9, z,

            lampMaterial
        );


        // Lamp roof

        createMesh(

            new THREE.ConeGeometry(
                0.5,
                0.4,
                4
            ),

            metalMaterial,

            x, 4.45, z
        );


        // Decorative top

        createMesh(

            new THREE.SphereGeometry(
                0.1,
                8,
                8
            ),

            metalMaterial,

            x, 4.7, z
        );
    }


    // Lamps along main pathway

    const lampX =
        GARDEN.pathwayWidth / 2 + 2;


    for (const z of [

        museumFront + 12,

        museumFront + 18,

        fountainZ + 18,

        gardenFront - 8

    ]) {

        createLamp(-lampX, z);

        createLamp(lampX, z);
    }


    /* ========================================
       12. FOUNTAIN ANIMATION
    ======================================== */

    function updateGarden(time) {

        for (let i = 0; i < particleCount; i++) {

            const angle =

                (i / particleCount) *
                Math.PI * 2;


            const progress =

                (time * 0.65 +
                i / particleCount) % 1;


            const radius =

                progress *
                (fountainRadius - 1.2);


            // Horizontal water movement

            positions[i * 3] =

                Math.cos(angle) * radius;


            positions[i * 3 + 2] =

                fountainZ +
                Math.sin(angle) * radius;


            // Curved water trajectory

            positions[i * 3 + 1] =

                3.8 * (1 - progress) +

                0.6 * progress +

                8 * progress * (1 - progress);
        }


        particleGeometry.attributes.position.needsUpdate =
            true;
    }


    // Set initial particle positions

    updateGarden(0);


    /* ========================================
       13. RETURN GARDEN
    ======================================== */

    return {

        garden,

        updateGarden
    };
}
