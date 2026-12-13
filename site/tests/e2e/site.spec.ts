import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "docs", "screenshots");

async function assertNoSeriousAxeViolations(page: import("@playwright/test").Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  expect(serious, `Axe violations on ${label}: ${JSON.stringify(serious, null, 2)}`).toEqual([]);
}

test.describe("Breakpoint site end-to-end", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("public home and auth pages pass axe and capture desktop/phone theme screenshots", async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Rank trace-derived");
    await expect(page.getByTestId("use-case-slide")).toBeVisible();

    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark");
    });
    await page.waitForTimeout(250);
    await assertNoSeriousAxeViolations(page, "home-dark");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "home-desktop-dark.png"), fullPage: true });

    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "light");
    });
    await page.waitForTimeout(250);
    await assertNoSeriousAxeViolations(page, "home-light");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "home-desktop-light.png"), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark");
    });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "home-mobile-dark.png"), fullPage: true });

    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "light");
    });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "home-mobile-light.png"), fullPage: true });

    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of ["/privacy", "/terms", "/ai", "/sign-in", "/sign-up"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await assertNoSeriousAxeViolations(page, route);
    }
  });

  test("guest demo explores library, nested folders, feature pages, read-only guard, and copilot cap", async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByRole("link", { name: "Try the demo" }).first().click();
    await page.waitForURL("**/app");
    await expect(page.getByRole("heading", { name: "Workspace dashboard" })).toBeVisible();
    await assertNoSeriousAxeViolations(page, "app-dashboard");

    const guestWriteStatus = await page.evaluate(async () => {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "folder", name: "Should fail" })
      });
      return res.status;
    });
    expect(guestWriteStatus).toBe(403);

    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "app-desktop-dark.png"), fullPage: true });
    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "app-desktop-light.png"), fullPage: true });

    for (const route of [
      "/app/library",
      "/app/library/guest-folder-campaigns",
      "/app/discovery",
      "/app/discovery/ranked-seed-1234-b20",
      "/app/timeline",
      "/app/timeline/ranked-seed-1234-b20",
      "/app/scenarios",
      "/app/scenarios/ranked-seed-1234-b20",
      "/app/reports",
      "/app/reports/ranked-seed-1234-b20",
      "/app/settings"
    ]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await assertNoSeriousAxeViolations(page, route);
    }

    await page.goto("/app/ask");
    await page
      .getByPlaceholder("Ask for a chronology summary, invariant breakdown, or next fault to try...")
      .fill("Summarize the stock-never-negative failure and suggest the next fault.");
    await page.getByRole("button", { name: "Ask copilot" }).click();
    await expect(page.getByTestId("copilot-answer")).toContainText("stock-never-negative");
    await assertNoSeriousAxeViolations(page, "app-ask");
  });

  test("sign-up, sign-out, sign-in, and writable personal library work end-to-end", async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/sign-up");
    const uniqueEmail = `qa-${Date.now()}@breakpoint.test`;
    await page.getByLabel("Name").fill("QA Engineer");
    await page.getByLabel("Email").fill(uniqueEmail);
    await page.getByLabel("Password").fill("BreakpointTest123!");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL("**/app", { timeout: 20000 });
    await expect(page.getByRole("heading", { name: "Workspace dashboard" })).toBeVisible();

    await page.goto("/app/library");
    await expect(page.getByText("Getting started")).toBeVisible();
    await page.getByPlaceholder("New folder name...").fill("Incident drills");
    await page.getByRole("button", { name: "Create folder" }).click();
    await expect(page.getByText("Incident drills")).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/");

    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(uniqueEmail);
    await page.getByLabel("Password").fill("BreakpointTest123!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/app", { timeout: 20000 });
    await expect(page.getByRole("heading", { name: "Workspace dashboard" })).toBeVisible();
  });
});
