import {test,expect} from "@playwright/test";
test("text simulation: explicit confirmation, cancellation, replay and persistence",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/voice");
 await expect(page.getByText(/Text receptionist, not live voice/)).toBeVisible();
 await page.getByRole("button",{name:"Start text session"}).click();
 const send=async(value:string)=>{await page.getByLabel("Your reply").fill(value);await page.getByRole("button",{name:"Send reply"}).click();};
 for(const value of ["Demo A","website","1","yes"])await send(value);
 await expect(page.getByText("Type exactly CONFIRM to save, or BACK.")).toBeVisible();
 await expect(page.getByText("No confirmed bookings yet.")).toBeVisible();
 await page.getByRole("button",{name:"Stop session"}).click();
 await expect(page.getByText("No confirmed bookings yet.")).toBeVisible();
 await page.getByRole("button",{name:"Start text session"}).click();
 for(const value of ["Demo A","website","1","CONFIRM"])await send(value);
 await expect(page.getByRole("status")).toContainText("Simulated booking saved");
 await page.reload();
 await expect(page.locator("tbody tr")).toHaveCount(1);
 await page.getByRole("button",{name:"Start text session"}).click();
 for(const value of ["Demo B","support","1"])await send(value);
 await expect(page.getByText("This slot already has a simulated booking in your workspace.")).toBeVisible();
 await expect(page.locator("tbody tr")).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test("anonymous booking APIs fail closed",async({request})=>{
 for(const method of ["GET","POST"])expect((await request.fetch("/api/voice/bookings",{method})).status()).toBe(401);
});
