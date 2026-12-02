// Particles and floating score popups: the juice that makes a kill read in a
// still frame. Nothing here touches the simulation — it only decorates it.
export function spawnBurst(state, x, y, color, count, speed = 220) {
  for (let i = 0; i < count; i += 1) {
    const a = state.rng.range(0, Math.PI * 2);
    const v = state.rng.range(speed * 0.3, speed);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: state.rng.range(0.3, 0.7),
      maxLife: 0.7,
      size: state.rng.range(2, 5),
      color,
    });
  }
}

export function spawnPopup(state, x, y, text, color, big = false) {
  state.popups.push({ x, y, text, color, life: 1.0, maxLife: 1.0, big });
}

export function stepParticles(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 1 - 3 * dt;
    pt.vy *= 1 - 3 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const pop of state.popups) {
    pop.y -= 42 * dt;
    pop.life -= dt;
  }
  state.popups = state.popups.filter((pop) => pop.life > 0);
}
