// Moves the "Let's connect" sheet. No React here: the component owns state and content, this owns pixels.
//
// Two springs drive everything:
//   progress  0 = the button on the page, 1 = the open sheet
//   pull      how far (px) a finger has dragged the sheet down
// Every frame is drawn from those two numbers, so closing halfway through opening just turns around
// from wherever the sheet is, with the speed it already had.

type Spring = { value: number; velocity: number; target: number };

// Critically damped: the fastest spring that never overshoots. 18 covers 90% of the way in about 0.22 s.
const STIFFNESS = 18;

export function stepSpring(s: Spring, seconds: number, w = STIFFNESS): Spring {
  const offset = s.value - s.target;
  const c = s.velocity + w * offset;
  const decay = Math.exp(-w * seconds);
  return {
    target: s.target,
    value: s.target + (offset + c * seconds) * decay,
    velocity: (c - w * (offset + c * seconds)) * decay,
  };
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
// 0 before `a`, 1 after `b`, smooth in between.
const ramp = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export type SheetParts = {
  trigger: HTMLElement; // "Let's connect" on the page
  scrim: HTMLElement;
  surface: HTMLElement; // the sheet
  content: HTMLElement; // everything in the sheet except the button
  button: HTMLElement; // "Send introduction"
  buttonFill: HTMLElement; // its yellow background
  labelBefore: HTMLElement;
  labelAfter: HTMLElement;
  slot: HTMLElement; // where the picture ends up
  traveller: HTMLElement; // a copy of the picture that flies between the card and the slot
  source: HTMLElement | null; // the picture on the person's card
};

type Geometry = {
  dy: number;
  clip: [top: number, right: number, bottom: number, left: number];
  fill: [top: number, right: number, bottom: number, left: number];
  labelX: number;
  picture: { x: number; y: number; toX: number; toY: number; scale: number } | null;
};

const TRIGGER_RADIUS = 14; // btnPrimary
const SHEET_RADIUS = 22; // cards
const PICTURE_RADIUS = 20; // Avatar

export class SheetMotion {
  private progress: Spring = { value: 0, velocity: 0, target: 1 };
  private pull: Spring = { value: 0, velocity: 0, target: 0 };
  private dragging = false;
  private frame = 0;
  private last = 0;
  private geometry!: Geometry;

  constructor(
    private parts: SheetParts,
    private reduced: boolean,
    private onClosed: () => void,
  ) {
    this.measure();
    this.run();
  }

  get closing() {
    return this.progress.target === 0;
  }

  close() {
    this.progress.target = 0;
    this.dragging = false;
    this.run();
  }

  drag(px: number) {
    this.dragging = true;
    // Up is a dead end, so it only gives a little.
    this.pull = { value: px > 0 ? px : px / 8, velocity: 0, target: 0 };
    this.run();
  }

  release(velocity: number) {
    this.dragging = false;
    this.pull.velocity = velocity;
    this.run();
  }

  // Also called when the on-screen keyboard moves the sheet.
  measure() {
    const p = this.parts;
    p.surface.style.transform = "none";
    const t = p.trigger.getBoundingClientRect();
    const s = p.surface.getBoundingClientRect();
    const b = p.button.getBoundingClientRect();
    const slot = p.slot.getBoundingClientRect();
    const from = p.source?.getBoundingClientRect();
    const dy = t.top + t.height / 2 - (b.top + b.height / 2);
    const seen = from && from.width > 0 && from.bottom > 0 && from.top < window.innerHeight;
    this.geometry = {
      dy,
      clip: [t.top - s.top - dy, s.right - t.right, s.bottom + dy - t.bottom, t.left - s.left],
      fill: [(b.height - t.height) / 2, b.right - t.right, (b.height - t.height) / 2, t.left - b.left],
      labelX: t.left + t.width / 2 - (b.left + b.width / 2),
      picture: seen ? { x: from.left, y: from.top, toX: slot.left, toY: slot.top, scale: from.width / slot.width } : null,
    };
    this.draw();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.parts.trigger.style.visibility = "";
    if (this.parts.source) this.parts.source.style.visibility = "";
  }

  private run() {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    // A long gap (a background tab, a slow phone) must not turn into a jump.
    const seconds = Math.min(0.032, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.progress = stepSpring(this.progress, seconds);
    if (!this.dragging) this.pull = stepSpring(this.pull, seconds);

    const { progress, pull } = this;
    const arrived = Math.abs(progress.value - progress.target) < 0.002 && Math.abs(progress.velocity) < 0.05;
    const still = this.dragging || (Math.abs(pull.value) < 0.3 && Math.abs(pull.velocity) < 5);
    if (arrived) this.progress = { ...progress, value: progress.target, velocity: 0 };
    if (still && !this.dragging) this.pull = { value: 0, velocity: 0, target: 0 };
    this.draw();

    if (arrived && still) {
      this.frame = 0;
      if (this.closing) this.onClosed();
      return;
    }
    this.frame = requestAnimationFrame(this.tick);
  };

  private draw() {
    const p = this.parts;
    const t = this.progress.value;
    const pull = this.pull.value;
    const g = this.geometry;
    const open = t === 1;

    p.scrim.style.opacity = String(t * (1 - Math.min(0.6, Math.max(0, pull) / 600)));

    if (this.reduced) {
      // Same states, no travel: the sheet only fades. It still follows a finger that is dragging it.
      p.surface.style.opacity = String(t);
      p.surface.style.transform = pull ? `translateY(${pull}px)` : "none";
      p.labelBefore.style.opacity = "0";
      p.traveller.style.visibility = "hidden";
      return;
    }

    p.trigger.style.visibility = "hidden";
    p.surface.style.transform = open && !pull ? "none" : `translateY(${mix(g.dy, 0, t) + pull}px)`;
    const inset = g.clip.map((v) => `${mix(v, 0, t)}px`).join(" ");
    p.surface.style.clipPath = open ? "none" : `inset(${inset} round ${mix(TRIGGER_RADIUS, SHEET_RADIUS, t)}px)`;
    p.content.style.opacity = String(ramp(0.3, 0.9, t));

    p.buttonFill.style.inset = g.fill.map((v) => `${mix(v, 0, t)}px`).join(" ");
    const labelX = `translateX(${mix(g.labelX, 0, t)}px)`;
    p.labelBefore.style.transform = p.labelAfter.style.transform = labelX;
    p.labelBefore.style.opacity = String(1 - ramp(0, 0.45, t));
    p.labelAfter.style.opacity = String(ramp(0.25, 0.65, t));

    // One picture at a time: on the card, flying, or in the sheet.
    const pic = g.picture;
    if (p.source) p.source.style.visibility = pic ? "hidden" : "";
    p.traveller.style.visibility = pic && !open ? "visible" : "hidden";
    p.slot.style.visibility = pic && !open ? "hidden" : "visible";
    if (pic) {
      const scale = mix(pic.scale, 1, t);
      p.traveller.style.transform = `translate(${mix(pic.x, pic.toX, t)}px, ${mix(pic.y, pic.toY + pull, t)}px) scale(${scale})`;
      (p.traveller.firstElementChild as HTMLElement).style.borderRadius = `${PICTURE_RADIUS / scale}px`;
    }
  }
}
