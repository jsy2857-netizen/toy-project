import { expect, test } from "@playwright/test";

test("로그인하지 않으면 어느 주소든 서비스 이름과 로그인 창이 먼저 보인다", async ({ page }) => {
  await page.goto("/themes/방산");

  await expect(page).toHaveTitle("국장클라쓰 · 테마주 맛집");
  await expect(page).toHaveURL(/\/auth\/login\?next=/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("국장클라쓰");
  await expect(page.getByText("테마주 맛집")).toBeVisible();
  await expect(page.getByRole("button", { name: "로그인" })).toBeVisible();
  await expect(page.getByRole("link", { name: "회원 가입" })).toBeVisible();
});
