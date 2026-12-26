import type { NextConfig } from "next";
const config: NextConfig = {outputFileTracingIncludes:{"/api/payments":["./scripts/embed.py"],"/api/knowledge":["./scripts/embed.py","./scripts/read_invoice.py"],"/api/invoices":["./scripts/read_invoice.py"]}};
export default config;
