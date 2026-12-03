let audio: AudioContext | undefined;

/** Browsers only allow sound after a click, so call this from the click itself. */
export function unlockSound() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
}

export function playTick() {
  if (!audio) return;
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(1500, now);
  oscillator.frequency.exponentialRampToValueAtTime(600, now + 0.03);
  volume.gain.setValueAtTime(0.12, now);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.05);
}

const SPARKS = 170;
const DRAG = 2.2;
const GRAVITY = 260;

const PAPERS = 180;
const PAPER_SECONDS = 5;
const PAPER_DRAG = 1.8;
/** How fast paper drifts down, in pixels per second. */
const PAPER_FALL = 260;

/** Throws neon sparks outward from a point, plus confetti from the corners. */
export function burst(
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  colors: string[],
) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const scale = devicePixelRatio;
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  context.scale(scale, scale);
  context.globalCompositeOperation = "lighter";
  context.lineCap = "round";

  const sparks = Array.from({ length: SPARKS }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 300 + Math.random() * 1500;
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.2 + Math.random() * 1.3,
      width: 2 + Math.random() * 5,
      color: colors[i % colors.length],
    };
  });

  // Paper confetti, thrown up and inward from both bottom corners.
  const papers = Array.from({ length: PAPERS }, (_, i) => {
    const fromLeft = i % 2 === 0;
    const angle = ((50 + Math.random() * 35) * Math.PI) / 180;
    const speed = innerHeight * (1 + Math.random() * 1.6);
    return {
      x: fromLeft ? 0 : innerWidth,
      vx: Math.cos(angle) * speed * (fromLeft ? 1 : -1),
      vy: -Math.sin(angle) * speed,
      size: 8 + Math.random() * 8,
      turn: (Math.random() - 0.5) * 8,
      flip: 4 + Math.random() * 8,
      color: colors[Math.floor(Math.random() * colors.length)],
    };
  });

  function drawPapers(time: number) {
    context!.globalCompositeOperation = "source-over";
    context!.globalAlpha = Math.min(1, PAPER_SECONDS - time);
    const travelled = (1 - Math.exp(-PAPER_DRAG * time)) / PAPER_DRAG;
    for (const paper of papers) {
      context!.save();
      context!.translate(
        paper.x + paper.vx * travelled,
        innerHeight + (paper.vy - PAPER_FALL) * travelled + PAPER_FALL * time,
      );
      context!.rotate(paper.turn * time);
      // Squashing the height makes the paper look like it's tumbling.
      context!.scale(1, Math.cos(paper.flip * time));
      context!.fillStyle = paper.color;
      context!.fillRect(
        -paper.size / 2,
        -paper.size / 3,
        paper.size,
        paper.size / 1.5,
      );
      context!.restore();
    }
    context!.globalCompositeOperation = "lighter";
  }

  const startedAt = performance.now();

  function frame(now: number) {
    const time = Math.max(0, now - startedAt) / 1000;
    context!.clearRect(0, 0, innerWidth, innerHeight);

    let alive = time < PAPER_SECONDS;
    if (alive) drawPapers(time);
    for (const spark of sparks) {
      if (time >= spark.life) continue;
      alive = true;
      const at = (t: number) => {
        const travelled = (1 - Math.exp(-DRAG * t)) / DRAG;
        return [
          x + spark.vx * travelled,
          y + spark.vy * travelled + (GRAVITY * t * t) / 2,
        ] as const;
      };
      context!.globalAlpha = 1 - time / spark.life;
      context!.strokeStyle = spark.color;
      context!.lineWidth = spark.width;
      context!.beginPath();
      context!.moveTo(...at(Math.max(0, time - 0.035)));
      context!.lineTo(...at(time));
      context!.stroke();
    }
    if (alive) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
