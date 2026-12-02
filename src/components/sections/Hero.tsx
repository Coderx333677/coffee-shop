import { delay } from "@/lib/utils";

export function Hero() {
  return (
    <section className="hero" id="top">
      <div
        className="media"
        data-video="/assets/scene-01-coffee-ritual.mp4"
        data-video-m="/assets/scene-01-coffee-ritual-m.mp4"
        data-radius="0"
        data-dark="0.12"
        data-zoom="1.05"
      />
      <div className="hero-in" data-reveal>
        <p className="eyebrow fade">Specialty coffee · Lake Street</p>
        <h1>
          <span className="line">
            <span>Slow mornings,</span>
          </span>
          <span className="line">
            <span style={delay(".12s")}>
              <em>poured</em> right.
            </span>
          </span>
        </h1>
        <p className="lede fade" style={delay(".4s")}>
          Small-batch roasts, laminated pastries and a room made for lingering. Scroll in — we saved you a seat.
        </p>
        <div className="row fade" style={delay(".55s")}>
          <a className="btn" href="#menu" data-go>
            See the menu
          </a>
          <a className="btn btn-ghost" href="#space" data-go>
            Step inside
          </a>
        </div>
      </div>
      <div className="cue">
        <span />
      </div>
    </section>
  );
}
