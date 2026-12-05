import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { SECTIONS, COLORS } from "./config.js";
import { createFramedPlane } from "./gallery.js";

// Change the titles and descriptions to match the images you choose
const TEXTILES = [
    {
        id: "textile-1",
        title: "Carpet with Triple-arch Design",
        description: "Silk, wool and cotton carpet, about 1575-90. The Metropolitan Museum of Art.",
        file: "textile-1.jpg",
        offsetZ: -6
    },
    {
        id: "textile-2",
        title: "Medallion Carpet",
        description: "16th-century carpet of silk, wool and metal thread (detail). The Metropolitan Museum of Art.",
        file: "textile-2.jpg",
        offsetZ: 6
    }
];

export function createTextiles(scene) {
    const section = SECTIONS.textiles;
    const width = 6;
    const height = 8;
    const bottom = 1.5;

    const postMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.darkWood
    });

    return TEXTILES.map(data => {
        const group = new THREE.Group();

        const panel = createFramedPlane(
            width, height, data.file, COLORS.darkWood
        );
        panel.position.y = bottom + height / 2;
        group.add(panel);

        // Two legs holding the frame
        for (const x of [-width / 2, width / 2]) {
            const post = new THREE.Mesh(
                new THREE.BoxGeometry(0.3, bottom, 0.3),
                postMaterial
            );
            post.position.set(x, bottom / 2, 0);
            post.castShadow = true;
            post.receiveShadow = true;
            group.add(post);
        }

        group.position.set(section.x + 8, section.y, section.z + data.offsetZ);
        group.rotation.y = -Math.PI / 2;   // face the centre of the hall
        group.name = data.title;
        group.userData = {
            id: data.id,
            title: data.title,
            description: data.description,
            audioPath: ""
        };

        scene.add(group);
        return group;
    });
}
