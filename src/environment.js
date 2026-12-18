import * as THREE from 'three';

const LEVEL_THEMES = [
  {
    name: 'Emerald Floating Isles',
    sky: 0x60a5fa,
    fog: 0x93c5fd,
    islandTop: 0x22c55e,
    islandBottom: 0x78350f,
  },
  {
    name: 'Sunset Crystal Canyon',
    sky: 0xfb923c,
    fog: 0xfdba74,
    islandTop: 0x10b981,
    islandBottom: 0x7c2d12,
  },
  {
    name: 'Starlight Sky Citadel',
    sky: 0x312e81,
    fog: 0x4338ca,
    islandTop: 0x38bdf8,
    islandBottom: 0x1e1b4b,
  },
];

export class FantasyEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.clouds = [];
    this.waterfalls = [];
    this.scene.add(this.group);
    this.applyTheme(0);
    this.buildScenery();
  }

  applyTheme(levelIndex) {
    const theme = LEVEL_THEMES[levelIndex % LEVEL_THEMES.length];
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.FogExp2(theme.fog, 0.0085);
    return theme.name;
  }

  buildScenery() {
    // Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      transparent: true,
      opacity: 0.9,
    });

    for (let i = 0; i < 18; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + Math.floor(Math.random() * 3);
      for (let j = 0; j < puffs; j++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(2 + Math.random() * 2.2, 10, 10),
          cloudMat
        );
        puff.position.set((j - puffs / 2) * 2.4, Math.random() * 0.8, Math.random() * 1.2);
        cloud.add(puff);
      }
      cloud.position.set(
        (Math.random() - 0.5) * 140,
        14 + Math.random() * 18,
        -Math.random() * 160 + 20
      );
      cloud.userData.speed = 0.6 + Math.random() * 0.8;
      this.clouds.push(cloud);
      this.group.add(cloud);
    }

    // Distant Floating Islands with Waterfalls & Trees
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const waterMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
    });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });

    const islandPositions = [
      [-28, -4, -25],
      [30, 2, -45],
      [-35, 6, -75],
      [32, -6, -105],
      [-26, 4, -135],
    ];

    islandPositions.forEach(([x, y, z], idx) => {
      const island = new THREE.Group();
      island.position.set(x, y, z);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(8, 7, 2.2, 9), grassMat);
      const bottom = new THREE.Mesh(new THREE.ConeGeometry(7, 10, 9), rockMat);
      bottom.rotation.x = Math.PI;
      bottom.position.y = -6;
      island.add(top, bottom);

      // Trees
      for (let t = 0; t < 2; t++) {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.2, 6), trunkMat);
        trunk.position.y = 2;
        const crown = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 7), leafMat);
        crown.position.y = 4.2;
        tree.add(trunk, crown);
        tree.position.set((t === 0 ? -2.5 : 2.5), 0, (t === 0 ? 1.5 : -1.5));
        island.add(tree);
      }

      // Waterfall on alternating islands
      if (idx % 2 === 0) {
        const wf = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 22), waterMat);
        wf.position.set(0, -10, 6.8);
        island.add(wf);
        this.waterfalls.push(wf);
      }

      this.group.add(island);
    });
  }

  update(dt, time) {
    for (const cloud of this.clouds) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 80) cloud.position.x = -80;
    }
    for (const wf of this.waterfalls) {
      wf.material.opacity = 0.65 + Math.sin(time * 5) * 0.15;
    }
  }
}
