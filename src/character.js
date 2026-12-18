import * as THREE from 'three';

export class AdventureCharacter {
  constructor() {
    this.group = new THREE.Group();
    this.animTime = 0;

    // Materials
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcfa3, roughness: 0.65 });
    const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.55 });
    const hoodTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });

    // Body pivot for squash & stretch
    this.bodyPivot = new THREE.Group();
    this.group.add(this.bodyPivot);

    // Torso (Hoodie)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.78, 0.46), hoodieMat);
    torso.position.y = 0.95;
    torso.castShadow = true;
    this.bodyPivot.add(torso);

    // Hoodie pocket / trim
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.06), hoodTrimMat);
    pocket.position.set(0, 0.76, 0.24);
    this.bodyPivot.add(pocket);

    // Backpack
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.28), packMat);
    backpack.position.set(0, 0.98, -0.34);
    backpack.castShadow = true;
    this.bodyPivot.add(backpack);

    const packStrapL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.5), hoodTrimMat);
    packStrapL.position.set(-0.22, 1.0, -0.05);
    this.bodyPivot.add(packStrapL);

    const packStrapR = packStrapL.clone();
    packStrapR.position.x = 0.22;
    this.bodyPivot.add(packStrapR);

    // Head
    this.head = new THREE.Group();
    this.head.position.set(0, 1.62, 0);
    this.bodyPivot.add(this.head);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 18), skinMat);
    headMesh.castShadow = true;
    this.head.add(headMesh);

    // Hair / Cap-like tuft
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
    hair.position.y = 0.04;
    hair.rotation.x = -0.18;
    this.head.add(hair);

    // Expressive large cartoon eyes
    this.leftEye = new THREE.Group();
    this.leftEye.position.set(-0.14, 0.04, 0.33);
    const eyeWhiteL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), eyeWhiteMat);
    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), pupilMat);
    pupilL.position.z = 0.07;
    this.leftEye.add(eyeWhiteL, pupilL);
    this.head.add(this.leftEye);

    this.rightEye = this.leftEye.clone();
    this.rightEye.position.x = 0.14;
    this.head.add(this.rightEye);

    // Arms
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.46, 1.24, 0);
    const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.2), hoodieMat);
    armMeshL.position.y = -0.22;
    armMeshL.castShadow = true;
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
    handL.position.y = -0.52;
    this.leftArm.add(armMeshL, handL);
    this.bodyPivot.add(this.leftArm);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.46, 1.24, 0);
    const armMeshR = armMeshL.clone();
    const handR = handL.clone();
    this.rightArm.add(armMeshR, handR);
    this.bodyPivot.add(this.rightArm);

    // Legs & Trainers
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.2, 0.56, 0);
    const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.24), pantsMat);
    legMeshL.position.y = -0.22;
    legMeshL.castShadow = true;
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.36), shoeMat);
    shoeL.position.set(0, -0.46, 0.05);
    shoeL.castShadow = true;
    const soleL = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.05, 0.37), soleMat);
    soleL.position.set(0, -0.53, 0.05);
    this.leftLeg.add(legMeshL, shoeL, soleL);
    this.bodyPivot.add(this.leftLeg);

    this.rightLeg = this.leftLeg.clone();
    this.rightLeg.position.x = 0.2;
    this.bodyPivot.add(this.rightLeg);
  }

  update(dt, speedRatio, isGrounded, velocityY) {
    this.animTime += dt * (4 + speedRatio * 9);

    if (!isGrounded) {
      // Jumping / Falling pose
      const upFactor = THREE.MathUtils.clamp(velocityY / 12, -1, 1);
      this.leftArm.rotation.x = -Math.PI * 0.65 - upFactor * 0.3;
      this.rightArm.rotation.x = -Math.PI * 0.65 - upFactor * 0.3;
      this.leftLeg.rotation.x = 0.35;
      this.rightLeg.rotation.x = -0.35;
      this.bodyPivot.scale.set(0.94, 1.08, 0.94);
    } else if (speedRatio > 0.08) {
      // Running animation
      const swing = Math.sin(this.animTime) * 0.75 * speedRatio;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.85;
      this.rightArm.rotation.x = swing * 0.85;
      this.bodyPivot.position.y = Math.abs(Math.sin(this.animTime)) * 0.08 * speedRatio;
      this.bodyPivot.scale.set(1, 1, 1);
    } else {
      // Idle breathing
      const breath = Math.sin(this.animTime * 0.6) * 0.03;
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, 0.2);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, 0.2);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0, 0.2);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, 0, 0.2);
      this.bodyPivot.position.y = breath;
      this.bodyPivot.scale.set(1, 1 + breath * 0.5, 1);
    }

    // Subtle eye blink
    const blink = Math.sin(this.animTime * 0.4) > 0.98 ? 0.15 : 1;
    this.leftEye.scale.y = blink;
    this.rightEye.scale.y = blink;
  }
}
