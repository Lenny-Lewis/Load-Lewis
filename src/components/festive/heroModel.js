// Which 3D model stands in for the hero robot during the festive season.
// Switch between them by changing ACTIVE. `fill` sets how big the model is
// drawn, as a share of the frame's height: the head stays near the top, and
// above 1 the legs run off the bottom, as the robot's do. `hide` lists
// material names whose parts are left out. `raise` moves it up the frame, as a
// share of the frame's height (0.1 = a tenth of the way up). `turn` (radians)
// rotates a model that was not modelled facing the camera.
// `crown` is how far the model's highest point sits in front of its middle (behind,
// if negative), as a share of its height; it keeps the head exactly level with the headline.
// Both files are in public/santa/,
// each with a licence note beside it. Both are CC BY, which asks for the
// credit shown under the model.
const MODELS = {
  santa: {
    url: "/santa/santa.glb",
    label: "Santa",
    fill: 1.25,
    raise: 0,
    hide: [],
    author: "DobleU",
    modelUrl: "https://sketchfab.com/3d-models/bc1abd353b614173af16f6a4a2b6ab1a",
  },
  treeman: {
    url: "/santa/treeman.glb",
    label: "Xmas Treeman",
    fill: 1.25,
    raise: 0.08,
    // The platform it stands on: rings, a copper prop and a hologram shield.
    hide: [/interloper_rings/, /xenint_copper/, /platform_shield/],
    author: "rendysix",
    modelUrl: "https://sketchfab.com/3d-models/titan-xmas-treeman-cdb0985f780144e2aebb83510f0e22e3",
  },
  // Plain glTF (textures resized to 1024px) in public/santa/lowpoly/.
  // TODO: author and source page unknown; the credit line stays hidden until filled in.
  lowpoly: {
    url: "/santa/lowpoly/santa-lowpoly.gltf",
    label: "Santa Claus Low Poly",
    fill: 1.25,
    raise: 0,
    // Modelled facing away from the camera (his belly is towards -Z): turn him round.
    turn: Math.PI,
    crown: -0.043,
    hide: [],
    author: null,
    modelUrl: null,
  },
};

const ACTIVE = "lowpoly";

export const HERO_MODEL = {
  ...MODELS[ACTIVE],
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
};
