<script setup lang="ts">
/**
 * MoodSlider – vertikaler Pill-Slider mit "satisfying" Gefühl
 *
 * - Füllung klebt 1:1 am Finger (keine Transition beim Ziehen)
 * - Relatives Ziehen: überall anfassen, nichts springt
 * - Druck-Feedback (leichtes Vergrössern beim Anfassen)
 * - Gummiband über die Enden hinaus, federt beim Loslassen zurück
 * - Stufen mit leichtem Magnet, Tick (Icon-Hüpfer + Haptik) pro Stufe
 * - Loslassen mit Schwung: rastet in die nächste Stufe ein
 * - Tastatur & Screenreader über verstecktes <input type="range">
 * - prefers-reduced-motion: keine Überschwinger, kein Hüpfen
 *
 * v-model = Stufe (0 … steps-1)
 */
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    words?: string[]
    steps?: number
    pressScale?: number
    stiffness?: number
    haptics?: boolean
  }>(),
  {
    words: () => [],
    steps: 5,
    pressScale: 1.06,
    stiffness: 520,
    haptics: true,
  },
)

const level = defineModel<number>({ default: 2 })
const id = useId()

const N = computed(() => Math.max(2, Math.round(props.steps)))
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const levelOf = (x: number) => Math.round(clamp(x) * (N.value - 1))
const snap = (x: number) => levelOf(x) / (N.value - 1)

// Sichtbarer Zustand (reaktiv)
const v = ref(clamp(level.value / (N.value - 1)))
const over = ref(0) // Überdehnung in px: + nach oben, − nach unten
const dir = ref(1)
const bounce = ref(0)
const pressed = ref(false)
const liveLevel = ref(levelOf(v.value))
const trackH = ref(240)
const hitEl = ref<HTMLElement | null>(null)

// Physik (nicht reaktiv, läuft im requestAnimationFrame)
let vv = 0
let ov = 0
let bv = 0
let target: number | null = null
let raf = 0
let last = 0
let reduce = false

type Drag = {
  y0: number
  v0: number
  z: number
  top: number
  h: number
  H: number
  t0: number
  moved: boolean
  lastY: number
  lastT: number
  vel: number
}
let drag: Drag | null = null

// ---------- Haptik ----------
// Android: navigator.vibrate. iOS Safari: versteckter <input type="checkbox" switch>,
// dessen Umschalten den Taptic Engine auslöst (Safari 17.4+). Auf iOS am Gerät testen:
// Ticks während des Ziehens kommen evtl. nicht immer an, der Tick beim Loslassen schon.
let hapticEl: HTMLLabelElement | null = null
function haptic() {
  if (!props.haptics || !import.meta.client) return
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(8)
      return
    }
    if (!hapticEl) {
      hapticEl = document.createElement('label')
      const input = document.createElement('input')
      input.type = 'checkbox'
      input.setAttribute('switch', '')
      hapticEl.appendChild(input)
      hapticEl.style.display = 'none'
      hapticEl.setAttribute('aria-hidden', 'true')
      document.body.appendChild(hapticEl)
    }
    hapticEl.click()
  } catch {
    // Haptik ist Bonus, nie kritisch
  }
}

// ---------- Physik ----------
const MAX_STRETCH = 40
const rubber = (x: number) => (1 - 1 / ((x * 0.55) / MAX_STRETCH + 1)) * MAX_STRETCH

function spring(x: number, vel: number, to: number, k: number, zeta: number, dt: number): [number, number] {
  const c = 2 * Math.sqrt(k) * zeta
  vel += (-k * (x - to) - c * vel) * dt
  return [x + vel * dt, vel]
}

