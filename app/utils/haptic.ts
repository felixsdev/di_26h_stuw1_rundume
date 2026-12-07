// A short haptic tick, for state changes the finger should feel: a mood
// level (MoodPill), a toggled chip, a new tab, a value that snaps.
// Android: navigator.vibrate. iOS Safari 17.4+: toggling a hidden switch
// checkbox ticks the Taptic Engine (ticks while dragging may not always
// arrive, one on release does). Elsewhere it does nothing.
// Usage: haptic()

// One hidden switch for the whole app, made on the first tick
let switchLabel: HTMLLabelElement | null = null;
// Clicking the switch fires click events, which may tick again
// (press.client.ts): no tick inside a tick
let ticking = false;

export const haptic = () => {
	if (import.meta.server || ticking) return;
	ticking = true;
	try {
		if (typeof navigator.vibrate === "function") {
			navigator.vibrate(8);
			return;
		}
		if (!switchLabel) {
			switchLabel = document.createElement("label");
			const input = document.createElement("input");
			input.type = "checkbox";
			input.setAttribute("switch", "");
			switchLabel.appendChild(input);
			switchLabel.style.display = "none";
			switchLabel.setAttribute("aria-hidden", "true");
			document.body.appendChild(switchLabel);
		}
		switchLabel.click();
	} catch {
		// Haptics are a bonus, never needed
	} finally {
		ticking = false;
	}
};
