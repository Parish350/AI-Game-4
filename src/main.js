import * as THREE from 'three';
import { AdventureCharacter } from './character.js';
import { FantasyEnvironment } from './environment.js';
import { LevelManager, LEVELS } from './levels.js';
import { ParticleSystem } from './particles.js';
import { GestureController } from './gestures.js';

// DOM Elements
const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const startScreen = document.getElementById('start-screen');
const calScreen = document.getElementById('calibration-screen');
const pauseScreen = document.getElementById('pause-screen');
const victoryScreen = document.getElementById('victory-screen');

const hudScore = document.getElementById('hud-score');
const hudCoins = document.getElementById('hud-coins');
const hudLevel = document.getElementById('hud-level');
const hudLevelName = document.getElementById('hud-level-name');
const hudProgressPct = document.getElementById('hud-progress-pct');
const hudProgressFill = document.getElementById('hud-progress-fill');
const gestureBadge = document.getElementById('gesture-badge');
const gestureStatusText = document.getElementById('gesture-status-text');
const toastBanner = document.getElementById('toast-banner');

const calStatus = document.getElementById('cal-status');
const calProgress = document.getElementById('cal-progress');

const sensitivitySlider = document.getElementById('sensitivity-slider');
const sensitivityVal = document.getElementById('sensitivity-val');
const pauseSensitivitySlider = document.getElementById('pause-sensitivity-slider');
const pauseSensitivityVal = document.getElementById('pause-sensitivity-val');

// Three.js Setup
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);

// Lights
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.85);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.25);
dirLight.position.set(16, 28, 18);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 120;
const d = 35;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

// Game Systems
const env = new FantasyEnvironment(scene);
const levelMgr = new LevelManager(scene);
const particles = new ParticleSystem(scene);
const player = new AdventureCharacter();
scene.add(player.group);

const gestureCtrl = new GestureController(
  document.getElementById('webcam-video'),
  document.getElementById('webcam-overlay')
);

// Game State
let gameMode = 'MENU'; // MENU | CALIBRATING | PLAYING | PAUSED | VICTORY
let useWebcam = false;
let currentLevel = 0;
let score = 0;
let coins = 0;
let finishZ = -60;

const playerPos = new THREE.Vector3(0, 1.2, 0);
const playerVel = new THREE.Vector3(0, 0, 0);
const checkpointPos = new THREE.Vector3(0, 1.2, 0);
let isGrounded = false;
let wasGrounded = false;

// Keyboard fallback state
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyP' && (gameMode === 'PLAYING' || gameMode === 'PAUSED')) {
    togglePause();
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

function showToast(msg, duration = 2000) {
  toastBanner.textContent = msg;
  toastBanner.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toastBanner.classList.add('hidden'), duration);
}

function loadLevel(idx) {
  currentLevel = idx;
  const info = levelMgr.loadLevel(idx);
  const themeName = env.applyTheme(idx);
  finishZ = info.finishZ;

  checkpointPos.set(0, 1.5, 0);
  respawnPlayer();

  hudLevel.textContent = `${idx + 1} / ${LEVELS.length}`;
  hudLevelName.textContent = themeName;
  updateHUD();
}

function respawnPlayer() {
  playerPos.copy(checkpointPos);
  playerVel.set(0, 0, 0);
  player.group.position.copy(playerPos);
  particles.emit(playerPos, 0x38bdf8, 14, 5, 0.6);
}

function updateHUD() {
  hudScore.textContent = Math.floor(score);
  hudCoins.textContent = coins;
  const pct = THREE.MathUtils.clamp(( -playerPos.z / Math.abs(finishZ)) * 100, 0, 100);
  hudProgressPct.textContent = `${Math.round(pct)}%`;
  hudProgressFill.style.width = `${pct}%`;
}

function togglePause() {
  if (gameMode === 'PLAYING') {
    gameMode = 'PAUSED';
    pauseScreen.classList.remove('hidden');
  } else if (gameMode === 'PAUSED') {
    gameMode = 'PLAYING';
    pauseScreen.classList.add('hidden');
  }
}

// Sensitivity Sliders
function syncSensitivity(val) {
  gestureCtrl.sensitivity = parseFloat(val);
  sensitivitySlider.value = val;
  pauseSensitivitySlider.value = val;
  sensitivityVal.textContent = `${val}x`;
  pauseSensitivityVal.textContent = `${val}x`;
}
sensitivitySlider.addEventListener('input', (e) => syncSensitivity(e.target.value));
pauseSensitivitySlider.addEventListener('input', (e) => syncSensitivity(e.target.value));

