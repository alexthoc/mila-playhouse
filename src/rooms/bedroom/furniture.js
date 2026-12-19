// The bedroom's furniture you can't use (yet): rug, bed, bedside table, bookshelf, wall art, bean bag, plant, toy box.
// When one of these becomes something she can use, move it to its own file in src/objects/.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex, heartPath, starPath } from '../../core/helpers.js';
import { addObstacle } from '../../nav/nav.js';
import { ROOM } from './shell.js';

export function buildFurniture(room) {
  // Rug
  const rugTex = canvasTex([512, 512], (g, w, h) => {
    const cx = w / 2;
    const rings = ['#ffb6d3', '#fff3f8', '#c9b2ff', '#fff3f8', '#ffb6d3', '#ffe08a'];
    rings.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath(); g.arc(cx, cx, cx - i * 40, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = '#fff3f8';
    starPath(g, cx, cx, 40);
  });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 64), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.35, 0.012, 0.45);
  rug.receiveShadow = true;
  room.add(rug);

  // Bed (head against back wall)
  const bed = new THREE.Group();
  const frameCol = '#ffffff';
  const bedBase = rbox(1.45, 0.32, 2.25, 0.08, frameCol); bedBase.position.set(0, 0.26, 0);
  const legs = [[-0.62, -1.02], [0.62, -1.02], [-0.62, 1.02], [0.62, 1.02]].map(([x, z]) => {
    const l = rbox(0.12, 0.14, 0.12, 0.03, '#f1d7b8'); l.position.set(x, 0.07, z); return l;
  });
  const mattress = rbox(1.36, 0.2, 2.14, 0.08, '#fdfbff'); mattress.position.set(0, 0.5, 0.02);
  const duvetTex = canvasTex([256, 256], (g, w, h) => {
    g.fillStyle = '#ff9fc6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd1e4';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) heartPath(g, x * 64 + 32 + (y % 2 ? 16 : -16), y * 64 + 18, 26);
  }, [2, 2]);
  const duvet = rbox(1.48, 0.14, 1.5, 0.07, new THREE.MeshStandardMaterial({ map: duvetTex, roughness: 0.9 }));
  duvet.position.set(0, 0.6, 0.38);
  const fold = rbox(1.5, 0.12, 0.26, 0.06, '#fff0f6'); fold.position.set(0, 0.64, -0.3);
  const pillow = rbox(0.95, 0.16, 0.42, 0.08, '#ffffff'); pillow.position.set(0, 0.67, -0.75); pillow.rotation.x = -0.15;
  const headboard = new THREE.Group();
  const hbShape = new THREE.Shape();
  hbShape.moveTo(-0.74, 0);
  hbShape.lineTo(-0.74, 0.8);
  hbShape.quadraticCurveTo(-0.74, 1.2, -0.35, 1.2);
  hbShape.quadraticCurveTo(0, 1.45, 0.35, 1.2);
  hbShape.quadraticCurveTo(0.74, 1.2, 0.74, 0.8);
  hbShape.lineTo(0.74, 0);
  const hb = mesh(new THREE.ExtrudeGeometry(hbShape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4 }), '#d9c2ff');
  hb.position.set(0, 0.1, -1.16);
  headboard.add(hb);
  const teddy = new THREE.Group();
  const fur = mat('#c98f5d');
  const tBody = mesh(new THREE.SphereGeometry(0.13, 20, 16), fur); tBody.scale.set(1, 1.1, 0.9); tBody.position.y = 0.13;
  const tHead = mesh(new THREE.SphereGeometry(0.1, 20, 16), fur); tHead.position.y = 0.32;
  const tEarL = mesh(new THREE.SphereGeometry(0.04, 12, 10), fur); tEarL.position.set(-0.075, 0.4, 0);
  const tEarR = tEarL.clone(); tEarR.position.x = 0.075;
  const tSnout = mesh(new THREE.SphereGeometry(0.045, 12, 10), '#f1d3b0'); tSnout.position.set(0, 0.3, 0.085);
  const tNose = mesh(new THREE.SphereGeometry(0.016, 8, 8), '#3b2a22'); tNose.position.set(0, 0.315, 0.128);
  const tEyeL = mesh(new THREE.SphereGeometry(0.013, 8, 8), '#2b1d17'); tEyeL.position.set(-0.04, 0.345, 0.085);
  const tEyeR = tEyeL.clone(); tEyeR.position.x = 0.04;
  const bow = mesh(new THREE.TorusGeometry(0.035, 0.015, 8, 16), '#5ac8fa'); bow.position.set(0, 0.235, 0.07);
  teddy.add(tBody, tHead, tEarL, tEarR, tSnout, tNose, tEyeL, tEyeR, bow);
  teddy.position.set(0.3, 0.68, -0.5);
  teddy.rotation.y = -0.5;
  bed.add(bedBase, ...legs, mattress, duvet, fold, pillow, headboard, teddy);
  bed.position.set(1.85, 0, -1.82);
  room.add(bed);

  // Bedside table + lamp
  const side = new THREE.Group();
  const sBody = rbox(0.6, 0.6, 0.5, 0.06, '#ffffff'); sBody.position.y = 0.32;
  const sDrawer = rbox(0.5, 0.2, 0.04, 0.03, '#ffe7a8'); sDrawer.position.set(0, 0.38, 0.26);
  const sKnob = mesh(new THREE.SphereGeometry(0.03, 12, 10), '#ff9ec4'); sKnob.position.set(0, 0.38, 0.29);
  const lampBase = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 20), '#9fd8ff'); lampBase.position.y = 0.73;
  const lampShade = mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.22, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffcf7a', emissiveIntensity: 0.9, side: THREE.DoubleSide }));
  lampShade.position.y = 0.92;
  lampShade.castShadow = false;
  side.add(sBody, sDrawer, sKnob, lampBase, lampShade);
  side.position.set(0.68, 0, -2.62);
  room.add(side);
  const lampLight = new THREE.PointLight('#ffc978', 1.6, 4.5, 1.6);
  lampLight.position.set(0.68, 0.95, -2.5);
  room.add(lampLight);

  // Bookshelf against back wall left of window? keep it in the back-left corner on the left wall
  const shelf = new THREE.Group();
  const shBody = rbox(0.42, 1.3, 0.9, 0.05, '#fff6e8'); shBody.position.y = 0.65;
  shelf.add(shBody);
  const bookCols = ['#ff7aa8', '#5ac8fa', '#ffd23f', '#9b7bff', '#5ed39a', '#ff9f43'];
  for (let row = 0; row < 3; row++) {
    const board = rbox(0.44, 0.04, 0.86, 0.015, '#f2dcc0'); board.position.set(0.02, 0.18 + row * 0.4, 0); shelf.add(board);
    let z = -0.36;
    let k = row * 2;
    while (z < 0.3) {
      const w = 0.06 + ((k * 7) % 4) * 0.015;
      const h = 0.24 + ((k * 5) % 3) * 0.04;
      const b = rbox(0.28, h, w, 0.012, bookCols[k % bookCols.length]);
      b.position.set(0.06, 0.2 + row * 0.4 + h / 2, z + w / 2);
      if (k % 5 === 4) b.rotation.x = 0.18;
      shelf.add(b);
      z += w + 0.012; k++;
    }
  }
  shelf.position.set(-2.78, 0, -2.35);
  room.add(shelf);

  // Wall art above the bed: rainbow & star frames
  function framedArt(draw) {
    const g = new THREE.Group();
    const t = canvasTex([256, 256], draw);
    const fr = rbox(0.62, 0.62, 0.05, 0.03, '#ffffff');
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    pic.position.z = 0.03;
    g.add(fr, pic);
    return g;
  }
  const rainbowArt = framedArt((g, w, h) => {
    g.fillStyle = '#e8f6ff'; g.fillRect(0, 0, w, h);
    ['#ff6b8b', '#ffa64d', '#ffe066', '#7ddc8a', '#62b6ff', '#a98bff'].forEach((c, i) => {
      g.strokeStyle = c; g.lineWidth = 16;
      g.beginPath(); g.arc(w / 2, h * 0.72, 100 - i * 16, Math.PI, 0); g.stroke();
    });
    g.fillStyle = '#ffffff';
    [[50, 190, 26], [80, 196, 22], [176, 190, 26], [206, 196, 22]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
  });
  rainbowArt.position.set(1.45, 2.15, -ROOM + 0.03);
  const starArt = framedArt((g, w, h) => {
    g.fillStyle = '#3d3a7a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffe066'; starPath(g, w / 2, h / 2, 70);
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 20; i++) { g.beginPath(); g.arc((i * 97) % w, (i * 53) % h, 2 + (i % 3), 0, Math.PI * 2); g.fill(); }
  });
  starArt.scale.setScalar(0.72);
  starArt.position.set(2.3, 2.3, -ROOM + 0.03);
  room.add(rainbowArt, starArt);

  // Bean bag in the front-right
  const bean = mesh(new THREE.SphereGeometry(0.42, 32, 24), '#7fd3ff');
  bean.scale.set(1, 0.62, 1);
  bean.position.set(2.15, 0.26, 1.85);
  const beanDent = mesh(new THREE.SphereGeometry(0.3, 24, 16), '#9fdfff');
  beanDent.scale.set(1, 0.4, 1);
  beanDent.position.set(2.1, 0.47, 1.92);
  room.add(bean, beanDent);

  // Plant
  const plant = new THREE.Group();
  const pot = mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 24), '#ff9f7a'); pot.position.y = 0.15;
  plant.add(pot);
  for (let i = 0; i < 7; i++) {
    const leaf = mesh(new THREE.SphereGeometry(0.11, 14, 10), i % 2 ? '#5ecb7a' : '#47b867');
    leaf.scale.set(0.6, 1.4, 0.35);
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.1, 0.45 + (i % 3) * 0.05, Math.sin(a) * 0.1);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    plant.add(leaf);
  }
  plant.position.set(-2.6, 0, 2.55);
  room.add(plant);

  // Toy box near the front-left
  const toy = new THREE.Group();
  const tb = rbox(0.75, 0.42, 0.5, 0.06, '#ffd23f'); tb.position.y = 0.21;
  const tbLid = rbox(0.8, 0.08, 0.55, 0.04, '#ffb800'); tbLid.position.y = 0.45;
  const ball = mesh(new THREE.SphereGeometry(0.12, 20, 16), '#ff6b8b'); ball.position.set(0.55, 0.12, 0.2);
  const block1 = rbox(0.16, 0.16, 0.16, 0.03, '#5ac8fa'); block1.position.set(-0.55, 0.08, 0.15); block1.rotation.y = 0.4;
  const block2 = rbox(0.16, 0.16, 0.16, 0.03, '#9b7bff'); block2.position.set(-0.5, 0.24, 0.12); block2.rotation.y = -0.3;
  toy.add(tb, tbLid, ball, block1, block2);
  toy.position.set(-2.4, 0, 1.55);
  toy.rotation.y = Math.PI / 2;
  room.add(toy);

  // floor footprints for walking around things: [minX, maxX, minZ, maxZ]
  addObstacle([1.1, 2.6, -3.0, -0.68]);      // bed
  addObstacle([0.36, 1.0, -3.0, -2.35]);     // bedside table
  addObstacle([-3.0, -2.55, -2.82, -1.88]);  // bookshelf
  addObstacle([-2.72, -2.05, 0.88, 2.22]);   // toy box + toys
  addObstacle([-2.82, -2.38, 2.33, 2.77]);   // plant
  addObstacle([1.72, 2.58, 1.42, 2.28]);     // bean bag
}
