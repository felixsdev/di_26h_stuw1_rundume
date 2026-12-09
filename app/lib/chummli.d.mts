// Typen für chummli.mjs (für TypeScript-Projekte)
export type ChummliPose =
	"seifenblasen" | "jubel" | "motorrad" | "meditation" | "handstand";
export const POSEN: ChummliPose[];
export interface ChummliOptions {
	/** Welche Posen (Standard: alle, in dieser Reihenfolge) */
	posen?: ChummliPose[];
	/** true = läuft von selbst durch die Posen, false = gesteuert mit goTo/next/prev */
	auto?: boolean;
	/** Erste Pose (Name oder Nummer in der Liste) */
	start?: ChummliPose | number;
	/** true = dreht sich beim Start erst in die Pose hinein (nur bei auto: false) */
	intro?: boolean;
	/** Wird aufgerufen, sobald die Intro-Drehung in der Pose ankommt */
	onIntroEnd?: () => void;
	/** false (Standard) = Posen stehen still; true = bewegen sich leicht */
	idle?: boolean;
	/** Wie gross Chummli im Feld ist (0.5 = füllt es) */
	fit?: number;
	/** Wo die Bilder liegen (Standard "/chummli/") */
	basePath?: string;
	/** Text für Screenreader */
	label?: string;
}
export interface Chummli {
	/** Zur Pose drehen. direction: 1 vorwärts, -1 rückwärts */
	goTo(pose: ChummliPose | number, direction?: 1 | -1): void;
	next(): void;
	prev(): void;
	/** Nochmal abspielen (direction: 1 vorwärts, -1 rückwärts) */
	play(direction?: 1 | -1): void;
	readonly pose: ChummliPose;
	/** Animation beenden und Canvas entfernen */
	stop(): void;
}
export function mount(element: HTMLElement, options?: ChummliOptions): Chummli;
/** Startet alle Elemente mit data-chummli (Wert: Posen mit Komma, leer = alle) */
export function autoMount(root?: ParentNode): void;
