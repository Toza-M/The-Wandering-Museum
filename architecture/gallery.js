import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.117.1/build/three.module.js";

import { DIMENSIONS, COLORS } from "./config.js";

// Download these images into textures/ using exactly these names
const PAINTINGS = [
    {
        id: "mona-lisa",
        title: "Mona Lisa",
        description: "Leonardo da Vinci, early 16th century. Louvre, Paris.",
        file: "mona-lisa.jpg",
        x: -24, width: 5.3, height: 8
    },
    {
        id: "starry-night",
        title: "The Starry Night",
        description: "Vincent van Gogh, 1889. Museum of Modern Art, New York.",
        file: "starry-night.jpg",
        x: 0, width: 10, height: 8
    },
    {
        id: "pearl-earring",
        title: "Girl with a Pearl Earring",
        description: "Johannes Vermeer, about 1665. Mauritshuis, The Hague.",
        file: "pearl-earring.jpg",
        x: 24, width: 6.75, height: 8
    }
];

const textureLoader = new THREE.TextureLoader();

// Shows a grey surface until the image loads (or if it is missing)
export function createImageMaterial(file) {
    const material = new THREE.MeshStandardMaterial({
        color: 0x777777,
        roughness: 0.8,
        metalness: 0
    });

    textureLoader.load(
        "./textures/" + file,
        texture => {
            texture.encoding = THREE.sRGBEncoding;
            texture.anisotropy = 8;
            material.map = texture;
            material.color.set(0xFFFFFF);
            material.needsUpdate = true;
        },
        undefined,
        () => console.warn("Missing texture: textures/" + file)
    );

    return material;
}

// A textured plane with four frame bars. It faces +Z.
export function createFramedPlane(width, height, file, frameColor) {
    const group = new THREE.Group();
    const border = 0.4;
    const depth = 0.4;

    const canvas = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        createImageMaterial(file)
    );
    canvas.position.z = 0.05;
    canvas.receiveShadow = true;
    group.add(canvas);

    const frameMaterial = new THREE.MeshPhongMaterial({
        color: frameColor,
        specular: 0x555555,
        shininess: 60
    });

    function addBar(w, h, x, y) {
        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, depth),
            frameMaterial
        );
        bar.position.set(x, y, 0);
        bar.castShadow = true;
        bar.receiveShadow = true;
        group.add(bar);
    }

    const outerWidth = width + border * 2;
    addBar(outerWidth, border, 0, height / 2 + border / 2);
    addBar(outerWidth, border, 0, -height / 2 - border / 2);
    addBar(border, height, -width / 2 - border / 2, 0);
    addBar(border, height, width / 2 + border / 2, 0);

    return group;
}

// Title plate. MeshBasicMaterial ignores lights, so it stays readable.
function createPlaque(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 96;

    const context = canvas.getContext("2d");
    context.fillStyle = "#594638";
    context.fillRect(0, 0, 512, 96);
    context.fillStyle = "#E8DCC5";
    context.font = "bold 34px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, 256, 48);

    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;

    return new THREE.Mesh(
        new THREE.PlaneGeometry(5, 0.94),
        new THREE.MeshBasicMaterial({ map: texture })
    );
}

export function createGallery(scene) {
    // Just in front of the back wall and its gold strips
    const wallZ = -DIMENSIONS.depth / 2 + 0.4;
    const centerY = 7.5;

    return PAINTINGS.map(data => {
        const painting = createFramedPlane(
            data.width, data.height, data.file, COLORS.gold
        );

        const plaque = createPlaque(data.title);
        plaque.position.set(0, -data.height / 2 - 1.3, 0.05);
        painting.add(plaque);

        painting.position.set(data.x, centerY, wallZ);
        painting.name = data.title;
        painting.userData = {
            id: data.id,
            title: data.title,
            description: data.description,
            audioPath: ""
        };

        scene.add(painting);
        return painting;
    });
}
