import type {Metadata} from "next";
import "./globals.css";
export const metadata:Metadata={title:"NexaFlow AI | Automation workspace",description:"A portfolio workspace for intelligent business automation."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
