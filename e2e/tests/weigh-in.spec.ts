import { expect, Page, test } from "@playwright/test";
import { onboard, signIn } from "./test-login";

// A fixed zone, so "today" and "yesterday" are the browser's local dates (ADR-0008). Service
// workers are blocked because requests they make bypass page.route, which fakes a failed save.
test.use({ timezoneId: "Europe/Berlin", serviceWorkers: "block" });

/** The browser's local date `daysAgo` days back, as the date picker takes it (YYYY-MM-DD). */
async function localDate(page: Page, daysAgo: number): Promise<string> {
  return page.evaluate((days) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }, daysAgo);
}

test("weigh in from home: two taps, a same-day replace with undo, and a past date", async ({
  page,
}) => {
  await signIn(page, "Alice");
  await onboard(page); // 80 kg, metric: today's first weigh-in.
  const latest = page.getByTestId("latest-weight");
  await expect(latest).toHaveText("Weight 80 kg · today");

  // Two taps: Weigh in, then Save; the sheet opens on the latest weigh-in, +0.1 kg per step.
  await page.getByTestId("weigh-in").click();
  const sheet = page.getByTestId("weigh-in-sheet");
  await expect(sheet.locator("output")).toHaveText("80");
  await sheet.getByRole("button", { name: "Increase weight" }).click();
  await sheet.getByRole("button", { name: "Increase weight" }).click();
  await expect(page.getByTestId("weigh-in-replaces")).toHaveText(
    "Replaces today's 80 kg",
  );
  await page.getByTestId("save-weigh-in").click();

  // Replaced, and the UI says so, with undo.
  await expect(latest).toHaveText("Weight 80.2 kg · today");
  await expect(page.getByTestId("undo-toast")).toContainText(
    "Replaced the earlier 80 kg",
  );
  await expect(page.getByTestId("weigh-in")).toBeFocused();

  // Undo puts the earlier weight back, on the server too.
  await page
    .getByTestId("undo-toast")
    .getByRole("button", { name: "Undo" })
    .click();
  await expect(latest).toHaveText("Weight 80 kg · today");
  await page.reload();
  await expect(latest).toHaveText("Weight 80 kg · today");

  // A forgotten weigh-in from yesterday, typed on the keypad: the latest stays today's.
  await page.getByTestId("weigh-in").click();
  await page.getByTestId("type-weight").click();
  for (const key of ["8", "1", ".", "5"]) {
    await sheet
      .locator("app-keypad")
      .getByRole("button", { name: key, exact: true })
      .click();
  }
  await page.getByTestId("weigh-in-date").fill(await localDate(page, 1));
  await page.getByTestId("save-weigh-in").click();
  await expect(page.getByTestId("undo-toast")).toContainText("Weigh-in saved");
  await expect(latest).toHaveText("Weight 80 kg · today");

  const weighIns = await (await page.request.get("/api/weigh-ins")).json();
  expect(weighIns).toMatchObject([
    { localDate: await localDate(page, 0), weightKg: 80 },
    { localDate: await localDate(page, 1), weightKg: 81.5 },
  ]);
});

test("a weigh-in that fails to save is rolled back with a message", async ({
  page,
}) => {
  await signIn(page, "Bob");
  await onboard(page);
  const latest = page.getByTestId("latest-weight");
  await expect(latest).toHaveText("Weight 80 kg · today");

  // The server is slow, then refuses: the new weight shows meanwhile, then goes.
  let refuse!: () => void;
  const refused = new Promise<void>((resolve) => (refuse = resolve));
  await page.route("**/api/weigh-ins", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await refused;
    await route.fulfill({ status: 500 });
  });

  await page.getByTestId("weigh-in").click();
  await page.getByRole("button", { name: "Decrease weight" }).click();
  await page.getByTestId("save-weigh-in").click();
  await expect(latest).toHaveText("Weight 79.9 kg · today");

  refuse();
  await expect(page.getByTestId("failure-toast")).toContainText(
    "Couldn't save your weigh-in",
  );
  await expect(latest).toHaveText("Weight 80 kg · today");
});
