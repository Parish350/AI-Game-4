import * as THREE from 'three';

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.geo = new THREE.SphereGeometry(0.12, 6, 6);
  }

  emit(position, color = 0xffffff, count = 10, speed = 4, life = 0.55) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.position.copy(position);
      const angle = Math.random() * Math.PI * 2;
      const up = Math.random() * 0.8 + 0.2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      const vel = new THREE.Vector3(
        Math.cos(angle) * spd * 0.7,
        up * spd,
        Math.sin(angle) * spd * 0.7
      );
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life, maxLife: life });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio);
      p.mesh.material.opacity = ratio;
    }
  }
}
