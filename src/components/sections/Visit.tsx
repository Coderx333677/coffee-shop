import { ReservationForm } from "@/components/ReservationForm";

const card =
  "vcard fade rounded-[22px] border border-line bg-[rgba(244,234,216,.05)] p-[34px] backdrop-blur-[10px] hover:border-mint ![transition:transform_.4s_cubic-bezier(.16,1,.3,1),border-color_.3s]";
const row = "flex justify-between gap-3 border-b border-line py-[9px] text-[14px]";
const val = "text-right font-medium text-cream";
const h3 = "mb-[18px] font-serif text-[30px] font-normal text-mint";

export function Visit() {
  return (
    <section
      id="visit"
      className="flex min-h-[100svh] flex-col justify-center bg-[linear-gradient(180deg,transparent,rgba(12,8,5,.9)_40%)] px-[4vw] pb-0 pt-[10vh] max-[900px]:px-[5vw] max-[900px]:pb-[4vh] max-[900px]:pt-[12vh]"
    >
      <div className="cards grid grid-cols-3 gap-5 max-[900px]:grid-cols-1" data-reveal>
        <div className={card}>
          <h3 className={h3}>Hours</h3>
          <p className={row}>Mon – Fri<b className={val}>7:00 – 18:00</b></p>
          <p className={row}>Saturday<b className={val}>8:00 – 17:00</b></p>
          <p className={row}>Sunday<b className={val}>8:00 – 16:00</b></p>
        </div>
        <div className={card}>
          <h3 className={h3}>Find us</h3>
          <p className={row}>Lake Street 14<b className={val}>Corner of Mill Lane</b></p>
          <p className={row}>Phone<b className={val}>+1 555 014 2200</b></p>
          <p className={row}>Hello<b className={val}>hello@lakestreet.coffee</b></p>
        </div>
        <ReservationForm className={`${card} relative`} />
      </div>

      <h2
        aria-hidden="true"
        className="mb-0 mt-[5vh] whitespace-nowrap text-center text-[clamp(60px,13vw,220px)] leading-[.9] text-transparent [-webkit-text-stroke:1px_rgba(244,234,216,.22)]"
      >
        Lake Street
      </h2>
      <footer className="mt-[4vh] flex flex-wrap justify-between gap-2.5 border-t border-line py-[30px] text-[12px] text-dim">
        <span>© {new Date().getFullYear()} Lake Street Coffee</span>
        <span>
          <a href="/login" className="transition-colors hover:text-cream">Account</a>
          <span className="mx-2">·</span>
          Brewed slowly, scrolled smoothly.
        </span>
      </footer>
    </section>
  );
}
