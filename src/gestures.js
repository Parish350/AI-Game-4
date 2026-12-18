import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export class GestureController {
  constructor(videoEl, overlayCanvas) {
    this.video = videoEl;
    this.canvas = overlayCanvas;
    this.ctx = overlayCanvas.getContext('2d');
    this.handLandmarker = null;
    this.stream = null;
    this.running = false;
    this.sensitivity = 1.0;

    // Calibration neutral X (0..1 in mirrored video)
    this.neutralX = 0.5;
    this.prevWristY = null;
    this.lastJumpTime = 0;
    this.lastPauseTime = 0;

    this.state = {
      handDetected: false,
      forward: false,
      steer: 0, // -1 (left) to +1 (right)
      jump: false,
      specialJump: false,
      pauseTriggered: false,
      label: 'Waiting for hand...',
      rawX: 0.5,
    };
  }

  async init() {
    if (!this.handLandmarker) {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
      );
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
      });
    }

    if (!this.stream) {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false,
      });
      this.video.srcObject = this.stream;
      await new Promise((res) => {
        this.video.onloadedmetadata = () => {
          this.video.play();
          this.canvas.width = this.video.videoWidth || 320;
          this.canvas.height = this.video.videoHeight || 240;
          res();
        };
      });
    }

    this.running = true;
  }

  stop() {
    this.running = false;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }

  isFingerExtended(lm, tipIdx, pipIdx) {
    // Compare distance from wrist (0) to tip vs pip
    const wrist = lm[0];
    const tip = lm[tipIdx];
    const pip = lm[pipIdx];
    const dTip = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
    const dPip = Math.hypot(pip.x - wrist.x, pip.y - wrist.y);
    return dTip > dPip * 1.12;
  }

  classifyHand(lm) {
    const indexUp = this.isFingerExtended(lm, 8, 6);
    const middleUp = this.isFingerExtended(lm, 12, 10);
    const ringUp = this.isFingerExtended(lm, 16, 14);
    const pinkyUp = this.isFingerExtended(lm, 20, 18);

    const thumbTip = lm[4];
    const thumbIp = lm[3];
    const wrist = lm[0];
    const thumbUp = thumbTip.y < thumbIp.y - 0.04 && thumbTip.y < wrist.y - 0.08;

    const extendedCount = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;

    if (thumbUp && extendedCount === 0) return 'THUMBS_UP';
    if (extendedCount >= 3) return 'OPEN_PALM';
    if (extendedCount === 0) return 'FIST';
    return 'NEUTRAL';
  }

  update(nowMs) {
    this.state.jump = false;
    this.state.specialJump = false;
    this.state.pauseTriggered = false;

    if (!this.running || !this.handLandmarker || this.video.readyState < 2) {
      return this.state;
    }

    const results = this.handLandmarker.detectForVideo(this.video, nowMs);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const hands = results.landmarks || [];
    if (hands.length === 0) {
      this.state.handDetected = false;
      this.state.forward = false;
      this.state.steer = 0;
      this.state.label = 'No hand detected';
      this.prevWristY = null;
      return this.state;
    }

    this.state.handDetected = true;

    // Draw landmarks on preview
    this.ctx.fillStyle = '#4ade80';
    for (const lm of hands) {
      for (const pt of lm) {
        this.ctx.beginPath();
        this.ctx.arc(pt.x * this.canvas.width, pt.y * this.canvas.height, 3, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    // Check both hands raised for Special High Jump
    if (hands.length >= 2) {
      const y1 = hands[0][0].y;
      const y2 = hands[1][0].y;
      if (y1 < 0.45 && y2 < 0.45 && nowMs - this.lastJumpTime > 900) {
        this.state.specialJump = true;
        this.lastJumpTime = nowMs;
        this.state.label = '🙌 Special High Jump!';
        return this.state;
      }
    }

    const primary = hands[0];
    const gesture = this.classifyHand(primary);
    const wrist = primary[0];

    // Mirrored X so moving hand right in real life -> positive steer
    const mirroredX = 1 - wrist.x;
    this.state.rawX = mirroredX;

    // Thumbs up -> Pause/Resume
    if (gesture === 'THUMBS_UP') {
      if (nowMs - this.lastPauseTime > 1200) {
        this.state.pauseTriggered = true;
        this.lastPauseTime = nowMs;
      }
      this.state.forward = false;
      this.state.steer = 0;
      this.state.label = '👍 Thumbs Up (Pause)';
      return this.state;
    }

    // Quick upward hand flick -> Jump
    if (this.prevWristY !== null) {
      const dy = this.prevWristY - wrist.y; // positive when moving up
      const jumpThreshold = 0.055 / this.sensitivity;
      if (dy > jumpThreshold && nowMs - this.lastJumpTime > 550) {
        this.state.jump = true;
        this.lastJumpTime = nowMs;
      }
    }
    this.prevWristY = wrist.y;

    // Steering from horizontal offset
    const offset = (mirroredX - this.neutralX) * 3.2 * this.sensitivity;
    this.state.steer = Math.abs(offset) < 0.18 ? 0 : Math.max(-1, Math.min(1, offset));

    if (gesture === 'OPEN_PALM') {
      this.state.forward = true;
      if (this.state.jump) {
        this.state.label = '⬆️ Jump!';
      } else if (this.state.steer < -0.25) {
        this.state.label = '👈 Moving Left';
      } else if (this.state.steer > 0.25) {
        this.state.label = '👉 Moving Right';
      } else {
        this.state.label = '🖐️ Moving Forward';
      }
    } else if (gesture === 'FIST') {
      this.state.forward = false;
      this.state.steer = 0;
      this.state.label = '✊ Stopped';
    } else {
      this.state.forward = false;
      this.state.label = this.state.jump ? '⬆️ Jump!' : '✋ Hand Ready';
    }

    return this.state;
  }
}
