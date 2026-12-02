import { delay } from "@/lib/utils";

const STATS = [
  { value: 2016, label: "established" },
  { value: 9, label: "origins a year" },
  { value: 60, label: "°C milk, always" },
];

export function Story() {
  return (
    <section className="split" id="story">
      <div className="col" data-reveal>
        <p className="eyebrow fade">Our story</p>
        <h2>
          <span className="line">
            <span>A cup is a</span>
          </span>
          <span className="line">
            <span style={delay(".1s")}>
              small <em>ceremony</em>
            </span>
          </span>
        </h2>
        <p className="fade" style={delay(".25s")}>
          We opened Lake Street in 2016 with one espresso machine, one grinder and a stubborn belief that coffee
          tastes better when nobody is in a hurry. Every bean is roasted in small batches and every cup is poured by
          hand.
        </p>
        <p className="fade" style={delay(".35s")}>
          Our mint-green ceramics are made for us by a potter two streets away. They hold the heat, and the heart in
          your latte, a little longer.
        </p>
        <div className="stats fade" style={delay(".45s")}>
          {STATS.map((s) => (
            <div key={s.label}>
              <strong data-count={s.value}>0</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="cup-anchor" />
    </section>
  );
}
