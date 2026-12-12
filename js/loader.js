/* SAYED loader – circular red ring fills over DURATION ms (no numbers);
   the 3D character's eyes and head follow the ring's leading tip. Fires "loader:done". */
(() => {
  const DURATION = 2000;
  const root = document.documentElement;
  const loader = document.getElementById('loader');
  const prog = document.getElementById('lprog');
  const stage = document.getElementById('lstage');
  const pL = document.getElementById('lpL'), pR = document.getElementById('lpR');
  const R = 140, C = 2 * Math.PI * R;
  prog.style.strokeDasharray = C;
  prog.style.strokeDashoffset = C;

  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const gL = document.getElementById('lgL'), gR = document.getElementById('lgR');
  const eyes = [{ el: pL, x: 124, y: 158 }, { el: pR, x: 176, y: 158 }];
  let start = 0;

  function frame(t) {
    if (!start) start = t;
    const raw = Math.min((t - start) / DURATION, 1);
    const p = ease(raw);
    prog.style.strokeDashoffset = C * (1 - p);

    // leading tip of the ring (SVG coords)
    const a = -Math.PI / 2 + p * 2 * Math.PI;
    const tx = 150 + R * Math.cos(a), ty = 150 + R * Math.sin(a);

    // pupils look at the tip
    eyes.forEach((e) => {
      const dx = tx - e.x, dy = ty - e.y, len = Math.hypot(dx, dy) || 1;
      e.el.setAttribute('transform', 'translate(' + (dx / len * 6).toFixed(2) + ' ' + (dy / len * 4.5).toFixed(2) + ')');
    });

    // lens glints slide toward the tip
    const gt = 'translate(' + (Math.cos(a) * 6).toFixed(2) + ' ' + (Math.sin(a) * 2).toFixed(2) + ')';
    gL.setAttribute('transform', gt); gR.setAttribute('transform', gt);

    // head turns slightly toward the tip (3D tilt)
    const nx = Math.cos(a), ny = Math.sin(a);
    stage.style.transform = 'rotateY(' + (nx * 14).toFixed(2) + 'deg) rotateX(' + (-ny * 10).toFixed(2) + 'deg)';

    if (raw < 1) return requestAnimationFrame(frame);
    stage.style.transform = 'rotateY(0deg) rotateX(0deg)';
    setTimeout(finish, 180);
  }
  function finish() {
    loader.classList.add('done');
    root.classList.remove('is-loading');
    window.dispatchEvent(new Event('loader:done'));
    setTimeout(() => loader.remove(), 600);
  }
  requestAnimationFrame(frame);
})();