// UI Buttons
document.getElementById('btn-play').addEventListener('click', async () => {
  useWebcam = true;
  startScreen.classList.add('hidden');
  calScreen.classList.remove('hidden');
  gameMode = 'CALIBRATING';
  calStatus.textContent = 'Starting camera & MediaPipe Hand Landmarker...';
  calProgress.style.width = '10%';

  try {
    await gestureCtrl.init();
    runCalibration();
  } catch (err) {
    console.error(err);
    calStatus.textContent = 'Webcam unavailable. Switching to Keyboard mode...';
    setTimeout(() => {
      useWebcam = false;
      calScreen.classList.add('hidden');
      startGameplay();
    }, 1400);
  }
});

document.getElementById('btn-play-keyboard').addEventListener('click', () => {
  useWebcam = false;
  startScreen.classList.add('hidden');
  document.getElementById('webcam-container').classList.add('hidden');
  startGameplay();
});

document.getElementById('btn-skip-cal').addEventListener('click', () => {
  calScreen.classList.add('hidden');
  startGameplay();
});

document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-restart').addEventListener('click', () => loadLevel(currentLevel));
document.getElementById('btn-quit').addEventListener('click', () => {
  pauseScreen.classList.add('hidden');
  hud.classList.add('hidden');
  startScreen.classList.remove('hidden');
  gameMode = 'MENU';
});

document.getElementById('btn-next-level').addEventListener('click', () => {
  victoryScreen.classList.add('hidden');
  if (currentLevel + 1 < LEVELS.length) {
    loadLevel(currentLevel + 1);
    gameMode = 'PLAYING';
  } else {
    score = 0;
    coins = 0;
    loadLevel(0);
    gameMode = 'PLAYING';
  }
});

document.getElementById('btn-replay').addEventListener('click', () => {
  victoryScreen.classList.add('hidden');
  loadLevel(currentLevel);
  gameMode = 'PLAYING';
});

