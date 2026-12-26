import {test,expect} from "@playwright/test";
test("fixture sales qualification, review, persistence, and idempotency",async({page})=>{
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Automation overview"})).toBeVisible();
 await page.getByRole("link",{name:"New qualification"}).click();
 await page.getByRole("button",{name:"Load fictional example"}).click();
 await page.getByRole("button",{name:"Qualify lead"}).click();
 await expect(page.getByText("Qualification result",{exact:true})).toBeVisible();
 await expect(page.getByText("70",{exact:true})).toBeVisible();
 await page.getByLabel("Email subject").fill("Edited subject");
 await page.getByRole("button",{name:"Approve draft"}).click();
 await expect(page.getByText("Review saved. No message was sent.")).toBeVisible();
 await page.getByRole("link",{name:"Run history"}).click();
 await expect(page.locator("tbody").getByText("Approved",{exact:true})).toBeVisible();
 await page.reload();
 await page.locator("tbody").getByText("Open").click();
 await expect(page.getByLabel("Email subject")).toHaveValue("Edited subject");
 await page.getByRole("link",{name:"Run history"}).click();
 await expect(page.locator("tbody").getByText("Atlas Fluid Systems (fictional)",{exact:true})).toBeVisible();
 await page.getByRole("link",{name:"Sales AI"}).click();
 await page.getByRole("button",{name:"Load fictional example"}).click();
 await page.getByRole("button",{name:"Qualify lead"}).click();
 await expect(page.getByText("Identical input already exists. Opened the existing run.")).toBeVisible();
 await page.getByRole("link",{name:"Run history"}).click();
 await expect(page.locator("tbody tr")).toHaveCount(1);
});
test("mobile navigation and simulated module are honest",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/");
 await page.getByRole("button",{name:"Open navigation"}).click();
 await page.getByRole("link",{name:"Voice AI",exact:true}).click();
 await expect(page.getByText("SIMULATED · Text receptionist, not live voice")).toBeVisible();
 await expect(page.getByRole("heading",{name:"Voice AI",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Open navigation"}).click();
 await page.getByRole("link",{name:"Sales AI",exact:true}).click();
 await page.getByRole("button",{name:"Load fictional example"}).click();
 await page.getByRole("button",{name:"Qualify lead"}).click();
 await expect(page.getByText("Qualification result",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Open navigation"}).click();
 await page.getByRole("link",{name:"Overview",exact:true}).click();
 await expect(page.locator("tbody").getByText("Atlas Fluid Systems (fictional)",{exact:true})).toBeVisible();
 const width=await page.evaluate(()=>({viewport:window.innerWidth,document:document.documentElement.scrollWidth}));
 expect(width.document).toBeLessThanOrEqual(width.viewport);

});
test("anonymous API does not expose database runs",async({request})=>{
 const response=await request.get("/api/runs");
 expect(response.status()).toBe(401);
});

