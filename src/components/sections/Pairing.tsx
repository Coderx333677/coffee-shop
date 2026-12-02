export function Pairing() {
  return (
    <section className="wide" id="pairing">
      <div className="head" data-reveal>
        <p className="eyebrow fade">The perfect pairing</p>
        <h2>
          <span className="line">
            <span>
              Coffee, meet <em>croissant</em>
            </span>
          </span>
        </h2>
      </div>
      <div className="frame">
        <div
          className="media"
          data-video="/assets/scene-02-perfect-pairing.mp4"
          data-video-m="/assets/scene-02-perfect-pairing-m.mp4"
          data-radius="0"
          data-dark="0"
        />
        <div className="tag t1" data-reveal>
          <span className="fade">Flat white · £3.40</span>
        </div>
        <div className="tag t2" data-reveal>
          <span className="fade">Butter croissant · £2.80</span>
        </div>
        <div className="tag t3" data-reveal>
          <span className="fade">Made fresh daily</span>
        </div>
      </div>
      <p className="caption fade" data-reveal>
        Laminated overnight, baked at six. Ask for a warm cinnamon roll with brown butter glaze — it disappears by
        ten.
      </p>
    </section>
  );
}
