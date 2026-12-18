import * as THREE from 'three';

export const LEVELS = [
  // Level 1: Wide, forgiving platforms, gentle introduction
  {
    name: 'Emerald Floating Isles',
    platforms: [
      { type: 'grass', x: 0, y: 0, z: 0, w: 6, h: 1, d: 8 },
      { type: 'grass', x: 0, y: 0.4, z: -10, w: 5, h: 1, d: 6 },
      { type: 'stone', x: -2, y: 1.0, z: -18, w: 4.5, h: 1, d: 5 },
      { type: 'bounce', x: 1.5, y: 1.2, z: -25, w: 3.5, h: 0.8, d: 3.5 },
      { type: 'grass', x: 0, y: 4.2, z: -34, w: 5.5, h: 1, d: 7, checkpoint: true },
      { type: 'moving', x: 0, y: 4.2, z: -43, w: 4, h: 0.9, d: 4, axis: 'x', range: 3.5, speed: 1.4 },
      { type: 'floating', x: 0, y: 4.6, z: -52, w: 4, h: 0.9, d: 4 },
      { type: 'grass', x: 0, y: 5.0, z: -62, w: 6, h: 1, d: 8, finish: true },
    ],
    hazards: [
      { type: 'spikes', x: 0, y: 4.7, z: -33 },
    ],
  },
  // Level 2: Narrower platforms, disappearing platforms, swinging hazards
  {
    name: 'Sunset Crystal Canyon',
    platforms: [
      { type: 'stone', x: 0, y: 0, z: 0, w: 5, h: 1, d: 7 },
      { type: 'floating', x: -2.2, y: 0.8, z: -9, w: 3.4, h: 0.8, d: 3.8 },
      { type: 'disappearing', x: 2.0, y: 1.4, z: -17, w: 3.4, h: 0.8, d: 3.6 },
      { type: 'moving', x: 0, y: 1.8, z: -26, w: 3.6, h: 0.8, d: 3.6, axis: 'x', range: 4.2, speed: 1.9 },
      { type: 'stone', x: 0, y: 2.2, z: -36, w: 5, h: 1, d: 6, checkpoint: true },
      { type: 'bounce', x: 0, y: 2.4, z: -44, w: 3.2, h: 0.8, d: 3.2 },
      { type: 'disappearing', x: -1.8, y: 5.6, z: -53, w: 3.2, h: 0.8, d: 3.4 },
      { type: 'moving', x: 1.5, y: 6.0, z: -62, w: 3.4, h: 0.8, d: 3.4, axis: 'y', range: 1.8, speed: 2.0 },
      { type: 'grass', x: 0, y: 6.5, z: -72, w: 5.5, h: 1, d: 7, finish: true },
    ],
    hazards: [
      { type: 'swing', x: 0, y: 5.2, z: -36, length: 3.2, speed: 2.2 },
      { type: 'spikes', x: 1.2, y: 2.7, z: -34.5 },
    ],
  },
  // Level 3: Challenging sky citadel
  {
    name: 'Starlight Sky Citadel',
    platforms: [
      { type: 'stone', x: 0, y: 0, z: 0, w: 4.5, h: 1, d: 6 },
      { type: 'disappearing', x: -2.4, y: 0.8, z: -8.5, w: 3.0, h: 0.8, d: 3.2 },
      { type: 'moving', x: 2.0, y: 1.5, z: -17, w: 3.0, h: 0.8, d: 3.2, axis: 'x', range: 4.5, speed: 2.3 },
      { type: 'bounce', x: 0, y: 1.8, z: -26, w: 2.8, h: 0.8, d: 2.8 },
      { type: 'floating', x: 0, y: 5.2, z: -35, w: 4.5, h: 1, d: 5.5, checkpoint: true },
      { type: 'disappearing', x: 2.2, y: 5.8, z: -44, w: 2.8, h: 0.8, d: 3.0 },
      { type: 'disappearing', x: -2.2, y: 6.4, z: -52, w: 2.8, h: 0.8, d: 3.0 },
      { type: 'moving', x: 0, y: 6.8, z: -61, w: 3.0, h: 0.8, d: 3.2, axis: 'x', range: 4.8, speed: 2.6 },
      { type: 'stone', x: 0, y: 7.2, z: -72, w: 5.5, h: 1, d: 7, finish: true },
    ],
    hazards: [
      { type: 'swing', x: 0, y: 8.2, z: -35, length: 3.2, speed: 2.6 },
      { type: 'spikes', x: -1.2, y: 5.7, z: -34 },
      { type: 'spikes', x: 1.2, y: 7.7, z: -70 },
    ],
  },
];

