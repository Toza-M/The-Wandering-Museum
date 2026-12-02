import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";


/* ========================================
   1. INTERACTION SETTINGS
======================================== */

// Maximum pointer movement (in pixels) between
// pointerdown and click that still counts as a click.
// More movement means the user was rotating the view.

const CLICK_MOVE_LIMIT = 5;


// One raycaster reused for every click and hover

const raycaster = new THREE.Raycaster();


// Screen centre in normalized device coordinates
// (used in first-person mode, where the crosshair is)

const SCREEN_CENTER = new THREE.Vector2(0, 0);


// Reused vector for the mouse position

const mouse = new THREE.Vector2();


// Current list of clickable exhibit groups

let exhibitList = [];


// Highlight colour for the selected exhibit

const HIGHLIGHT_COLOR = 0xFFD966;


// Scene, the single BoxHelper and the selected group

let interactionScene = null;

let selectionHelper = null;

let selectedExhibit = null;


/* ========================================
   2. UPDATE THE EXHIBITS LIST
======================================== */

// Other members' exhibits may be added after init,
// so the list can be replaced at any time.

export function setExhibits(newExhibits) {

    exhibitList = Array.isArray(newExhibits)
        ? newExhibits.slice()
        : [];
}


/* ========================================
   3. SELECTION HIGHLIGHT
======================================== */

// A BoxHelper draws a wireframe box around an object.
// Exhibit materials are NOT changed, because they are
// shared and owned by other members.

export function highlightExhibit(group) {

    if (!group || !interactionScene) {

        clearHighlight();

        return;
    }


    // Step 1: Create the single BoxHelper the first time

    if (!selectionHelper) {

        selectionHelper = new THREE.BoxHelper(
            group,
            HIGHLIGHT_COLOR
        );

        selectionHelper.name = "Selection Highlight";

        // Make sure signs/raycasting never treat it as an exhibit

        selectionHelper.userData = {
            type: "highlight"
        };

        interactionScene.add(selectionHelper);
    }


    // Step 2: Move the same helper to the new exhibit.
    // setFromObject fits the box around the whole group.

    selectionHelper.setFromObject(group);

    selectionHelper.visible = true;

    selectedExhibit = group;
}


// Hide the highlight when nothing is selected

export function clearHighlight() {

    if (selectionHelper) {

        selectionHelper.visible = false;
    }

    selectedExhibit = null;
}


// Called once per frame from main.js.
// Refits the box in case the exhibit moves or rotates.

export function updateSelection() {

    if (selectionHelper && selectedExhibit) {

        selectionHelper.update();
    }
}


/* ========================================
   4. HELPER FUNCTIONS
======================================== */

// Check whether an object (or any of its parents)
// is a sign, so signs are never selected

function isSign(object) {

    let node = object;

    while (node) {

        if (node.userData && node.userData.type === "sign") {

            return true;
        }

        node = node.parent;
    }

    return false;
}


// Walk up the parents of a hit mesh until we reach
// the exhibit group (the node that has userData.id)

function findExhibitGroup(object) {

    let node = object;

    while (node) {

        if (node.userData && node.userData.id !== undefined) {

            return node;
        }

        node = node.parent;
    }

    return null;
}


// Convert a mouse event position to normalized
// device coordinates (-1 to +1 on both axes)

function toNormalizedCoordinates(event, canvas, target) {

    // The canvas may not start at the page corner,
    // so measure where it really is on screen

    const rect = canvas.getBoundingClientRect();


    // Left edge = -1, right edge = +1

    target.x =
        (event.clientX - rect.left) / rect.width * 2 - 1;


    // Top edge = +1, bottom edge = -1
    // (screen Y grows downwards, so it is flipped)

    target.y =
        -((event.clientY - rect.top) / rect.height) * 2 + 1;

    return target;
}


/* ========================================
   5. INITIALISE INTERACTION
======================================== */

