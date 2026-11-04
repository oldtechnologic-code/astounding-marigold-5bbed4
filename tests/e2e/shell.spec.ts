import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const locale of ["fr", "ar", "en"] as const) {
  test(`${locale} localized shell renders and passes axe`, async ({
    page,
  }, testInfo) => {
    await page.goto(`/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      locale === "ar" ? "rtl" : "ltr",
    );
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Ahmed Red Cars" }),
    ).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.screenshot({
        path: testInfo.outputPath(`phase-1-${locale}-${width}.png`),
        fullPage: true,
      });
    }

    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);

    await page.setViewportSize({ width: 390, height: 844 });
    const menuButton = page.getByRole("button", {
      name:
        locale === "fr"
          ? "Ouvrir le menu"
          : locale === "ar"
            ? "فتح القائمة"
            : "Open menu",
    });
    await menuButton.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page
      .getByRole("button", {
        name:
          locale === "fr"
            ? "Fermer le menu"
            : locale === "ar"
              ? "إغلاق القائمة"
              : "Close menu",
      })
      .click();
    await expect(page.getByRole("dialog")).toBeHidden();
  });
}
