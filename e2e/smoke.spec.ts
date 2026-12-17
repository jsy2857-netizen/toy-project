import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 유망 테마 제목이 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("유망 테마");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("이번 주 유망 테마");
});
