import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import * as CONFIG from "./config.js";


/* ========================================
   1. SIGN SETTINGS
======================================== */

// Canvas size in pixels (power of two: 1024 x 256)

const CANVAS_WIDTH = 1024;
const CANVAS_HEIGHT = 256;


// Sign size in world units (same 4:1 ratio as the canvas)

const SIGN_WIDTH = 12;
const SIGN_HEIGHT_SIZE = 3;


// Height of the sign centre above the floor,
// high enough to be seen over the displays

const SIGN_HEIGHT = 11;


// Sign palette (canvas uses CSS colour strings)

const SIGN_COLORS = {

    wood: "#594638",

    gold: "#C6A15B",

    ivory: "#E8DCC5"
};


// Sign text for each section key in config.js

const SIGN_TEXT = {

    jewelry: {
        title: "Royal Jewelry",
        subtitle: "Crowns, Gems & Regalia"
    },

    armory: {
        title: "Historic Armory",
        subtitle: "Arms & Armour Through the Ages"
    },

    artifacts: {
        title: "Ancient Artifacts",
        subtitle: "Treasures of Lost Civilisations"
    },

    textiles: {
        title: "Textiles & Carpets",
        subtitle: "Woven Art of the World"
    },

    gallery: {
        title: "Masterpiece Gallery",
        subtitle: "Famous Paintings"
    }
};


/* ========================================
   2. DRAW SIGN ON A CANVAS
======================================== */

function drawSignCanvas(title, subtitle) {

    // Step 1: Create an offscreen canvas.
    // It is never added to the page, it is only
    // used as a drawing surface for the texture.

    const canvas = document.createElement("canvas");

    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;


    // Step 2: Get the 2D drawing context.

    const context = canvas.getContext("2d");


    // Step 3: Fill the dark wood background.

    context.fillStyle = SIGN_COLORS.wood;

    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);


    // Step 4: Draw the thick outer gold border.

    context.strokeStyle = SIGN_COLORS.gold;

    context.lineWidth = 12;

    context.strokeRect(
        6, 6,
        CANVAS_WIDTH - 12,
        CANVAS_HEIGHT - 12
    );


    // Step 5: Draw the thin inner gold border.

    context.lineWidth = 3;

    context.strokeRect(
        24, 24,
        CANVAS_WIDTH - 48,
        CANVAS_HEIGHT - 48
    );


    // Step 6: Draw the centred gold title.

    context.textAlign = "center";

    context.textBaseline = "middle";

    context.fillStyle = SIGN_COLORS.gold;

    context.font = "bold 84px Georgia, 'Times New Roman', serif";

    context.fillText(
        title,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT * 0.42
    );


    // Step 7: Draw the centred ivory subtitle.

    context.fillStyle = SIGN_COLORS.ivory;

    context.font = "italic 36px Georgia, 'Times New Roman', serif";

    context.fillText(
        subtitle,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT * 0.72
    );

    return canvas;
}


/* ========================================
   3. CREATE ONE SIGN MESH
======================================== */

function createSign(id, x, y, z) {

    const text = SIGN_TEXT[id];

    const canvas = drawSignCanvas(
        text.title,
        text.subtitle
    );


    // Step 8: Turn the canvas into a texture.
    // CanvasTexture uploads the canvas pixels to the GPU.

    const texture = new THREE.CanvasTexture(canvas);


    // Step 9: Mark the colours as sRGB, because the
    // renderer uses sRGB output (see main.js).

    texture.encoding = THREE.sRGBEncoding;


    // Step 10: Raise anisotropy so the text stays sharp
    // when seen at an angle. Three.js limits this to
    // the maximum the graphics card supports.

    texture.anisotropy = 16;


    // Step 11: MeshBasicMaterial is not affected by
    // lights, so the text is always readable.

    const material = new THREE.MeshBasicMaterial({

        map: texture
    });


    // Step 12: Put the texture on a flat plane.
    // A plane faces +Z by default, which is
    // towards the main entrance.

    const geometry = new THREE.PlaneGeometry(
        SIGN_WIDTH,
        SIGN_HEIGHT_SIZE
    );

    const sign = new THREE.Mesh(geometry, material);

    sign.position.set(x, y, z);


    // Name and tag the sign so the raycaster
    // in interaction.js can ignore it

    sign.name = text.title + " Sign";

    sign.userData = {
        type: "sign",
        id: id
    };

    return sign;
}


/* ========================================
   4. CREATE ALL SIGNS
======================================== */

export function createSigns(scene, config = CONFIG) {

    const { SECTIONS, DIMENSIONS } = config;

    const signs = [];


    // A. Four collection signs

    const collections = [
        "jewelry",
        "armory",
        "artifacts",
        "textiles"
    ];

    for (const id of collections) {

        const section = SECTIONS[id];

        const sign = createSign(
            id,
            section.x,
            section.y + SIGN_HEIGHT,
            section.z
        );

        scene.add(sign);

        signs.push(sign);
    }


    // B. Gallery sign above the partition doorway
    // Partition wall position, same formula as environment.js

    const partitionZ =
        -DIMENSIONS.depth / 2 + DIMENSIONS.galleryDepth;

    const gallerySign = createSign(

        "gallery",

        SECTIONS.gallery.x,

        DIMENSIONS.galleryEntranceHeight +
            SIGN_HEIGHT_SIZE / 2 + 0.5,

        partitionZ + DIMENSIONS.wallThickness / 2 + 0.05
    );

    scene.add(gallerySign);

    signs.push(gallerySign);

    return signs;
}
