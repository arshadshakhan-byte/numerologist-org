import { mkdirSync, writeFileSync } from 'node:fs';

const destination = new URL('../public/life-path-models/', import.meta.url);
const patterns = {
  1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg',
  6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
};
const segments = {
  a: [0, .194, 0], b: [.091, .100, Math.PI / 2], c: [.091, -.100, Math.PI / 2],
  d: [0, -.194, 0], e: [-.091, -.100, Math.PI / 2], f: [-.091, .100, Math.PI / 2], g: [0, 0, 0],
};
const materials = [
  ["Dark bronze", [.15, .074, .043, 1], .65, .4],
  ["Brushed brass", [.85, .53, .22, 1], .7, .33],
  ["Oxidized bronze", [.085, .043, .028, 1], .36, .51],
].map(([name, baseColorFactor, metallicFactor, roughnessFactor]) => ({
  name, pbrMetallicRoughness: { baseColorFactor, metallicFactor, roughnessFactor },
}));

function triangle(vertices, first, second, third) {
  const [ax, ay, az] = second.map((value, index) => value - first[index]);
  const [bx, by, bz] = third.map((value, index) => value - first[index]);
  const cross = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const normal = cross.map(value => value / Math.hypot(...cross));
  for (const point of [first, second, third]) vertices.push(...point, ...normal);
}

function prism(vertices, front, back) {
  for (let edge = 1; edge < front.length - 1; edge++) {
    triangle(vertices, front[0], front[edge], front[edge + 1]);
    triangle(vertices, back[0], back[edge + 1], back[edge]);
  }
  for (let edge = 0; edge < front.length; edge++) {
    const next = (edge + 1) % front.length;
    triangle(vertices, front[next], front[edge], back[edge]);
    triangle(vertices, front[next], back[edge], back[next]);
  }
}

function disk(vertices, sides, radius, center, axis, depth) {
  const edge = position => Array.from({ length: sides }, (_, index) => {
    const angle = index * 2 * Math.PI / sides;
    const u = radius * Math.cos(angle);
    const v = radius * Math.sin(angle);
    return axis === 'y'
      ? [center[0] + u, center[1] + position, center[2] - v]
      : [center[0] + u, center[1] + v, center[2] + position];
  });
  prism(vertices, edge(depth / 2), edge(-depth / 2));
}

function numeral(vertices, digit, offset) {
  const outline = [[-.089, 0], [-.072, -.019], [.072, -.019], [.089, 0], [.072, .019], [-.072, .019]];
  for (const segment of patterns[digit]) {
    const [x, y, rotation] = segments[segment];
    const face = depth => outline.map(([u, v]) => [
      offset + x + u * Math.cos(rotation) - v * Math.sin(rotation),
      .36 + y + u * Math.sin(rotation) + v * Math.cos(rotation),
      depth,
    ]);
    prism(vertices, face(.062), face(.043));
  }
}

function glb(number) {
  const bronze = [], brass = [], dark = [];
  disk(bronze, 48, .30, [0, .022, 0], 'y', .044);
  disk(brass, 48, .29, [0, .047, 0], 'y', .006);
  disk(dark, 48, .277, [0, .055, 0], 'y', .010);
  disk(brass, 64, .304, [0, .36, 0], 'z', .077);
  disk(dark, 64, .288, [0, .36, .040], 'z', .010);
  disk(bronze, 64, .290, [0, .36, -.035], 'z', .012);
  for (let index = 0; index < 9; index++) {
    const angle = (1 / 4 + index / 9) * 2 * Math.PI;
    disk(brass, 8, .008, [.267 * Math.cos(angle), .36 + .267 * Math.sin(angle), .047], 'z', .007);
  }
  const digits = String(number);
  for (const [index, digit] of [...digits].entries()) {
    numeral(brass, digit, (index - (digits.length - 1) / 2) * .212);
  }

  const chunks = [], bufferViews = [], accessors = [];
  let byteLength = 0;
  const primitives = [bronze, brass, dark].map((vertices, material) => {
    const chunk = Buffer.alloc(vertices.length * 4);
    vertices.forEach((value, index) => chunk.writeFloatLE(value, index * 4));
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let vertex = 0; vertex < vertices.length; vertex += 6) {
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], vertices[vertex + axis]);
        max[axis] = Math.max(max[axis], vertices[vertex + axis]);
      }
    }
    const bufferView = bufferViews.length;
    const position = accessors.length;
    const accessor = { bufferView, componentType: 5126, count: vertices.length / 6, type: 'VEC3' };
    bufferViews.push({ buffer: 0, byteLength: chunk.length, byteOffset: byteLength, byteStride: 24, target: 34962 });
    accessors.push({ ...accessor, min, max }, { ...accessor, byteOffset: 12 });
    chunks.push(chunk);
    byteLength += chunk.length;
    return { attributes: { POSITION: position, NORMAL: position + 1 }, material };
  });
  const json = JSON.stringify({
    asset: { version: '2.0', generator: 'Numerologist.org seal generator' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: `Life Path ${number}` }],
    meshes: [{ primitives }], materials, accessors, bufferViews, buffers: [{ byteLength }],
  });
  const jsonChunk = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4));
  const header = Buffer.alloc(20);
  header.write('glTF');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + jsonChunk.length + byteLength, 8);
  header.writeUInt32LE(jsonChunk.length, 12);
  header.write('JSON', 16);
  const binaryHeader = Buffer.alloc(8);
  binaryHeader.writeUInt32LE(byteLength);
  binaryHeader.write('BIN\0', 4);
  return Buffer.concat([header, jsonChunk, binaryHeader, ...chunks]);
}

mkdirSync(destination, { recursive: true });
for (const number of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) {
  writeFileSync(new URL(`${number}.glb`, destination), glb(number));
}
