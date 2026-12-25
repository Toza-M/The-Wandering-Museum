/* ========================================
   EXHIBIT INFORMATION (Task 4)
   Visitor-facing text for every exhibit:
   title, description, narration line, audio file.
======================================== */

// WHY THIS FILE EXISTS
// Each team member builds their exhibits in their own file
// (gallery.js, textiles.js, animation.js). Those builders
// already put basic text in group.userData. This file is the
// ONE place where all visitor-facing text lives, so wording
// can be reviewed and changed without editing anyone's
// 3D builder code.
//
// HOW IT IS USED
// main.js calls applyExhibitInfo(exhibits) once, after every
// exhibit has been built and before interaction.js starts
// using them. The info panel (ui.js) then reads the improved
// title and description from userData as usual.
//
// KEYS
// Every key below is an exhibit id that ALREADY exists in a
// builder file. Ids are never renamed here, because
// interaction.js uses userData.id to find the clicked exhibit.
//
// FIELDS
//   title       - short name, matching the plaque in the scene
//   description - 2-3 factual sentences for the info panel
//   narration   - one short line spoken by our curious,
//                 humorous visitor character (for audio later)
//   audioPath   - "" until the team records the narration


/* ========================================
   1. EXHIBIT TEXT, KEYED BY EXHIBIT ID
======================================== */

export const EXHIBIT_INFO = {

    /* ---------- Royal Jewelry (built in animation.js) ---------- */

    "royal-ring": {
        title: "Royal Signet Ring",
        description:
            "Signet rings were the signatures of the ancient world. " +
            "Their engraved faces were pressed into warm wax or clay " +
            "to seal letters and prove a document was genuine. Worn by " +
            "rulers and officials since ancient Egypt, a royal signet " +
            "became a symbol of authority itself.",
        narration:
            "A ring that signs your letters for you? Finally, jewelry with a job.",
        audioPath: ""
    },


    /* ---------- Main Hall sculptures (built in gallery.js) ---------- */

    // "Aurelia" is our team's invented name for this model,
    // so the text describes Roman portrait busts in general
    // instead of inventing a history for her.
    "classical-marble-bust": {
        title: "Bust of Aurelia",
        description:
            "Portrait busts show a person from the chest up and were " +
            "hugely popular in ancient Rome. Families displayed them to " +
            "honour their ancestors, and emperors used them to spread " +
            "their image across the empire. The laurel wreath was a " +
            "classic Roman symbol of victory and honour.",
        narration:
            "She's held that pose for centuries. I can't even hold still for a photo.",
        audioPath: ""
    },

    // Our own modern artwork, so the text explains what
    // kinetic sculpture and armillary spheres are.
    "abstract-geometric-sculpture": {
        title: "Solaris Monolith",
        description:
            "Kinetic sculpture is art that moves, or seems to. It grew " +
            "in the twentieth century, when artists such as Alexander " +
            "Calder built mobiles that turn in the air. The rings here " +
            "echo the armillary sphere, an old astronomical instrument " +
            "whose nested circles modelled the movements of the sky.",
        narration:
            "It spins all day and never gets dizzy. Honestly, I'm jealous.",
        audioPath: ""
    },

    // Invented temple object, so the text explains what a
    // reliquary is and why the sun disc is a common symbol.
    "ancient-decorative-sculpture": {
        title: "Sun Temple Reliquary",
        description:
            "A reliquary is a container made to hold sacred relics, " +
            "such as the remains or belongings of a revered figure. " +
            "Many faiths crafted them from precious materials, from " +
            "medieval European churches to Buddhist shrines. The golden " +
            "sun disc recalls ancient cultures, such as Egypt, that " +
            "worshipped the sun.",
        narration:
            "A golden sun on a treasure box. Ancient designers really knew how to make an entrance.",
        audioPath: ""
    },


    /* ---------- Textiles & Carpets (built in textiles.js) ---------- */

    // Image: textures/textile-1.jpg
    // Credit (from textiles.js): The Met, "Carpet with
    // Triple-Arch Design", Ottoman, ca. 1575-1590,
    // silk, wool and cotton.
    // TODO verify: accession no. 22.100.51 as given in textiles.js.
    "textile-1": {
        title: "Triple-Arch Ottoman Carpet",
        description:
            "This carpet was woven in the Ottoman Empire around " +
            "1575–1590 from silk, wool and cotton. Its three arches on " +
            "slender columns, with a lamp hanging in the centre, echo " +
            "the architecture of a mosque, a design often used for " +
            "prayer rugs. The original belongs to The Metropolitan " +
            "Museum of Art, New York.",
        narration:
            "Columns, arches and a lamp, all made of wool. Someone wove an entire building!",
        audioPath: ""
    },

    // Image: textures/textile-2.jpg (a detail, not the whole carpet).
    // Credit (from textiles.js): The Met, "Medallion Carpet",
    // Safavid Iran, 16th century.
    // TODO verify: which exact Met carpet this photo shows, and the
    // materials (textiles.js says silk, wool and metal-wrapped
    // thread). The description only states what is visible.
    "textile-2": {
        title: "Safavid Medallion Carpet",
        description:
            "Carpets like this were woven in Iran under the Safavid " +
            "dynasty in the sixteenth century, a golden age of Persian " +
            "carpet making. A large central medallion sits in a field " +
            "of flowering vines, birds and animals, framed by a border " +
            "of inscriptions. The image shows a detail of a carpet in " +
            "The Metropolitan Museum of Art, New York.",
        narration:
            "Birds, beasts, flowers... I've lost count. This rug is busier than I am.",
        audioPath: ""
    },


    /* ---------- Masterpiece Gallery (built in gallery.js) ---------- */

    // Image: textures/mona-lisa.jpg
    "mona-lisa": {
        title: "Mona Lisa",
        description:
            "Leonardo da Vinci began this portrait in Florence around " +
            "1503 and kept refining it for years. It is famous for the " +
            "sitter's mysterious smile and the soft, smoky shading " +
            "called sfumato. The original hangs in the Louvre Museum in " +
            "Paris, where crowds gather to see it every day.",
        narration:
            "Is she smiling at me, or at someone behind me? ...I'm checking behind me.",
        audioPath: ""
    },

    // Image: textures/starry-night.jpg
    "starry-night": {
        title: "The Starry Night",
        description:
            "Vincent van Gogh painted The Starry Night in June 1889 " +
            "while staying at an asylum in Saint-Rémy-de-Provence, " +
            "France. It was inspired by the view from his window, with " +
            "a swirling night sky above a quiet village. The original " +
            "hangs in the Museum of Modern Art (MoMA) in New York.",
        narration:
            "That sky is doing a lot. I'd love to stargaze there... wearing a seatbelt.",
        audioPath: ""
    },

    // Image: textures/pearl-earring.jpg
    "pearl-earring": {
        title: "Girl with a Pearl Earring",
        description:
            "Johannes Vermeer painted this work in Delft around 1665. " +
            "It is not a portrait of a known person but a \"tronie\", a " +
            "Dutch study of a face and costume. Loved for her glance " +
            "over the shoulder and the glowing pearl, it hangs in the " +
            "Mauritshuis in The Hague.",
        narration:
            "She glanced over her shoulder 350 years ago and still hasn't finished turning.",
        audioPath: ""
    },

    // Image: textures/impression-sunrise.jpg (left side wall)
    "impression-sunrise": {
        title: "Impression, Sunrise",
        description:
            "Claude Monet painted the harbour of Le Havre at dawn in " +
            "1872, with quick, loose brushstrokes and an orange sun " +
            "glowing through the mist. Shown in Paris in 1874, its " +
            "title gave Impressionism its name, after a critic mocked " +
            "the painters as \"Impressionists\". The original is in " +
            "the Musée Marmottan Monet, Paris.",
        narration:
            "This painting named a whole art movement? I painted a fence once. Nobody named anything after it.",
        audioPath: ""
    },

    // Image: textures/hay-wain.jpg (right side wall)
    "hay-wain": {
        title: "The Hay Wain",
        description:
            "John Constable painted The Hay Wain in 1821. It shows a " +
            "horse-drawn hay cart crossing the River Stour near " +
            "Flatford Mill in Suffolk, England, close to where the " +
            "artist grew up. A masterpiece of English Romantic " +
            "landscape painting, it hangs in the National Gallery, London.",
        narration:
            "Parking a cart in the middle of a river? Bold. Still looks more relaxing than traffic.",
        audioPath: ""
    },

    // Image: textures/the-scream.jpg (partition wall, opposite the Mona Lisa)
    // Munch made several versions; this text refers to the best-known
    // painted version of 1893 (tempera and crayon on cardboard).
    "the-scream": {
        title: "The Scream",
        description:
            "Norwegian artist Edvard Munch created The Scream in 1893. " +
            "Its anguished figure beneath a swirling, blood-orange sky " +
            "became an icon of Expressionism, art that shows feelings " +
            "rather than appearances. Munch made several versions; the " +
            "best-known painted one is in the National Museum in Oslo, Norway.",
        narration:
            "That's exactly the face I make when I check my exam results. Nice to know I'm not alone.",
        audioPath: ""
    }
};


