import { delay } from "@/lib/utils";

export function Space() {
  return (
    <section className="wide" id="space">
      <div className="head" data-reveal>
        <p className="eyebrow fade">Inside Lake Street</p>
        <h2>
          <span className="line">
            <span>Light, brick, steel</span>
          </span>
          <span className="line">
            <span style={delay(".1s")}>
              and long <em>wooden tables</em>
            </span>
          </span>
        </h2>
        <p className="fade" style={delay(".25s")}>
          Floor-to-ceiling windows, pendant lamps and a brunch table that always has room for one more.
        </p>
      </div>
      <div className="frame tall">
        <div
          className="media"
          data-video="/assets/scene-03-inside-lake-street.mp4"
          data-video-m="/assets/scene-03-inside-lake-street-m.mp4"
          data-radius="0"
          data-dark="0"
        />
      </div>
    </section>
  );
}
