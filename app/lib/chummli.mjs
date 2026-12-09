/* Chummli · Animation – Zeichnungen: Mathias (Procreate), Canvas ohne Bibliotheken.
   Jede Pose ist eine eigene Animation mit eigener Bilddatei; geladen wird nur, was gebraucht wird.

   mount(element, optionen) → Steuerung
     posen     Liste der Posen, z. B. ["motorrad"] oder POSEN (alle, Standard)
     auto      true  = läuft von selbst durch die Posen (Ladescreen)
               false = gesteuert mit goTo/next/prev (z. B. Onboarding)
     start     erste Pose (Name oder Nummer in der Liste)
     intro     true  = dreht sich beim Start erst in die Pose hinein (nur bei auto: false)
     onIntroEnd  wird aufgerufen, sobald die Intro-Drehung in der Pose ankommt
     idle      false = Posen stehen still (Standard); true = bewegen sich leicht
     fit       wie gross Chummli im Feld ist (0.5 = füllt es)
     basePath  wo die Bilder liegen (Standard "/chummli/")
   Steuerung: goTo(pose, richtung) · next() · prev() · play() (nochmal abspielen) · stop()
   Der Hintergrund bleibt durchsichtig – die Seite bestimmt ihn. */

// Lage der Teile in Original-Pixeln, bezogen auf die Körpermitte
const PARTS = {
	body: { x: -419, y: -412, w: 905, h: 819 },
	seifenblasen: { x: -681, y: -1104, w: 1417, h: 2267 },
	jubel: { x: -689, y: -1012, w: 1363, h: 2128 },
	motorrad: { x: -440, y: 18, w: 1105, h: 1116 },
	sonnenbrille: { x: -154, y: -315, w: 333, h: 112 },
	meditation: { x: -729, y: -285, w: 1432, h: 770 },
	handstand: { x: -575, y: -882, w: 1079, h: 2012 },
};

const FILES = {
	body: "koerper.webp",
	seifenblasen: "seifenblasen.webp",
	jubel: "jubel.webp",
	motorrad: "motorrad.webp",
	sonnenbrille: "sonnenbrille.webp",
	meditation: "meditation.webp",
	handstand: "handstand.webp",
};

// Die Posen. front = vor dem Körper, base = Grundwinkel (180 = steht auf dem Kopf),
// float/sway/hop = leichte Bewegung (nur mit idle: true), hold = eigene Standzeit
const POSE_DEF = {
	seifenblasen: { type: "limbs", img: "seifenblasen" },
	jubel: { type: "limbs", img: "jubel", idle: "hop" },
	motorrad: { type: "moto", img: "motorrad", brille: "sonnenbrille" },
	meditation: {
		type: "limbs",
		img: "meditation",
		front: true,
		float: true,
		hold: 3200,
	},
	handstand: {
		type: "limbs",
		img: "handstand",
		front: true,
		base: 180,
		sway: [-10, -790],
		hold: 3000,
	},
};
export const POSEN = [
	"seifenblasen",
	"jubel",
	"motorrad",
	"meditation",
	"handstand",
];

const SPIN = 1250,
	TURNS = 2,
	FADE = 0.3,
	RADIUS = 1350;
const HOLD = { limbs: 2300, moto: 3700 };
const ENTER = 700,
	EXIT = 320,
	HANG = 300; // Motorrad: heranfahren, schnell davonfahren, Chummli hängt kurz in der Luft
const DIR = { x: 0.92, y: 0.39 };
const DEG = Math.PI / 180;
const EMPTY = { type: "none" };

const clamp = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const base = (p) => p.base || 0;
const rotate = ([x, y], deg) => {
	const c = Math.cos(deg * DEG),
		s = Math.sin(deg * DEG);
	return [x * c - y * s, x * s + y * c];
};
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;
const easeOutBack = (t, c = 1.6) =>
	1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
