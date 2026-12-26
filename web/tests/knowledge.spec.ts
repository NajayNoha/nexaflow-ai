import {test,expect} from "@playwright/test";
test("keyword fixture has citations, abstention, persistence and delete",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/knowledge");
 await expect(page.getByText(/Browser keyword matching/)).toBeVisible();
 await page.getByLabel("Synthetic example").selectOption("0");
 await page.getByRole("button",{name:"Index document"}).click();
 await page.getByRole("button",{name:"Find answer"}).click();
 await page.locator("summary").click();
 await expect(page.locator("details p")).toContainText("30 days");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.reload();
 await page.getByLabel("Question").fill("Ocean currents");
 await page.getByRole("button",{name:"Find answer"}).click();
 await expect(page.getByText(/Insufficient evidence/)).toBeVisible();
 page.once("dialog",d=>d.accept());
 await page.getByRole("button",{name:/Delete Returns/}).click();
 await expect(page.getByText("No documents indexed yet.")).toBeVisible();
});
test("anonymous users cannot access vector endpoints",async({request})=>{
 for(const method of ["GET","POST","DELETE"])expect((await request.fetch("/api/knowledge",{method})).status()).toBe(401);
});
