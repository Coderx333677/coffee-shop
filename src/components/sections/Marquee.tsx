const TEXT = "Single origin ✦ Fresh croissants ✦ Latte art ✦ Cinnamon rolls ✦ Slow bar ✦ ";

export function Marquee() {
  return (
    <div className="marquee" aria-hidden="true">
      <div data-speed="0.25">
        {[0, 1, 2].map((i) => (
          <span key={i}>{TEXT}</span>
        ))}
      </div>
    </div>
  );
}
