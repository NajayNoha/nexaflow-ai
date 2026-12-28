// Tests the public synthetic demo. May trigger up to two local inferences.
const {chromium}=require("../web/node_modules/playwright"),assert=require("assert/strict");
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"});
try{
const start=Date.now();
await Promise.all([320,390].map(async width=>{
const p=await browser.newPage({viewport:{width,height:800},isMobile:true,hasTouch:true});
p.on("pageerror",e=>console.log(e.message));
p.on("response",r=>{if(r.status()>=400)console.log(r.status(),r.url().split("/")[3])});
await p.goto("https://organic-ghostwhite-otter-86.hostingersite.com");
await p.waitForSelector('output',{state:'attached'});
for(let kind of (width===320?["support","sales"]:["sales","support"]))await p.locator('[data-kind="'+kind+'"]').tap();
await p.waitForFunction(()=>Array.from(document.querySelectorAll("output")).every(o=>/LIVE|SAVED AI RESULT|FIXTURE/.test(o.textContent)),null,{timeout:165000});
let results=await p.locator("output").allInnerTexts();console.log(width,Date.now()-start,results.map(s=>s.slice(0,55)),await p.locator("body").evaluate(b=>b.scrollWidth));
assert.equal(await p.locator("body").evaluate(b=>b.scrollWidth),width);assert.equal(results.length,2);assert.ok(results.every(x=>/^(LIVE|SAVED AI RESULT)/.test(x)));
await p.reload();await p.locator("button").first().tap();await p.waitForFunction(()=>document.querySelector("output").textContent.includes("SAVED AI RESULT"),null,{timeout:5000});
console.log(width,"repeat passed");
console.log("Simulating HTTP 503 for the fixture test");await p.route("**/run",r=>r.fulfill({status:503,body:""}));
await p.locator("button").last().tap();await p.waitForFunction(()=>document.querySelectorAll("output")[1].textContent.includes("FIXTURE"),null,{timeout:5000});console.log(width,"simulated offline fallback passed");
await p.locator("nav a").first().tap();await p.waitForSelector("img");await p.waitForFunction(()=>document.querySelector("img").naturalWidth>0);console.log(width,"tour passed")
}))
}finally{await browser.close()}
})()