function frame(now: number) {
  const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
  last = now
  let active = false
  const k = props.stiffness

  if (target !== null && !drag) {
    ;[v.value, vv] = spring(v.value, vv, target, k, reduce ? 1 : 0.78, dt)
    if (Math.abs(v.value - target) < 0.0008 && Math.abs(vv) < 0.02) {
      v.value = target
      vv = 0
      target = null
    } else active = true
  }

  if (!drag && (over.value !== 0 || ov !== 0)) {
    ;[over.value, ov] = spring(over.value, ov, 0, k * 1.3, reduce ? 1 : 0.5, dt)
    if (Math.abs(over.value) < 0.2 && Math.abs(ov) < 2) {
      over.value = 0
      ov = 0
    } else active = true
  }

  if (bounce.value !== 0 || bv !== 0) {
    ;[bounce.value, bv] = spring(bounce.value, bv, 0, 900, 0.35, dt)
    if (Math.abs(bounce.value) < 0.002 && Math.abs(bv) < 0.05) {
      bounce.value = 0
      bv = 0
    } else active = true
  }

  raf = active ? requestAnimationFrame(frame) : 0
}

function kick() {
  if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
}

function checkLevel(x: number) {
  const L = levelOf(x)
  if (L !== liveLevel.value) {
    liveLevel.value = L
    if (!reduce) bv += 7
    haptic()
    kick()
  }
}

// ---------- Pointer ----------
function onDown(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const H = el.offsetHeight || trackH.value
  trackH.value = H
  el.setPointerCapture(e.pointerId)
  const now = performance.now()
  drag = {
    y0: e.clientY,
    v0: clamp(v.value),
    z: r.height / H || 1, // falls die Seite skaliert/gezoomt ist
    top: r.top,
    h: r.height,
    H,
    t0: now,
    moved: false,
    lastY: e.clientY,
    lastT: now,
    vel: 0,
  }
  target = null // mitten in der Animation greifbar
  vv = 0
  ov = 0
  v.value = clamp(v.value)
  pressed.value = !reduce
  e.preventDefault()
}

function onMove(e: PointerEvent) {
  const d = drag
  if (!d) return
  const now = performance.now()
  const dy = (e.clientY - d.y0) / d.z
  if (Math.abs(dy) > 3) d.moved = true

  const inst = -((e.clientY - d.lastY) / d.z / d.H) / (Math.max(1, now - d.lastT) / 1000)
  d.vel = d.vel * 0.6 + inst * 0.4
  d.lastY = e.clientY
  d.lastT = now

  const raw = d.v0 - dy / d.H
  if (raw > 1) {
    v.value = 1
    over.value = rubber((raw - 1) * d.H)
  } else if (raw < 0) {
    v.value = 0
    over.value = -rubber(-raw * d.H)
  } else {
    v.value = raw + (snap(raw) - raw) * 0.35 // leichter Magnet zur nächsten Stufe
    over.value = 0
  }
  if (over.value !== 0) dir.value = Math.sign(over.value)
  checkLevel(v.value)
}

function onUp(e: PointerEvent) {
  const d = drag
  if (!d) return
  drag = null
  pressed.value = false
  const now = performance.now()
  if (now - d.lastT > 90) d.vel = 0 // Finger stand still → kein Schwung

  if (!d.moved && now - d.t0 < 350) {
    target = snap(1 - (e.clientY - d.top) / d.h) // Antippen
    vv = 0
  } else {
    target = snap(v.value + d.vel * 0.12) // Schwung projizieren
    vv = Math.max(-4, Math.min(4, d.vel)) * 0.5
  }
  checkLevel(target)
  level.value = levelOf(target)
  kick()
}

function onInput(e: Event) {
  const L = Number((e.target as HTMLInputElement).value)
  target = L / (N.value - 1)
  checkLevel(target)
  level.value = L
  kick()
}

watch(level, (L) => {
  if (drag) return
  const t = clamp(L / (N.value - 1))
  if (target === t || (target === null && v.value === t)) return
  target = t
  liveLevel.value = levelOf(t)
  kick()
})

onMounted(() => {
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (hitEl.value) trackH.value = hitEl.value.offsetHeight || trackH.value
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  hapticEl?.remove()
})