export class LevelManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.platforms = [];
    this.collectibles = [];
    this.hazards = [];
    this.checkpoints = [];
    this.finishPortal = null;
  }

  clear() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.platforms = [];
    this.collectibles = [];
    this.hazards = [];
    this.checkpoints = [];
    this.finishPortal = null;
  }

  loadLevel(index) {
    this.clear();
    const data = LEVELS[index % LEVELS.length];

    const grassTopMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });
    const dirtMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const floatMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 });
    const movingMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.45 });
    const bounceMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const disappearMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.92,
      roughness: 0.4,
    });

    const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.4,
      metalness: 0.7,
      roughness: 0.2,
    });

    const crystalGeo = new THREE.OctahedronGeometry(0.48, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.6,
      roughness: 0.15,
    });

    data.platforms.forEach((p, idx) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(p.x, p.y, p.z);

      let mesh;
      if (p.type === 'grass') {
        const top = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h * 0.35, p.d), grassTopMat);
        top.position.y = p.h * 0.325;
        top.receiveShadow = true;
        const base = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.96, p.h * 0.65, p.d * 0.96), dirtMat);
        base.position.y = -p.h * 0.175;
        base.receiveShadow = true;
        pGroup.add(top, base);
      } else {
        const matMap = {
          stone: stoneMat,
          floating: floatMat,
          moving: movingMat,
          bounce: bounceMat,
          disappearing: disappearMat.clone(),
        };
        mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), matMap[p.type] || stoneMat);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        pGroup.add(mesh);
      }

      this.group.add(pGroup);

      const platObj = {
        ...p,
        mesh: pGroup,
        baseX: p.x,
        baseY: p.y,
        baseZ: p.z,
        dx: 0,
        dy: 0,
        vanishTimer: -1,
        respawnTimer: -1,
        active: true,
      };
      this.platforms.push(platObj);

      // Add coins or crystals above platforms (skip start)
      if (idx > 0 && !p.finish) {
        const isCrystal = idx % 3 === 0;
        const item = new THREE.Mesh(isCrystal ? crystalGeo : coinGeo, isCrystal ? crystalMat : coinMat);
        if (!isCrystal) item.rotation.x = Math.PI / 2;
        item.position.set(p.x, p.y + p.h / 2 + 1.1, p.z);
        this.group.add(item);
        this.collectibles.push({
          mesh: item,
          isCrystal,
          collected: false,
          baseY: item.position.y,
        });
      }

      // Checkpoint flag
      if (p.checkpoint) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
        );
        pole.position.set(p.x - p.w * 0.35, p.y + p.h / 2 + 1.3, p.z);
        const flag = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.55, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.3 })
        );
        flag.position.set(0.45, 0.9, 0);
        pole.add(flag);
        this.group.add(pole);
        this.checkpoints.push({
          pos: new THREE.Vector3(p.x, p.y + p.h / 2 + 0.5, p.z),
          flagMat: flag.material,
          activated: false,
        });
      }

      // Finish portal
      if (p.finish) {
        const portal = new THREE.Mesh(
          new THREE.TorusGeometry(1.6, 0.22, 12, 28),
          new THREE.MeshStandardMaterial({
            color: 0x4ade80,
            emissive: 0x22c55e,
            emissiveIntensity: 0.8,
          })
        );
        portal.position.set(p.x, p.y + p.h / 2 + 1.8, p.z);
        this.group.add(portal);
        this.finishPortal = portal;
      }
    });

    // Hazards
    const spikeGeo = new THREE.ConeGeometry(0.35, 0.9, 6);
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });

    (data.hazards || []).forEach((h) => {
      if (h.type === 'spikes') {
        const spike = new THREE.Mesh(spikeGeo, spikeMat);
        spike.position.set(h.x, h.y + 0.45, h.z);
        this.group.add(spike);
        this.hazards.push({ type: 'spikes', mesh: spike, pos: spike.position, radius: 0.65 });
      } else if (h.type === 'swing') {
        const pivot = new THREE.Group();
        pivot.position.set(h.x, h.y, h.z);
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, h.length, 6),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
        );
        rod.position.y = -h.length / 2;
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 12, 12),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.3 })
        );
        ball.position.y = -h.length;
        pivot.add(rod, ball);
        this.group.add(pivot);
        this.hazards.push({
          type: 'swing',
          pivot,
          ball,
          speed: h.speed,
          radius: 0.75,
        });
      }
    });

    return {
      name: data.name,
      finishZ: data.platforms[data.platforms.length - 1].z,
    };
  }

  update(dt, time) {
    // Moving & disappearing platforms
    for (const p of this.platforms) {
      p.dx = 0;
      p.dy = 0;
      if (p.type === 'moving') {
        const offset = Math.sin(time * p.speed) * p.range;
        if (p.axis === 'x') {
          const newX = p.baseX + offset;
          p.dx = newX - p.mesh.position.x;
          p.mesh.position.x = newX;
        } else {
          const newY = p.baseY + offset;
          p.dy = newY - p.mesh.position.y;
          p.mesh.position.y = newY;
        }
      } else if (p.type === 'disappearing') {
        if (p.vanishTimer > 0) {
          p.vanishTimer -= dt;
          p.mesh.children[0].material.opacity = Math.max(0.2, p.vanishTimer / 1.1);
          if (p.vanishTimer <= 0) {
            p.active = false;
            p.mesh.visible = false;
            p.respawnTimer = 2.8;
          }
        } else if (!p.active && p.respawnTimer > 0) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.active = true;
            p.mesh.visible = true;
            p.mesh.children[0].material.opacity = 0.92;
            p.vanishTimer = -1;
          }
        }
      }
    }

    // Collectibles spin & bob
    for (const c of this.collectibles) {
      if (c.collected) continue;
      c.mesh.rotation.z += dt * 2.5;
      c.mesh.rotation.y += dt * 2.0;
      c.mesh.position.y = c.baseY + Math.sin(time * 3 + c.baseY) * 0.18;
    }

    // Swinging hazards
    for (const h of this.hazards) {
      if (h.type === 'swing') {
        h.pivot.rotation.z = Math.sin(time * h.speed) * 1.15;
      }
    }

    // Finish portal spin
    if (this.finishPortal) {
      this.finishPortal.rotation.z += dt * 1.8;
    }
  }
}
