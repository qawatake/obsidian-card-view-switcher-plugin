import test, { type ElectronApplication, expect } from "@playwright/test";
import type { App } from "obsidian";
import {
	closeObsidian,
	launchObsidian,
	settleVaultWindow,
} from "../support/obsidian";

let app: ElectronApplication;

test.beforeEach(async () => {
	app = await launchObsidian();
});

test.afterEach(async () => {
	if (app) await closeObsidian(app);
});

test("normal search ranks file names above a page of folder matches", async () => {
	const window = await app.firstWindow();
	await settleVaultWindow(app, window);

	await window.evaluate(async () => {
		const { vault } = (globalThis as typeof globalThis & { app: App }).app;
		await vault.createFolder("needle-folder");
		await vault.create("needle-folder/needle-a.md", "");
		for (let i = 0; i < 10; i++) {
			await vault.create(`needle-folder/note-${i}.md`, "");
		}
		await vault.create("needle-folder/needle-b.md", "");
	});

	await window.getByLabel("Open command palette", { exact: true }).click();
	const palette = window.locator(":focus");
	await palette.fill("card view switcher");
	await palette.press("Enter");

	const switcher = window.locator(".card-view-switcher-modal");
	await switcher.locator(".prompt-input").fill("'needle");
	const cards = switcher.locator(".card-container");
	const nameMatch = /^needle-folder\/needle-/;
	await expect(cards.first()).toHaveAttribute("data-path", nameMatch);
	await expect(cards.nth(1)).toHaveAttribute("data-path", nameMatch);
	await expect(cards.nth(2)).toHaveAttribute("data-path", /^needle-folder\/note-/);
});
