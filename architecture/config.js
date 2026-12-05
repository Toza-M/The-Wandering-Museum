
/* ========================================
   MUSEUM CONFIGURATION
======================================== */

// 1. MUSEUM DIMENSIONS

export const DIMENSIONS = {
    width: 80,
    depth: 100,
    height: 30,
    wallThickness: 0.4,

    mainHallDepth: 85,
    galleryDepth: 25,

    entranceWidth: 15,
    entranceHeight: 20,

    galleryEntranceWidth: 10,
    galleryEntranceHeight: 14,

    columnRadius: 1.2,
    columnHeight: 30,

    carpetWidth: 8,
    sideCarpetWidth: 6
};



/* ========================================
   2. MUSEUM COLORS
======================================== */

export const COLORS = {

    wall: 0xA68B72,

    floor: 0xB9A58C,

    column: 0x80664E,

    gold: 0xCFB53B,

    carpet: 0x591F30,

    darkWood: 0x493326,

    galleryWall: 0x796657,

    ceiling: 0xC4B29B,

    light: 0xFFE4BF,

    background: 0xA69C90
};



// 3. EXHIBITION SECTION POSITIONS

export const SECTIONS = {
    jewelry: {
        x: -22, y: 0, z: -14
    },

    armory: {
        x: 22, y: 0, z: -14
    },

    artifacts: {
        x: -22, y: 0, z: 30
    },

    textiles: {
        x: 22, y: 0, z: 30
    },

    gallery: {
        x: 0, y: 0, z: -42
    }
};


// 4. PLAYER STARTING POSITION

// The tour starts outside, on the garden path near the
// front hedge, facing the museum entrance (z = 50).
// y matches the eye height used in camera.js.

export const SPAWN = {
    x: 0,
    y: 4,
    z: 90
};


// 5. GARDEN DIMENSIONS

export const GARDEN = {

    width: 80,

    depth: 50,

    centerZ: DIMENSIONS.depth / 2 + 25,

    pathwayWidth: 12
};



/* ========================================
   6. GARDEN COLORS
======================================== */

export const GARDEN_COLORS = {

    grass: 0x526B3C,

    hedge: 0x29452F,

    lamp: 0xFFD99A
};

