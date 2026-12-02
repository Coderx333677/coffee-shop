import { prisma } from "@/lib/prisma";
import { createMenuItem, deleteMenuItem, updateMenuItem } from "../actions";

const input =
  "w-full border-0 border-b border-line bg-transparent py-2 text-[14px] text-cream outline-0 transition-colors placeholder:text-dim focus:border-caramel";

export default async function AdminMenu() {
  const items = await prisma.menuItem.findMany({ orderBy: [{ category: "asc" }, { position: "asc" }, { id: "asc" }] });
  const categories = [...new Set(items.map((i) => i.category))];

  return (
    <>
      <h1 className="!mb-2 !text-[32px]">Menu</h1>
      <p className="mb-8">Changes go live on the public site straight away.</p>

      <form action={createMenuItem} className="mb-12 grid grid-cols-[1fr_1.2fr_2fr_90px_80px_auto] items-end gap-4 rounded-[18px] border border-line bg-[rgba(244,234,216,.05)] p-5 max-[900px]:grid-cols-2">
        <label className="text-[11px] uppercase tracking-[.14em] text-dim">Category
          <input className={input} name="category" list="cats" placeholder="Espresso" required />
          <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label className="text-[11px] uppercase tracking-[.14em] text-dim">Name
          <input className={input} name="name" placeholder="Flat White" required maxLength={80} />
        </label>
        <label className="text-[11px] uppercase tracking-[.14em] text-dim">Description
          <input className={input} name="description" placeholder="Ristretto, velvet milk" maxLength={160} />
        </label>
        <label className="text-[11px] uppercase tracking-[.14em] text-dim">Price (£)
          <input className={input} name="price" type="number" step="0.10" min="0" placeholder="3.40" required />
        </label>
        <label className="text-[11px] uppercase tracking-[.14em] text-dim">Order
          <input className={input} name="position" type="number" min="0" defaultValue={0} />
        </label>
        <button className="btn btn-sm" type="submit">Add item</button>
      </form>

      {categories.map((cat) => (
        <section key={cat} className="mb-10">
          <h2 className="!mb-3 !text-[24px] text-mint">{cat}</h2>
          <ul className="divide-y divide-[var(--line)] border-y border-line">
            {items.filter((i) => i.category === cat).map((i) => (
              <li key={i.id} className="py-3">
                <form action={updateMenuItem} className="grid grid-cols-[1.2fr_2fr_90px_70px_auto_auto] items-center gap-4 max-[900px]:grid-cols-2">
                  <input type="hidden" name="id" value={i.id} />
                  <input type="hidden" name="category" value={i.category} />
                  <input className={input} name="name" defaultValue={i.name} required maxLength={80} aria-label="Name" />
                  <input className={input} name="description" defaultValue={i.description} maxLength={160} aria-label="Description" />
                  <input className={input} name="price" type="number" step="0.10" min="0" defaultValue={i.price.toFixed(2)} required aria-label="Price" />
                  <input className={input} name="position" type="number" min="0" defaultValue={i.position} aria-label="Order" />
                  <label className="flex items-center gap-2 text-[12px] text-dim">
                    <input type="checkbox" name="isAvailable" defaultChecked={i.isAvailable} className="accent-[#8fd0b5]" /> Visible
                  </label>
                  <div className="flex gap-2">
                    <button className="btn btn-sm" type="submit">Save</button>
                    <button className="btn btn-ghost btn-sm" type="submit" formAction={deleteMenuItem} formNoValidate>Delete</button>
                  </div>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
