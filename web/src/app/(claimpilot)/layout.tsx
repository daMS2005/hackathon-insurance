import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import ClaimPilot from "./claimpilot";

const sans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500", "600"] });

// Shared by /insured and /adjuster, so the demo claim's state survives switching sides.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${sans.variable} ${mono.variable} bg-paper font-sans text-ink tabular-nums`}>
      <ClaimPilot>{children}</ClaimPilot>
    </div>
  );
}
