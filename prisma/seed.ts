import { PrismaClient } from "@prisma/client";
import { FALLBACK_MENU } from "../src/data/menu";

const prisma = new PrismaClient();

async function main() {
  if ((await prisma.menuItem.count()) > 0) {
    console.log("Menu already seeded — skipping.");
    return;
  }
  const rows = Object.entries(FALLBACK_MENU).flatMap(([category, items]) =>
    items.map((item, position) => ({ category, name: item.name, description: item.description, price: item.price, position })),
  );
  await prisma.menuItem.createMany({ data: rows });
  console.log(`Seeded ${rows.length} menu items.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
