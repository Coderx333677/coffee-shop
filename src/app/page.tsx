import { SiteShell } from "@/components/SiteShell";
import { Hero } from "@/components/sections/Hero";
import { Marquee } from "@/components/sections/Marquee";
import { Story } from "@/components/sections/Story";
import { Pairing } from "@/components/sections/Pairing";
import { Space } from "@/components/sections/Space";
import { Kitchen } from "@/components/sections/Kitchen";
import { MenuSection } from "@/components/sections/MenuSection";
import { Visit } from "@/components/sections/Visit";
import { getMenu } from "@/lib/menu";

// Re-fetch the menu from the database at most every 5 minutes (ISR); admin edits revalidate instantly
export const revalidate = 300;

export default async function Home() {
  const menu = await getMenu();

  return (
    <SiteShell>
      <Hero />
      <Marquee />
      <Story />
      <Pairing />
      <Space />
      <Kitchen />
      <MenuSection menu={menu} />
      <Visit />
    </SiteShell>
  );
}
