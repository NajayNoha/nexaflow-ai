import {test,expect} from "@playwright/test";
test("mobile invoice review, duplicate and export",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/documents");
 await expect(page.getByText(/Fixed extraction rules/)).toBeVisible();
 await page.getByLabel("Synthetic example").selectOption("1");
 const extract=page.getByRole("button",{name:"Extract invoice"});
 await extract.click();
 await expect(page.getByText(/must equal 120/)).toBeVisible();
 const approve=page.getByRole("button",{name:"Approve invoice"});
 await expect(approve).toBeDisabled();
 await expect(page.getByText("Export CSV")).toHaveCount(0);
 await page.getByLabel("Total",{exact:true}).fill("120.00");
 await approve.click();
 await expect(page.getByText("Invoice approved.")).toBeVisible();
 await extract.click();
 await expect(page.getByText(/Duplicate detected/)).toBeVisible();
 await page.reload();
 await page.getByRole("button",{name:/R-12.*approved/}).click();
 await expect(page.getByLabel("Total",{exact:true})).toHaveValue("120.00");
 const download=page.waitForEvent("download");
 await page.getByRole("button",{name:"Export CSV"}).click();
 expect((await download).suggestedFilename()).toMatch(/\.csv$/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test("private invoice routes reject anonymous access",async({request})=>{
 for(const method of ["GET","POST","PATCH"])expect((await request.fetch("/api/invoices",{method})).status()).toBe(401);
});
