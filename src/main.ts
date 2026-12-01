import {Component, Plugin} from 'obsidian';

const BLUR_ON_UNFOCUS_CONTEXTS = [
	".metadata-container",
	".search-input-container",
	".document-search-container",
];

export default class ClearFocus extends Plugin {
	private readonly windows = new Map<Window, Component>();
	private unloaded = true;

	onload() {
		this.unloaded = false;
		this.registerWindowFocus();
	}

	onunload() {
		this.unloaded = true;
		this.windows.clear();
	}

	private registerWindowFocus(): void {
		const {workspace} = this.app;
		this.registerWindow(window);
		this.registerEvent(workspace.on("window-open", (_, win) => {
			this.registerWindow(win);
		}));
		this.registerEvent(workspace.on("window-close", (_, win) => {
			this.unregisterWindow(win);
		}));
		workspace.onLayoutReady(() => this.registerExistingWindows());
	}

	private registerExistingWindows(): void {
		if (this.unloaded) {
			return;
		}
		this.app.workspace.iterateAllLeaves(leaf => {
			this.registerWindow(leaf.getContainer().win);
		});
	}

	private registerWindow(win: Window): void {
		if (this.windows.has(win)) {
			return;
		}

		const component = this.addChild(new Component());
		component.registerDomEvent(win, "blur", () => this.clearFocusedField(win));
		this.windows.set(win, component);
	}

	private unregisterWindow(win: Window): void {
		const component = this.windows.get(win);
		if (!component) {
			return;
		}

		this.removeChild(component);
		this.windows.delete(win);
	}

	private clearFocusedField(win: Window): void {
		const element = win.document.activeElement;
		if (!element?.instanceOf(HTMLElement)) {
			return;
		}

		if (!element.matches("input, textarea, [contenteditable='true']")) {
			return;
		}

		const isInBlurContext = BLUR_ON_UNFOCUS_CONTEXTS.some(
			selector => element.closest(selector) !== null
		);
		if (isInBlurContext) {
			element.blur();
		}
	}
}
