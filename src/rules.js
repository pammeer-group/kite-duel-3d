// Game rules, kept separate from the 3D drawing.
const WIN_SCORE = 3;

// True if line segment a-b crosses segment c-d (seen from the camera).
function crosses(a, b, c, d) {
  const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

// Damage per second to a string. A pulling string cuts much faster.
function damage(attackerPulling, defenderPulling) {
  if (attackerPulling) return defenderPulling ? 22 : 40;
  return 6;
}