export function initInteraction({
    scene,
    camera,
    renderer,
    exhibits = [],
    onSelect = function () {},
    controls = null
}) {

    const canvas = renderer.domElement;

    interactionScene = scene;

    setExhibits(exhibits);


    // Small crosshair at the screen centre, shown only in
    // first-person mode, so the player can see where the
    // centre ray is aiming (the mouse cursor is hidden)

    const crosshair = document.createElement("div");

    crosshair.style.cssText =
        "position:fixed; left:50%; top:50%;" +
        "width:8px; height:8px; margin:-4px 0 0 -4px;" +
        "border:2px solid #E8DCC5; border-radius:50%;" +
        "pointer-events:none; display:none; z-index:10;";

    document.body.appendChild(crosshair);

    document.addEventListener("pointerlockchange", () => {

        crosshair.style.display =
            document.pointerLockElement === canvas
                ? "block"
                : "none";
    });


    // A. Find out which navigation mode is active

    function isPointerLocked() {

        return document.pointerLockElement === canvas;
    }


    function isOrbitMode() {

        // Orbit mode is stored inside camera.js and is
        // mirrored by controls.orbit.enabled.
        // Without controls, treat "not locked" as orbit.

        if (controls && controls.orbit) {

            return controls.orbit.enabled;
        }

        return !isPointerLocked();
    }


    // B. Cast a ray and return the exhibit group under it

    function pickExhibit(event) {

        // Step 1: Aim the ray.
        // First-person: from the camera through the
        // screen centre, where the player is looking.
        // Orbit: from the camera through the mouse.

        if (isPointerLocked()) {

            raycaster.setFromCamera(SCREEN_CENTER, camera);

        } else {

            toNormalizedCoordinates(event, canvas, mouse);

            raycaster.setFromCamera(mouse, camera);
        }


        // Step 2: Test the ray ONLY against the exhibits.
        // recursive = true also tests every child mesh,
        // because an exhibit is a group of several meshes.
        // Results are sorted from closest to farthest.

        const hits = raycaster.intersectObjects(
            exhibitList,
            true
        );


        // Step 3: Take the closest hit that is not a sign.

        for (const hit of hits) {

            if (isSign(hit.object)) {

                continue;
            }


            // Step 4: The hit is a child mesh, so walk up
            // its parents to find the exhibit group.

            const group = findExhibitGroup(hit.object);

            if (group) {

                return group;
            }
        }


        // Step 5: Nothing hit means empty space

        return null;
    }


    // C. Remember where the pointer went down

    let downX = 0;
    let downY = 0;

    canvas.addEventListener("pointerdown", event => {

        downX = event.clientX;
        downY = event.clientY;
    });


    // D. Select on click

    canvas.addEventListener("click", event => {

        const locked = isPointerLocked();

        const orbit = isOrbitMode();


        // This click only starts first-person mode
        // (camera.js locks the pointer), so do not select

        if (!locked && !orbit) {

            return;
        }


        // In orbit mode, ignore the click if the
        // pointer moved: the user was rotating

        if (orbit && !locked) {

            const moved = Math.hypot(
                event.clientX - downX,
                event.clientY - downY
            );

            if (moved > CLICK_MOVE_LIMIT) {

                return;
            }
        }


        const exhibit = pickExhibit(event);

        console.log(
            "Selected exhibit: " +
            (exhibit ? exhibit.userData.id : "null (empty space)")
        );

        onSelect(exhibit);
    });


    // E. Hover cursor in orbit mode (optional extra)

    canvas.addEventListener("pointermove", event => {

        if (isPointerLocked() || !isOrbitMode()) {

            canvas.style.cursor = "";

            return;
        }

        canvas.style.cursor = pickExhibit(event)
            ? "pointer"
            : "";
    });


    return {
        setExhibits,
        highlightExhibit,
        clearHighlight,
        updateSelection
    };
}