// ---------- Styles ----------
const stretch = computed(() => {
  const m = over.value * dir.value
  return { sx: 1 - (m / trackH.value) * 0.3, sy: 1 + m / trackH.value }
})

const pressStyle = computed(() => ({
  transform: `scale(${pressed.value ? props.pressScale : 1})`,
  transition: pressed.value
    ? 'transform 140ms cubic-bezier(0.2, 0, 0, 1)'
    : 'transform 460ms cubic-bezier(0.34, 1.56, 0.64, 1)',
}))

const trackStyle = computed(() => ({
  transformOrigin: dir.value > 0 ? '50% 100%' : '50% 0%',
  transform: `scale(${stretch.value.sx}, ${stretch.value.sy})`,
}))

const fillStyle = computed(() => ({
  transform: `translateY(${(1 - clamp(v.value)) * 100}%)`,
}))

const iconStyle = computed(() => {
  const b = 1 + bounce.value
  return { transform: `scale(${b / stretch.value.sx}, ${b / stretch.value.sy})` }
})

const wordStyle = computed(() => ({ transform: `scale(${1 + bounce.value * 0.5})` }))

const word = computed(() => {
  const w = props.words
  if (!w.length) return ''
  return w[Math.round((liveLevel.value / (N.value - 1)) * (w.length - 1))]
})
</script>

<template>
  <div class="mood-slider">
    <label :for="id" class="mood-slider__label">{{ label }}</label>

    <div
      ref="hitEl"
      class="mood-slider__hit"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    >
      <div class="mood-slider__press" :style="pressStyle">
        <div class="mood-slider__track" :style="trackStyle">
          <div class="mood-slider__fill" :style="fillStyle" />
          <div class="mood-slider__icon" :style="iconStyle">
            <slot name="icon" />
          </div>
        </div>
      </div>

      <input
        :id="id"
        class="mood-slider__input"
        type="range"
        min="0"
        :max="N - 1"
        step="1"
        :value="level"
        :aria-valuetext="word || undefined"
        @input="onInput"
      >
    </div>

    <p class="mood-slider__word" :style="wordStyle" aria-hidden="true">{{ word }}</p>
  </div>
</template>

<style scoped>
.mood-slider {
  --ms-w: 68px;
  --ms-h: 240px;
  --ms-track: #e8e1cf;
  --ms-fill: #ffffff;
  --ms-ink: #4e3f3a;
  --ms-bg: #f3efe3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 28px; /* Platz, damit das Gummiband nach oben nicht ins Label läuft */
  color: var(--ms-ink);
}

.mood-slider__label {
  font-size: 19px;
  font-weight: 600;
}

.mood-slider__hit {
  position: relative;
  width: var(--ms-w);
  height: var(--ms-h);
  touch-action: none; /* kein Scrollen beim Ziehen */
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  cursor: grab;
}

.mood-slider__hit:active {
  cursor: grabbing;
}

.mood-slider__press,
.mood-slider__track {
  width: 100%;
  height: 100%;
  will-change: transform;
}

.mood-slider__track {
  position: relative;
  overflow: hidden;
  border-radius: calc(var(--ms-w) / 2);
  background: var(--ms-track);
  box-shadow:
    0 10px 22px rgb(78 63 58 / 0.16),
    0 2px 4px rgb(78 63 58 / 0.08);
}

.mood-slider__hit:has(.mood-slider__input:focus-visible) .mood-slider__track {
  box-shadow:
    0 10px 22px rgb(78 63 58 / 0.16),
    0 0 0 3px var(--ms-bg),
    0 0 0 5px var(--ms-ink);
}

.mood-slider__fill {
  position: absolute;
  inset: 0;
  background: var(--ms-fill);
  will-change: transform;
}

.mood-slider__icon {
  position: absolute;
  top: 18px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
}

.mood-slider__input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  pointer-events: none;
}

.mood-slider__word {
  margin: 0;
  min-height: 24px;
  font-size: 16px;
  font-weight: 700;
}
</style>
