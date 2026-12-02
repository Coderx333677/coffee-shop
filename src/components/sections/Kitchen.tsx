export function Kitchen() {
  return (
    <section id="kitchen" aria-label="From the kitchen">
      <canvas id="ring" />
      <div className="k-text">
        <p className="eyebrow">From the kitchen</p>
        <h2>
          Made fresh,
          <br />
          every <em>morning</em>
        </h2>
        <p>Real plates from our counter, in 3D. Drag to spin.</p>
      </div>
      <div className="k-hint">DRAG TO SPIN</div>
    </section>
  );
}
