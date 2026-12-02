import { CATEGORY_ORDER, FALLBACK_MENU, type Menu } from "@/data/menu";
import { isDbConfigured, prisma } from "@/lib/prisma";

/** Loads the menu from Neon via Prisma, falling back to the bundled menu if anything goes wrong. */
export async function getMenu(): Promise<Menu> {
  if (!isDbConfigured) return FALLBACK_MENU;

  try {
    const rows = await prisma.menuItem.findMany({
      where: { isAvailable: true },
      orderBy: [{ position: "asc" }, { id: "asc" }],
    });
    if (!rows.length) return FALLBACK_MENU;

    const grouped: Menu = {};
    for (const row of rows) {
      (grouped[row.category] ??= []).push({
        name: row.name,
        description: row.description,
        price: row.price.toFixed(2),
      });
    }

    // Known categories first (in their usual order), then any new ones alphabetically
    const known = CATEGORY_ORDER.filter((c) => grouped[c]);
    const extra = Object.keys(grouped).filter((c) => !CATEGORY_ORDER.includes(c)).sort();
    return Object.fromEntries([...known, ...extra].map((c) => [c, grouped[c]]));
  } catch (e) {
    console.error("[menu] database error, using fallback:", e instanceof Error ? e.message : e);
    return FALLBACK_MENU;
  }
}
