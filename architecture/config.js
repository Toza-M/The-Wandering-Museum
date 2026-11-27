
/* ========================================
   MUSEUM CONFIGURATION
======================================== */

// 1. MUSEUM DIMENSIONS

export const DIMENSIONS = {
    width: 40,
    depth: 60,
    height: 10,
    wallThickness: 0.4,

    mainHallDepth: 44,
    galleryDepth: 16,

    entranceWidth: 8,
    galleryEntranceWidth: 6,

    columnRadius: 0.6,
    columnHeight: 9.5,

    carpetWidth: 4,
    sideCarpetWidth: 3
};


// 2. MUSEUM COLORS

export const COLORS = {
    wall: 0xE8DCC5,
    floor: 0xF5EFE6,
    column: 0xC5AD8A,
    gold: 0xC6A15B,
    carpet: 0x722D38,
    darkWood: 0x594638,
    galleryWall: 0xD4C0A0,
    ceiling: 0xFAF5E9,
    light: 0xFFF1D6,
    background: 0xB8B3AA
};


// 3. EXHIBITION SECTION POSITIONS

export const SECTIONS = {
    jewelry: {
        x: -10, y: 0, z: -6
    },

    armory: {
        x: 10, y: 0, z: -6
    },

    artifacts: {
        x: -10, y: 0, z: 20
    },

    textiles: {
        x: 10, y: 0, z: 20
    },

    gallery: {
        x: 0, y: 0, z: -22
    }
};



// 4. PLAYER STARTING POSITION

export const SPAWN = {
    x: 0,
    y: 1.7,
    z: 83
};


// 5. GARDEN DIMENSIONS

export const GARDEN = {
    width: 100,
    depth: 140,

    centerZ: 20,

    pathwayWidth: 8,

    fountainRadius: 5,
    fountainZ: 60,

    treeHeight: 7,
    hedgeHeight: 1.2
};


// 6. GARDEN COLORS

export const GARDEN_COLORS = {
    grass: 0x729653,
    pathway: 0xD9C9AD,

    treeTrunk: 0x59402D,
    treeLeaves: 0x395B40,
    hedge: 0x426B35,

    fountain: 0xE8DCC5,
    water: 0x70B8CC,

    benchWood: 0x795438,
    metal: 0x303630,

    flowerPink: 0xD9819B,
    flowerWhite: 0xFFF5E6,
    flowerPurple: 0x9674BD,

    lamp: 0xFFF1B8
};