const easeInOutBack = (t, c = 0.9) => {
	const c2 = c * 1.525;
	return t < 0.5
		? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
		: (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
};
const easeOutBounce = (t) => {
	const n = 7.5625,
		d = 2.75;
	if (t < 1 / d) return n * t * t;
	if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
	if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
	return n * (t -= 2.625 / d) * t + 0.984375;
};

// Bilder: jedes nur einmal laden, egal wie viele Animationen es brauchen
const cache = {};
const loadImage = (url) =>
	cache[url] ||
	(cache[url] = new Promise((res) => {
		const im = new Image();
		im.onload = () => res(im);
		im.onerror = () => res(null);
		im.src = url;
	}));

// Motorrad: heranfahren, stehen, davonfahren
function motoScene(th, exitAt, reduce) {
	const m = { dx: 0, dy: 0, k: 1, rot: 0, alpha: 1 };
	const body = { dx: 0, dy: 0 };
	const brille = { dx: 0, dy: 0, alpha: 1 };
	if (reduce) {
		m.alpha = brille.alpha = Math.min(
			clamp(th / 300),
			1 - clamp((th - exitAt) / 300),
		);
		return { m, body, brille };
	}
	if (th < ENTER) {
		const p = th / ENTER,
			e = easeOutCubic(p);
		m.dx = -1380 * DIR.x * (1 - e);
		m.dy = -1380 * DIR.y * (1 - e);
		m.k = lerp(0.2, 1, e);
		m.rot = lerp(-16, 0, easeOutBack(p));
		m.alpha = clamp(p * 5);
	} else if (th >= exitAt) {
		const q = clamp((th - exitAt) / EXIT),
			e = easeInCubic(q);
		m.dx = 1650 * DIR.x * e;
		m.dy = 1650 * DIR.y * e;
		m.k = lerp(1, 2.4, e);
		m.rot = lerp(0, 9, e);
		m.alpha = 1 - clamp((q - 0.7) / 0.3);
	}
	const kb = (th - (ENTER - 160)) / 420; // Chummli hüpft, wenn das Motorrad ankommt
	if (kb > 0 && kb < 1) body.dy = -48 * Math.sin(Math.PI * kb) * (1 - 0.3 * kb);
	const kg = clamp((th - (ENTER + 150)) / 450); // Sonnenbrille fällt auf die Nase
	brille.alpha = th < ENTER + 150 ? 0 : clamp(kg * 5);
	brille.dy = body.dy + lerp(-420, 0, easeOutBounce(kg));
	return { m, body, brille };
}

export function mount(el, options) {
	const opts = Object.assign(
		{
			posen: POSEN,
			auto: true,
			start: 0,
			intro: false,
			idle: false,
			fit: 0.5,
			basePath: "/chummli/",
			label: "Chummli",
		},
		options || {},
	);
	const images =
		opts.images ||
		(typeof window !== "undefined" && window.CHUMMLI_BILDER) ||
		null;
	const SEQ = opts.posen.map((n) => {
		if (!POSE_DEF[n])
			throw new Error(
				`Chummli: unbekannte Pose "${n}" – möglich: ${POSEN.join(", ")}`,
			);
		return Object.assign({ name: n }, POSE_DEF[n], {
			hold: POSE_DEF[n].hold || HOLD[POSE_DEF[n].type],
		});
	});
	const TOTAL = SEQ.reduce((a, p) => a + p.hold + SPIN, 0);
	const reduce =
		window.matchMedia &&
		window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	const cv = document.createElement("canvas");
	cv.setAttribute("role", "img");
	cv.setAttribute("aria-label", opts.label);
	cv.style.cssText = "display:block;width:100%;height:100%";
	el.appendChild(cv);
	const ctx = cv.getContext("2d");
	const blur = document.createElement("canvas");
	const bctx = blur.getContext("2d");
	const img = {};
	let W = 0,
		H = 0,
		dpr = 1,
		raf = 0,
		t0 = null,
		stopped = false,
		wait = 0; // Timer while a pose stands still (no frames needed)

	// Zustand für die gesteuerte Variante (auto: false)
	const index = (j) =>
		typeof j === "string"
			? Math.max(
					0,
					SEQ.findIndex((p) => p.name === j),
				)
			: ((j % SEQ.length) + SEQ.length) % SEQ.length;
	let cur = index(opts.start),
		target = null,
		wantDir = 1,
		replay = false;
	let phase = "hold",
		holdStart = null,
		exitAt = Infinity,
		spinStart = null,
		spinFrom = cur,
		spinTo = cur,
		spinDir = 1;
	if (!opts.auto && opts.intro) {
		phase = "spin";
		spinFrom = -1;
	} // -1 = noch nichts zu sehen
	const leaveDur = (p) =>
		p.type === "moto" ? EXIT + HANG : opts.idle ? 300 : 0;

	function resize() {
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		W = el.clientWidth;
		H = el.clientHeight;
		cv.width = blur.width = Math.max(1, Math.round(W * dpr));
		cv.height = blur.height = Math.max(1, Math.round(H * dpr));
		wake(); // A new size clears the canvas: draw again now
	}
	// Draws the next frame now, also while waiting out a still pose
	function wake() {
		if (!wait || stopped) return;
		clearTimeout(wait);
		wait = 0;
		raf = requestAnimationFrame(frame);
	}
	const ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
	if (ro) ro.observe(el);
	else window.addEventListener("resize", resize);
	resize();

	function drawPart(g, st, name, o) {
		const p = PARTS[name];
		if (!img[name]) return;
		g.save();
		g.globalAlpha = o.alpha == null ? 1 : o.alpha;
		g.translate(st.cx, st.cy);
		g.scale(st.s, st.s);
		g.translate(o.dx || 0, o.dy || 0);
		g.rotate((o.angle || 0) * DEG);
		g.drawImage(img[name], p.x, p.y, p.w, p.h);
		g.restore();
	}

	function drawMoto(st, name, m) {
		const p = PARTS[name],
			px = p.x + p.w / 2,
			py = p.y + p.h / 2;
		if (!img[name]) return;
		ctx.save();
		ctx.globalAlpha = m.alpha;
		ctx.translate(st.cx, st.cy);
		ctx.scale(st.s, st.s);
		ctx.translate(m.dx + px, m.dy + py);
		ctx.rotate(m.rot * DEG);
		ctx.scale(m.k, m.k);
		ctx.translate(-px, -py);
		ctx.drawImage(img[name], p.x, p.y, p.w, p.h);
		ctx.restore();
	}

	// Körper; bei schneller Drehung mit Nachzieh-Unschärfe (mehrere versetzte Kopien)
	function drawBody(st, theta, omega, off) {
		const span = Math.abs(omega) * 28;
		if (span < 1.5) {
			drawPart(ctx, st, "body", { angle: theta, dx: off.dx, dy: off.dy });
			return;
		}
		// Trailing copies first, the leading one last and opaque on top: the
		// body never turns see-through (that flashed on the cream page), and
		// the trails fade in with the speed instead of popping in
		const N = span > 25 ? 4 : 3;
		const trail = 0.5 * clamp((span - 1.5) / 10);
		bctx.setTransform(1, 0, 0, 1, 0, 0);
		bctx.clearRect(0, 0, blur.width, blur.height);
		for (let i = N - 1; i >= 0; i--) {
			drawPart(bctx, st, "body", {
				angle: theta - Math.sign(omega) * span * (i / (N - 1)),
				alpha: i === 0 ? 1 : trail,
			});
		}
		ctx.drawImage(blur, 0, 0);
	}

	function frame(now) {
		if (stopped) return;
		if (!el.isConnected) {
			api.stop();
			return;
		} // Element wurde entfernt → aufhören
		if (t0 === null) t0 = now;
		// Wo stehen wir? P = aktuelle Pose, N = nächste
		let P,
			N,
			inHold,
			th = 0,
			u = 0,
			leaveAt,
			dir = 1,
			envOut;
		if (opts.auto) {
			let t = (now - t0) % TOTAL,
				i = 0;
			while (t >= SEQ[i].hold + SPIN) {
				t -= SEQ[i].hold + SPIN;
				i++;
			}
			P = SEQ[i];
			N = SEQ[(i + 1) % SEQ.length];
			inHold = t < P.hold;
			th = t;
			u = (t - P.hold) / SPIN;
			leaveAt = P.hold - EXIT - HANG;
			envOut = clamp((P.hold - th) / 500);
		} else {
			if (holdStart === null) holdStart = now;
			if (spinStart === null) spinStart = now;
			if (phase === "hold" && target !== null && (target !== cur || replay)) {
				phase = "leave";
				exitAt = now - holdStart;
			}
			if (phase === "leave" && now - holdStart >= exitAt + leaveDur(SEQ[cur])) {
				phase = "spin";
				spinStart = now;
				spinFrom = cur;
				spinTo = target;
				spinDir = wantDir;
				replay = false;
			}
			if (phase === "spin" && now - spinStart >= SPIN) {
				if (spinFrom < 0 && opts.onIntroEnd) opts.onIntroEnd();
				cur = spinTo;
				phase = "hold";
				holdStart = now;
				exitAt = Infinity;
				if (target === cur) target = null;
			}
			inHold = phase !== "spin";
			P = inHold
				? SEQ[cur]
				: spinFrom < 0
					? Object.assign({}, EMPTY, { base: base(SEQ[spinTo]) })
					: SEQ[spinFrom];
			N = SEQ[inHold ? cur : spinTo];
			th = now - holdStart;
			u = (now - spinStart) / SPIN;
			dir = spinDir;
			leaveAt = exitAt;
			envOut = 1 - clamp((th - exitAt) / 300);
		}
		const st = {
			s: ((Math.min(W, H) * opts.fit) / RADIUS) * dpr,
			cx: (W / 2) * dpr,
			cy: (H / 2) * dpr,
		};

		let theta = 0,
			omega = 0,
			body = { dx: 0, dy: 0 },
			brille = null,
			moto = null;
		const limbs = [];
		if (inHold) {
			theta = base(P);
			const move = opts.idle && !reduce;
			if (P.type === "limbs") {
				limbs.push([P.img, 1, P.front]);
				if (move && P.float) {
					// Meditation: schwebt ruhig auf und ab
					const env = clamp(th / 500) * envOut;
					body.dy = -36 * Math.sin((Math.PI * th) / 1150) * env;
				} else if (move && P.sway) {
					// Handstand: balanciert um die Hände
					const env = clamp(th / 400) * envOut;
					const a = 3.5 * Math.sin((2 * Math.PI * th) / 1400) * env;
					const A = rotate(P.sway, base(P)),
						B = rotate(A, a);
					theta += a;
					body.dx = A[0] - B[0];
					body.dy = A[1] - B[1];
				} else if (move && P.idle === "hop") {
					// Jubel: hüpft vor Freude
					const env = clamp(th / 400) * envOut;
					body.dy = -30 * Math.abs(Math.sin((Math.PI * th) / 620)) * env;
				} else if (move) {
					// sonst: atmet ruhig
					const env = clamp(th / 500) * envOut;
					body.dy = -20 * Math.sin((2 * Math.PI * th) / 2400) * env;
					theta += 1.4 * Math.sin((2 * Math.PI * th) / 2400 + 1.2) * env;
				}
			} else {
				const sc = motoScene(th, leaveAt, reduce);
				moto = sc.m;
				body = sc.body;
				brille = Object.assign(sc.brille, { name: P.brille });
				if (move) {
					// rollt sanft auf und ab
					const env =
						clamp((th - ENTER) / 400) * (1 - clamp((th - leaveAt) / 150));
					const bob =
						-12 *
						Math.sin((2 * Math.PI * Math.max(0, th - ENTER)) / 1500) *
						env;
					moto.dy += bob;
					body.dy += bob;
					brille.dy += bob;
				}
			}
		} else {
			let out, inn;
			if (reduce) {
				out = clamp(1 - 2 * u);
				inn = clamp(2 * u - 1);
				theta = u < 0.5 ? base(P) : base(N);
			} else {
				// dreht so weit, dass der Körper im Grundwinkel der nächsten Pose landet (rückwärts: andersrum)
				const total = dir * TURNS * 360 + base(N) - base(P);
				theta = base(P) + total * easeInOutBack(u);
				const du = 0.004;
				omega =
					(total * (easeInOutBack(Math.min(1, u + du)) - easeInOutBack(u))) /
					(du * SPIN);
				out = 1 - clamp(u / FADE);
				inn = clamp((u - (1 - FADE)) / FADE);
			}
			if (P.type === "limbs") limbs.push([P.img, out, P.front]);
			else if (P.type === "moto")
				brille = { dx: 0, dy: 0, alpha: out, name: P.brille };
			if (N.type === "limbs") limbs.push([N.img, inn, N.front]);
		}

		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, cv.width, cv.height);
		const drawLimbs = (front) => {
			for (const [name, a, f] of limbs) {
				if (a > 0.001 && !!f === front)
					drawPart(ctx, st, name, {
						angle: theta,
						alpha: a,
						dx: body.dx,
						dy: body.dy,
					});
			}
		};
		drawLimbs(false);
		drawBody(st, theta, omega, body);
		drawLimbs(true);
		if (moto && moto.alpha > 0.001) drawMoto(st, P.img, moto);
		if (brille && brille.alpha > 0.001) {
			drawPart(ctx, st, brille.name, {
				angle: theta,
				alpha: brille.alpha,
				dx: brille.dx,
				dy: brille.dy,
			});
		}
		// Still (auto, a limbs pose without idle movement): nothing changes until
		// the pose ends, so no frames until then (saves battery)
		const still =
			opts.auto && inHold && P.type === "limbs" && !(opts.idle && !reduce);
		if (still) {
			wait = setTimeout(
				() => {
					wait = 0;
					if (!stopped) raf = requestAnimationFrame(frame);
				},
				Math.max(0, P.hold - th),
			);
		} else raf = requestAnimationFrame(frame);
	}

	// nur die Bilder laden, die diese Animation braucht
	const needed = ["body"];
	SEQ.forEach((p) => {
		needed.push(p.img);
		if (p.brille) needed.push(p.brille);
	});
	Promise.all(
		[...new Set(needed)].map((n) =>
			loadImage((images && images[n]) || opts.basePath + FILES[n]).then(
				(im) => {
					img[n] = im;
				},
			),
		),
	).then(() => {
		if (!stopped) raf = requestAnimationFrame(frame);
	});

	const want = () =>
		target !== null ? target : phase === "spin" ? spinTo : cur;
	const api = {
		goTo(j, d) {
			j = index(j);
			wantDir = d || (j >= want() ? 1 : -1);
			target = j;
		},
		next() {
			api.goTo(want() + 1, 1);
		},
		prev() {
			api.goTo(want() - 1, -1);
		},
		play(d) {
			// nochmal abspielen (d: 1 vorwärts, -1 rückwärts)
			if (opts.auto) {
				t0 = null;
				wake();
				return;
			}
			target = want();
			wantDir = d || 1;
			replay = true;
		},
		get pose() {
			return SEQ[want()].name;
		},
		stop() {
			if (stopped) return;
			stopped = true;
			cancelAnimationFrame(raf);
			clearTimeout(wait);
			if (ro) ro.disconnect();
			else window.removeEventListener("resize", resize);
			cv.remove();
		},
	};
	return api;
}

/** Startet alle Elemente mit data-chummli (Wert: Posen mit Komma, leer = alle) als Ladescreen */
export function autoMount(root = document) {
	root.querySelectorAll("[data-chummli]").forEach((el) => {
		if (el.__chummli) return;
		const list = (el.dataset.chummli || "")
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean);
		el.__chummli = mount(el, {
			posen: list.length ? list : POSEN,
			fit: parseFloat(el.dataset.chummliFit) || 0.5,
		});
	});
}
