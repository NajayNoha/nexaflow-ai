import {test,expect} from "@playwright/test";
test("Support fixture escalation, editing, persistence and priority filters",async({page})=>{
 await page.goto("/support");
 await expect(page.getByText(/FIXTURE · Fixed rules/)).toBeVisible();
 await page.getByLabel("Synthetic example").selectOption("1");
 await page.getByRole("button",{name:"Triage ticket"}).click();
 await expect(page.getByText(/Escalation required/)).toBeVisible();
 await page.getByLabel("Reply draft").fill("Thank you for the incident report.");
 await page.getByRole("button",{name:"Approve draft"}).click();
 await page.reload();
 await page.getByRole("button",{name:/Checkout outage.*approved/}).click();
 await expect(page.getByLabel("Reply draft")).toHaveValue("Thank you for the incident report.");
 await page.getByLabel("Synthetic example").selectOption("0");
 await page.getByRole("button",{name:"Triage ticket"}).click();
 await expect(page.getByText(/Escalation required/)).toHaveCount(0);
 await page.getByLabel("Priority").selectOption("urgent");
 await expect(page.getByRole("button",{name:/Delivery timing/})).toHaveCount(0);
});
test("private endpoints reject anonymous calls",async({request})=>{
 for(const path of ["support","internal/process","internal/complete"]){
  expect((await request.post("/api/"+path,{data:{}})).status()).toBe(401);
 }
});