function runCalibration() {
  const samples = [];
  const start = performance.now();
  const duration = 2200;

  function step(now) {
    if (gameMode !== 'CALIBRATING') return;
    const g = gestureCtrl.update(now);
    const elapsed = now - start;
    const pct = Math.min(100, (elapsed / duration) * 100);
    calProgress.style.width = `${pct}%`;

    if (g.handDetected) {
      samples.push(g.rawX);
      calStatus.textContent = 'Hand detected! Hold steady...';
    } else {
      calStatus.textContent = 'Show your open hand to the camera...';
    }

    if (elapsed >= duration) {
      if (samples.length > 0) {
        gestureCtrl.neutralX = samples.reduce((a, b) => a + b, 0) / samples.length;
      }
      calScreen.classList.add('hidden');
      startGameplay();
      showToast('Calibration complete! Open palm to move forward.');
      return;
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function startGameplay() {
  score = 0;
  coins = 0;
  hud.classList.remove('hidden');
  if (useWebcam) {
    document.getElementById('webcam-container').classList.remove('hidden');
  }
  loadLevel(0);
  gameMode = 'PLAYING';
}

// Main Loop
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsedSec = now / 1000;

  // Always update environment clouds
  env.update(dt, elapsedSec);

  if (gameMode === 'PLAYING' || gameMode === 'PAUSED') {
    let moveForward = false;
    let steer = 0;
    let wantJump = false;
    let wantSpecialJump = false;

    if (useWebcam) {
      const g = gestureCtrl.update(now);
      gestureStatusText.textContent = g.label;
      gestureBadge.classList.toggle('active', g.handDetected);

      if (g.pauseTriggered) {
        togglePause();
      }
      moveForward = g.forward;
      steer = g.steer;
      wantJump = g.jump;
      wantSpecialJump = g.specialJump;
    } else {
      gestureStatusText.textContent = 'Keyboard Mode (WASD / Space)';
      moveForward = keys['KeyW'] || keys['ArrowUp'];
      if (keys['KeyA'] || keys['ArrowLeft']) steer -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) steer += 1;
      wantJump = keys['Space'];
      wantSpecialJump = keys['ShiftLeft'] || keys['ShiftRight'];
    }

    if (gameMode === 'PLAYING') {
      levelMgr.update(dt, elapsedSec);
      particles.update(dt);

      // Horizontal movement
      const speed = 7.8;
      const targetVx = steer * 6.2;
      const targetVz = moveForward ? -speed : 0;

      playerVel.x = THREE.MathUtils.lerp(playerVel.x, targetVx, 10 * dt);
      playerVel.z = THREE.MathUtils.lerp(playerVel.z, targetVz, 10 * dt);

      // Jumping
      if (isGrounded) {
        if (wantSpecialJump) {
          playerVel.y = 14.5;
          isGrounded = false;
          particles.emit(playerPos, 0x38bdf8, 16, 6, 0.7);
          showToast('🙌 Special High Jump!', 1200);
        } else if (wantJump) {
          playerVel.y = 10.2;
          isGrounded = false;
          particles.emit(playerPos, 0xffffff, 10, 4, 0.45);
        }
      }

      // Gravity
      playerVel.y -= 24 * dt;

      // Integrate position
      const prevY = playerPos.y;
      playerPos.addScaledVector(playerVel, dt);

      // Platform Collisions
      wasGrounded = isGrounded;
      isGrounded = false;
      const halfPlayer = 0.35;

      for (const p of levelMgr.platforms) {
        if (!p.active) continue;
        const px = p.mesh.position.x;
        const py = p.mesh.position.y;
        const pz = p.mesh.position.z;
        const topY = py + p.h / 2;

        const inX = Math.abs(playerPos.x - px) <= p.w / 2 + halfPlayer;
        const inZ = Math.abs(playerPos.z - pz) <= p.d / 2 + halfPlayer;

        if (inX && inZ && playerVel.y <= 0 && prevY >= topY - 0.35 && playerPos.y <= topY + 0.15) {
          playerPos.y = topY;
          playerVel.y = 0;
          isGrounded = true;

          // Carry with moving platform
          playerPos.x += p.dx;
          playerPos.y += p.dy;

          if (!wasGrounded) {
            particles.emit(playerPos, 0xd6d3d1, 8, 3, 0.35);
            score += 10;
          }

          if (p.type === 'bounce') {
            playerVel.y = 15.5;
            isGrounded = false;
            particles.emit(playerPos, 0xfacc15, 16, 6, 0.6);
          } else if (p.type === 'disappearing' && p.vanishTimer < 0) {
            p.vanishTimer = 1.1;
          }
          break;
        }
      }

      // Collectibles
      for (const c of levelMgr.collectibles) {
        if (c.collected) continue;
        if (playerPos.distanceTo(c.mesh.position) < 1.35) {
          c.collected = true;
          c.mesh.visible = false;
          coins += c.isCrystal ? 5 : 1;
          score += c.isCrystal ? 100 : 25;
          particles.emit(c.mesh.position, c.isCrystal ? 0x22d3ee : 0xfacc15, 14, 5, 0.55);
        }
      }

      // Checkpoints
      for (const cp of levelMgr.checkpoints) {
        if (!cp.activated && playerPos.distanceTo(cp.pos) < 2.2) {
          cp.activated = true;
          cp.flagMat.color.setHex(0x4ade80);
          checkpointPos.copy(cp.pos);
          showToast('🚩 Checkpoint Reached!');
        }
      }

      // Hazards
      for (const h of levelMgr.hazards) {
        let hPos;
        if (h.type === 'spikes') {
          hPos = h.pos;
        } else if (h.type === 'swing') {
          hPos = new THREE.Vector3();
          h.ball.getWorldPosition(hPos);
        }
        if (hPos && playerPos.distanceTo(hPos) < h.radius + 0.4) {
          showToast('💥 Hit an obstacle! Respawning...');
          respawnPlayer();
        }
      }

      // Fall out of world
      if (playerPos.y < -12) {
        showToast('🌊 Fell off! Returning to checkpoint...');
        respawnPlayer();
      }

      // Finish Portal
      if (levelMgr.finishPortal && playerPos.distanceTo(levelMgr.finishPortal.position) < 2.2) {
        gameMode = 'VICTORY';
        document.getElementById('vic-score').textContent = Math.floor(score);
        document.getElementById('vic-coins').textContent = coins;
        const isLast = currentLevel + 1 >= LEVELS.length;
        document.getElementById('victory-title').textContent = isLast
          ? '🎉 Adventure Complete!'
          : 'Level Complete!';
        document.getElementById('btn-next-level').textContent = isLast ? 'Play Again' : 'Next Level';
        victoryScreen.classList.remove('hidden');
      }

      // Update character mesh & animation
      player.group.position.copy(playerPos);
      const horizSpeed = Math.hypot(playerVel.x, playerVel.z);
      if (horizSpeed > 0.3) {
        const targetAngle = Math.atan2(playerVel.x, playerVel.z) + Math.PI;
        player.group.rotation.y = THREE.MathUtils.lerp(player.group.rotation.y, targetAngle, 10 * dt);
      }
      player.update(dt, Math.min(1, horizSpeed / 7.8), isGrounded, playerVel.y);

      updateHUD();
    }
  }

  // Smooth third-person follow camera
  const camTargetPos = new THREE.Vector3(
    playerPos.x * 0.65,
    playerPos.y + 4.4,
    playerPos.z + 9.2
  );
  camera.position.lerp(camTargetPos, 6 * dt);
  camera.lookAt(playerPos.x * 0.8, playerPos.y + 1.2, playerPos.z - 4);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);
