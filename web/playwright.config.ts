import {defineConfig} from "@playwright/test";
// Opt into an independently started browser-only fixture preview on 3108.
// Check /api/health before use: database_configured must be false.
const preview=process.env.PLAYWRIGHT_USE_PREVIEW==="1";
export default defineConfig({
 testDir:"./tests",use:{baseURL:preview?"http://127.0.0.1:3108":"http://127.0.0.1:3107",viewport:{width:1440,height:1000},launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:undefined},
 webServer:preview?undefined:{command:"npm run dev -- --hostname 127.0.0.1 --port 3107",env:{AI_MODE:"fixture",DOCUMENT_AI_MODE:"fixture",WORKFLOW_MODE:"direct",NEXT_PUBLIC_SUPABASE_URL:"",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:""},url:"http://127.0.0.1:3107",reuseExistingServer:false,timeout:120000}
});
