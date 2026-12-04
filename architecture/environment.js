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
       1. CURVED ROOF DIMENSIONS
    ======================================== */
    const roofRise = 12;
    const halfWidth = W / 2;
    const roofRadius =
        (halfWidth * halfWidth + roofRise * roofRise)
        / (2 * roofRise);
    const roofHalfAngle =
        Math.asin(halfWidth / roofRadius);
    const roofStartAngle = -roofHalfAngle;
    const roofTotalAngle = roofHalfAngle * 2;
    const roofCenterY = H + roofRise - roofRadius;
    function getRoofHeight(x) {
        return roofCenterY +
            Math.sqrt(roofRadius * roofRadius - x * x);
    }
    function getRoofPoint(angle, z) {
        return new THREE.Vector3(
            roofRadius * Math.sin(angle),
            roofCenterY + roofRadius * Math.cos(angle),
            z
        );
    }


    /* ========================================
       2. MATERIALS AND TEXTURES
    ======================================== */
    const textureLoader = new THREE.TextureLoader();
    const wallTileSize = 9;
    // A. Texture loading helper
    function loadTexture(filename, repeatX, repeatY, isColor = true) {
        const texture = textureLoader.load("./textures/" + filename);
        if (isColor) {
            texture.encoding = THREE.sRGBEncoding;
        }
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(repeatX, repeatY);
        texture.anisotropy = 8;
        return texture;
    }
    // B. Interior dark wooden walls
    const wallWoodTexture = loadTexture("amod.jpg", 12, 4);
    const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        map: wallWoodTexture,
        roughness: 0,
        shininess: 100,
        metalness: 0
    });
    // C. Exterior brick walls
    function createExteriorMaterial(width, height) {
        const repeatX = width / wallTileSize;
        const repeatY = height / wallTileSize;
        return new THREE.MeshStandardMaterial({
            color: 0xFFFFFF,
            map: loadTexture("outwallC.jpg", repeatX, repeatY),
            normalMap: loadTexture("outwallN.jpg", repeatX, repeatY, false),
            roughnessMap: loadTexture("outwallR.jpg", repeatX, repeatY, false),
            normalScale: new THREE.Vector2(1, 1),
            roughness: 1,
            metalness: 0
        });
    }
    // D. Dark polished wooden columns
    // Same amod.jpg for all 14 columns
    const columnTexture = loadTexture("amod.jpg", 1, 2);
    const columnMaterial = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        map: columnTexture,
        roughness: 0,
        shininess: 50,
        metalness: 0
    });
    // E. Wooden roof beams and entrance frames
    // Same wood texture, but less shiny
    const frameWoodTexture = loadTexture("amod.jpg", 2, 6);
    const roofFrameMaterial = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        map: frameWoodTexture,
        roughness: 0,
        shininess: 50,
        metalness: 0
    });
    // F. Interior and exterior flooring
    function createFloorMaterial(width, depth) {
        const floorTileSize = 5;
        const floorTexture = loadTexture(
            "floor.jpg",
            width / floorTileSize,
            depth / floorTileSize
        );
        return new THREE.MeshStandardMaterial({
            color: 0xFFFFFF,
            map: floorTexture,
            roughness: 0.4,
            metalness: 0
        });
    }
    const floorMaterial = createFloorMaterial(W, D);
    // G. Golden material
    const goldMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.gold,
        metalness: 0.5,
        shininess: 100,
        roughness: 0
    });
    // H. Plain burgundy carpet
    function createCarpetMaterial(width, depth) {
        const carpetTileSize = 4;
        const carpetTexture = loadTexture(
            "carpet.png",
            width / carpetTileSize,
            depth / carpetTileSize
        );
        return new THREE.MeshLambertMaterial({
            color: 0xFFFFFF,
            map: carpetTexture
        });
    }
    // I. Gallery walls
    const galleryMaterial = wallMaterial;
    // J. Transparent glass roof
    const glassMaterial = new THREE.MeshPhongMaterial({
        color: 0xDCEAF2,
        transparent: true,
        opacity: 100,
        shininess: 100,
        specular: 0xffffff,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    // K. Exterior decorations
    const facadeMaterial = new THREE.MeshStandardMaterial({
        color: 0xC4B29B,
        roughness: 0.8
    });


    /* ========================================
       3. HELPER FUNCTIONS
    ======================================== */
    function createBox(width, height, depth, x, y, z, material) {
        const geometry = new THREE.BoxGeometry(width, height, depth);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        museum.add(mesh);
        return mesh;
    }
    // Apply brick texture only to the exterior face
    function exteriorWallMaterials(exteriorFace, width, height) {
        const materials = [
            wallMaterial,
            wallMaterial,
            wallMaterial,
            wallMaterial,
            wallMaterial,
            wallMaterial
        ];
        materials[exteriorFace] = createExteriorMaterial(width, height);
        return materials;
    }


    /* ========================================
       4. INTERIOR FLOOR
    ======================================== */
    createBox(
        W, 0.3, D,
        0, -0.15, 0,
        floorMaterial
    );


    /* ========================================
       5. EXTERIOR WALLS
    ======================================== */
    // Left wall
    createBox(
        T, H, D,
        -W / 2, H / 2, 0,
        exteriorWallMaterials(1, D, H)
    );
    // Right wall
    createBox(
        T, H, D,
        W / 2, H / 2, 0,
        exteriorWallMaterials(0, D, H)
    );
    // Back wall
    createBox(
        W, H, T,
        0, H / 2, -D / 2,
        exteriorWallMaterials(5, W, H)
    );


    /* ========================================
       6. FRONT WALL AND MAIN ENTRANCE
    ======================================== */
    const entranceWidth = DIMENSIONS.entranceWidth;
    const entranceHeight = DIMENSIONS.entranceHeight;
    const frontWallWidth = (W - entranceWidth) / 2;
    const frontWallMaterials =
        exteriorWallMaterials(4, frontWallWidth, H);
    // Left side of entrance
    createBox(
        frontWallWidth, H, T,
        -(entranceWidth / 2 + frontWallWidth / 2),
        H / 2,
        D / 2,
        frontWallMaterials
    );
    // Right side of entrance
    createBox(
        frontWallWidth, H, T,
        entranceWidth / 2 + frontWallWidth / 2,
        H / 2,
        D / 2,
        frontWallMaterials
    );
    // Upper part of entrance
    const entranceUpperHeight = H - entranceHeight;
    createBox(
        entranceWidth,
        entranceUpperHeight,
        T,
        0,
        entranceHeight + entranceUpperHeight / 2,
        D / 2,
        exteriorWallMaterials(4, entranceWidth, entranceUpperHeight)
    );


    /* ========================================
       7. ART GALLERY PARTITION WALL
    ======================================== */
    const galleryEntrance = DIMENSIONS.galleryEntranceWidth;
    const galleryEntranceHeight = DIMENSIONS.galleryEntranceHeight;
    const galleryWallWidth = (W - galleryEntrance) / 2;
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
    const galleryUpperHeight = H - galleryEntranceHeight;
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
       8. DARK POLISHED WOODEN COLUMNS
    ======================================== */
    function createColumn(
        x, z,
        radius = DIMENSIONS.columnRadius,
        columnHeight = H,
        isInterior = false
    ) {
        const baseHeight = 0.8;
        const capitalHeight = 0.8;
        const shaftHeight = columnHeight - baseHeight - capitalHeight;
        // Golden bases and capitals inside
        // Wooden bases and capitals outside
        const baseMaterial = isInterior
            ? goldMaterial
            : columnMaterial;
        // A. Column base
        createBox(
            radius * 3,
            baseHeight,
            radius * 3,
            x,
            baseHeight / 2,
            z,
            baseMaterial
        );
        // B. Plain polished wooden shaft
        const geometry = new THREE.CylinderGeometry(
            radius * 0.85,
            radius,
            shaftHeight,
            64
        );
        const column = new THREE.Mesh(geometry, columnMaterial);
        column.position.set(
            x,
            baseHeight + shaftHeight / 2,
            z
        );
        column.castShadow = true;
        column.receiveShadow = true;
        museum.add(column);
        // C. Column capital
        createBox(
            radius * 2.8,
            capitalHeight,
            radius * 2.8,
            x,
            columnHeight - capitalHeight / 2,
            z,
            baseMaterial
        );
        // D. Upper golden border
        createBox(
            radius * 2.85,
            0.2,
            radius * 2.85,
            x,
            columnHeight - capitalHeight,
            z,
            goldMaterial
        );
        // E. Lower golden border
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
    // Interior column positions
    const numberOfRows = 5;
    const columnSpacing = hallDepth / numberOfRows;
    const columnX = DIMENSIONS.carpetWidth / 2 + 3;
    // Extend the columns to the curved roof
    const interiorColumnHeight = getRoofHeight(columnX) - 0.35;
    // Create ten interior columns
    for (let i = 0; i < numberOfRows; i++) {
        const z = galleryZ + columnSpacing * (i + 0.5);
        // Left interior column
        createColumn(
            -columnX,
            z,
            DIMENSIONS.columnRadius,
            interiorColumnHeight,
            true
        );
        // Right interior column
        createColumn(
            columnX,
            z,
            DIMENSIONS.columnRadius,
            interiorColumnHeight,
            true
        );
    }


    /* ========================================
       9. BURGUNDY CARPET PATHWAYS
    ======================================== */
    const carpetWidth = 10;
    const sideCarpetWidth = 10;
    const crossCarpetLength = 100;
    const crossCarpetZ = hallCenterZ;
    // A. Main burgundy carpet
    const mainCarpetMaterial = createCarpetMaterial(carpetWidth, 100);
    createBox(
        carpetWidth,
        0.025,
        84,
        0,
        0.013,
        0,
        mainCarpetMaterial
    );
    // B. Cross burgundy carpet in the main hall
    const crossCarpetMaterial = createCarpetMaterial(
        crossCarpetLength,
        sideCarpetWidth
    );
    createBox(
        crossCarpetLength,
        0.025,
        sideCarpetWidth,
        0,
        0.014,
        crossCarpetZ,
        crossCarpetMaterial
    );
    // C. Horizontal burgundy carpet in the gallery
    const galleryCarpetLength = 100;
    const galleryCarpetWidth = 10;
    const galleryCarpetZ = -D / 2 + DIMENSIONS.galleryDepth / 2;
    const galleryCarpetMaterial = createCarpetMaterial(
        galleryCarpetLength,
        galleryCarpetWidth
    );
    createBox(
        galleryCarpetLength,
        0.025,
        galleryCarpetWidth,
        0,
        0.015,
        galleryCarpetZ,
        galleryCarpetMaterial
    );


    /* ========================================
       10. ENTRANCE DECORATIONS
    ======================================== */
    function decorateEntrance(width, height, z) {
        const pillarWidth = 1.2;
        // Left decorative pillar
        createBox(
            pillarWidth, height, 1.5,
            -width / 2 - pillarWidth / 2,
            height / 2,
            z,
            roofFrameMaterial
        );
        // Right decorative pillar
        createBox(
            pillarWidth, height, 1.5,
            width / 2 + pillarWidth / 2,
            height / 2,
            z,
            roofFrameMaterial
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
        // Wooden upper frame
        createBox(
            width + pillarWidth * 2 + 0.5,
            0.6,
            1.8,
            0,
            height + 0.65,
            z,
            roofFrameMaterial
        );
    }
    decorateEntrance(entranceWidth, entranceHeight, D / 2);
    decorateEntrance(galleryEntrance, galleryEntranceHeight, galleryZ);


    /* ========================================
       11. WALL DECORATIONS
    ======================================== */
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
       12. CURVED GLASS CEILING
    ======================================== */
    // A. Main curved glass surface
    const glassGeometry = new THREE.CylinderGeometry(
        roofRadius,
        roofRadius,
        D,
        0,
        1,
        true,
        roofStartAngle,
        roofTotalAngle
    );
    const glassRoof = new THREE.Mesh(glassGeometry, glassMaterial);
    glassRoof.rotation.x = -Math.PI / 2;
    glassRoof.position.set(0, roofCenterY, 0);
    glassRoof.name = "Curved Glass Roof";
    glassRoof.castShadow = false;
    glassRoof.receiveShadow = false;
    museum.add(glassRoof);
    // B. Front and back glass panels
    const endGlassShape = new THREE.Shape();
    endGlassShape.moveTo(-halfWidth, 0);
    const endSegments = 96;
    for (let i = 1; i <= endSegments; i++) {
        const angle = roofStartAngle + roofTotalAngle * (i / endSegments);
        const point = getRoofPoint(angle, 0);
        endGlassShape.lineTo(point.x, point.y - H);
    }
    endGlassShape.closePath();
    const endGlassGeometry = new THREE.ShapeGeometry(endGlassShape);
    // Front glass panel
    const frontGlass = new THREE.Mesh(endGlassGeometry, glassMaterial);
    frontGlass.position.set(0, H, D / 2);
    frontGlass.castShadow = false;
    frontGlass.receiveShadow = false;
    museum.add(frontGlass);
    // Back glass panel
    const backGlass = new THREE.Mesh(endGlassGeometry, glassMaterial);
    backGlass.position.set(0, H, -D / 2);
    backGlass.castShadow = false;
    backGlass.receiveShadow = false;
    museum.add(backGlass);


    /* ========================================
       13. CURVED WOODEN ROOF FRAMEWORK
    ======================================== */
    // A. Curved wooden arches
    const archThickness = 0.5;
    function createRoofArch(z) {
        const points = [];
        const segments = 64;
        for (let i = 0; i <= segments; i++) {
            const angle = roofStartAngle + roofTotalAngle * (i / segments);
            points.push(getRoofPoint(angle, z));
        }
        const archCurve = new THREE.CatmullRomCurve3(points);
        const archGeometry = new THREE.TubeGeometry(
            archCurve,
            96,
            archThickness,
            12,
            false
        );
        const arch = new THREE.Mesh(archGeometry, roofFrameMaterial);
        arch.castShadow = true;
        arch.receiveShadow = true;
        museum.add(arch);
    }
    // Front and back arches
    createRoofArch(-D / 2);
    createRoofArch(D / 2);
    // Arches directly above interior columns
    for (let i = 0; i < numberOfRows; i++) {
        const z = galleryZ + columnSpacing * (i + 0.5);
        createRoofArch(z);
    }
    // B. Longitudinal wooden beams
    const numberOfRoofSections = 6;
    const longitudinalBeamThickness = 0.85;
    for (let i = 0; i <= numberOfRoofSections; i++) {
        const angle =
            roofStartAngle +
            roofTotalAngle * (i / numberOfRoofSections);
        const point = getRoofPoint(angle, 0);
        createBox(
            longitudinalBeamThickness,
            longitudinalBeamThickness,
            D,
            point.x,
            point.y,
            0,
            roofFrameMaterial
        );
    }
    // C. Wooden supporting beams along walls
    createBox(
        1.2, 1, D,
        -W / 2, H, 0,
        roofFrameMaterial
    );
    createBox(
        1.2, 1, D,
        W / 2, H, 0,
        roofFrameMaterial
    );
    // Front horizontal wooden beam
    createBox(
        W, 1, 1.2,
        0, H, D / 2,
        roofFrameMaterial
    );
    // Back horizontal wooden beam
    createBox(
        W, 1, 1.2,
        0, H, -D / 2,
        roofFrameMaterial
    );
    // D. Front and back glass framing
    for (let i = 1; i < 4; i++) {
        const x = -halfWidth + W * (i / 4);
        const frameHeight = getRoofHeight(x) - H;
        // Front wooden frame
        createBox(
            0.85,
            frameHeight,
            0.85,
            x,
            H + frameHeight / 2,
            D / 2,
            roofFrameMaterial
        );
        // Back wooden frame
        createBox(
            0.85,
            frameHeight,
            0.85,
            x,
            H + frameHeight / 2,
            -D / 2,
            roofFrameMaterial
        );
    }


    /* ========================================
       14. EXTERIOR MUSEUM FACADE
    ======================================== */
    const facadeWidth = W + 2;
    const facadeDepth = 8;
    const facadeZ = D / 2 + 4;
    const exteriorColumnHeight = H;
    const exteriorColumnRadius = 1.8;
    const pedimentHeight = 14;
    const pedimentDepth = 2;
    const beamHeight = 2.5;
    // A. Textured exterior entrance platform
    const platformDepth = 10;
    const platformMaterial = createFloorMaterial(facadeWidth, platformDepth);
    createBox(
        facadeWidth,
        0.4,
        platformDepth,
        0,
        -0.2,
        D / 2 + platformDepth / 2,
        platformMaterial
    );
    // B. Four exterior polished wooden columns
    const exteriorColumnPositions = [
        -W * 0.40,
        -W * 0.20,
         W * 0.20,
         W * 0.40
    ];
    exteriorColumnPositions.forEach(x => {
        createColumn(
            x,
            facadeZ,
            exteriorColumnRadius,
            exteriorColumnHeight,
            false
        );
    });
    // C. Brick supporting beam
    const beamDepth = facadeDepth + 2;
    const beamSideMaterial = createExteriorMaterial(beamDepth, beamHeight);
    const beamFrontMaterial = createExteriorMaterial(facadeWidth, beamHeight);
    const beamHorizontalMaterial = createExteriorMaterial(facadeWidth, beamDepth);
    const beamMaterials = [
        beamSideMaterial,
        beamSideMaterial,
        beamHorizontalMaterial,
        beamHorizontalMaterial,
        beamFrontMaterial,
        beamFrontMaterial
    ];
    createBox(
        facadeWidth,
        beamHeight,
        beamDepth,
        0,
        H + beamHeight / 2,
        facadeZ,
        beamMaterials
    );
    // D. Golden horizontal border
    createBox(
        facadeWidth + 0.5,
        0.3,
        facadeDepth + 2.2,
        0,
        H + 0.3,
        facadeZ,
        goldMaterial
    );
    // E. Upper decorative border
    createBox(
        facadeWidth + 1,
        0.6,
        facadeDepth + 2.5,
        0,
        H + beamHeight,
        facadeZ,
        facadeMaterial
    );
    // F. Brick triangular pediment
    const triangle = new THREE.Shape();
    triangle.moveTo(-facadeWidth / 2, 0);
    triangle.lineTo(facadeWidth / 2, 0);
    triangle.lineTo(0, pedimentHeight);
    triangle.closePath();
    const pedimentGeometry = new THREE.ExtrudeGeometry(triangle, {
        depth: pedimentDepth,
        bevelEnabled: false
    });
    const pedimentMaterial = createExteriorMaterial(1, 1);
    const pediment = new THREE.Mesh(pedimentGeometry, pedimentMaterial);
    const pedimentY = H + beamHeight + 0.3;
    const pedimentZ = facadeZ + facadeDepth / 2 + 1 - pedimentDepth;
    pediment.position.set(0, pedimentY, pedimentZ);
    pediment.castShadow = true;
    pediment.receiveShadow = true;
    museum.add(pediment);
    // G. Sloping pediment borders
    const slopeLength = Math.sqrt(
        Math.pow(facadeWidth / 2, 2) +
        Math.pow(pedimentHeight, 2)
    );
    const slopeAngle = Math.atan2(pedimentHeight, facadeWidth / 2);
    // Left sloping border
    const leftSlope = createBox(
        slopeLength,
        0.7,
        2.5,
        -facadeWidth / 4,
        pedimentY + pedimentHeight / 2,
        pedimentZ + pedimentDepth / 2,
        facadeMaterial
    );
    leftSlope.rotation.z = slopeAngle;
    // Right sloping border
    const rightSlope = createBox(
        slopeLength,
        0.7,
        2.5,
        facadeWidth / 4,
        pedimentY + pedimentHeight / 2,
        pedimentZ + pedimentDepth / 2,
        facadeMaterial
    );
    rightSlope.rotation.z = -slopeAngle;


    /* ========================================
       16. RETURN MUSEUM
    ======================================== */
    return museum;
}