/* ========================================
   2. MERGE THE TEXT INTO THE EXHIBIT GROUPS
======================================== */

// The fields this file is responsible for. Only these are
// copied, so every other userData field set by a builder
// (credit, category, rotatablePart, ...) is kept untouched.

const INFO_FIELDS = ["title", "description", "narration", "audioPath"];


/**
 * Copies EXHIBIT_INFO text into each exhibit group's userData.
 *
 * @param {THREE.Object3D[]} exhibits - the clickable exhibit groups
 *        (the same list that is given to initInteraction)
 */
export function applyExhibitInfo(exhibits) {

    // Remember which ids were found, to spot unused entries later
    const usedIds = new Set();

    for (const group of exhibits) {

        // Step 1: Skip anything that is not a real exhibit group
        // (for example a builder that returned null)

        if (!group || !group.userData) {
            continue;
        }

        const id = group.userData.id;

        const info = EXHIBIT_INFO[id];


        // Step 2: No entry means the exhibit keeps the text from
        // its builder. Warn, so the missing text gets written.

        if (!info) {
            console.warn("exhibit-info.js: no entry for exhibit id \"" + id + "\"");
            continue;
        }


        // Step 3: Copy only our fields. Other members' fields
        // stay as they are, because we change userData in place
        // instead of replacing the whole object.

        for (const field of INFO_FIELDS) {
            group.userData[field] = info[field];
        }

        usedIds.add(id);
    }


    // Step 4: Also warn about entries no exhibit used. This
    // usually means an id was mistyped here or renamed in a
    // builder, so the text would silently never appear.

    for (const id of Object.keys(EXHIBIT_INFO)) {

        if (!usedIds.has(id)) {
            console.warn("exhibit-info.js: entry \"" + id + "\" matches no exhibit in the scene");
        }
    }
}
