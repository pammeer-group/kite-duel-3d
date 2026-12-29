const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
document.body.prepend(renderer.domElement);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.position.z = Math.max(18, 16 / camera.aspect); // fit narrow phones
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function mesh(geometry, color, x, y, z) {
  const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}

// Lights
scene.add(new THREE.HemisphereLight(0xffd9b0, 0x302050, 1));
scene.fog = new THREE.Fog(0xc9678a, 30, 75);

// City: three layers of buildings with lit windows
function facade(base) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  for (let x = 6; x < 60; x += 16) for (let y = 6; y < 60; y += 16) {
    g.fillStyle = Math.random() < 0.35 ? '#ffd27a' : '#1b1730';
    g.fillRect(x, y, 7, 9);
  }
  return new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) });
}
const walls = ['#70465f', '#8a5560', '#4f416b'].map(facade);
for (let layer = 0; layer < 3; layer++) {
  for (let x = -40; x <= 40; x += 3.2) {
    const h = 1.5 + Math.random() * 3 + layer;
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.8, h, 2.5), walls[(Math.random() * 3) | 0]);
    b.position.set(x + layer, -10 + h / 2, -3 - layer * 6);
    scene.add(b);
  }
}
mesh(new THREE.SphereGeometry(3, 32, 16), 0xffe29a, 12, 3, -30);

// Distant festival kites
const festival = [];
for (let i = 0; i < 14; i++) {
  const k = mesh(new THREE.PlaneGeometry(0.7, 0.7), [0xffd23f, 0xff6b6b, 0x7bdff2, 0xb2f7a0][i % 4],
    Math.random() * 40 - 20, Math.random() * 10 - 1, -10 - Math.random() * 12);
  k.rotation.z = Math.PI / 4;
  festival.push({ k, x: k.position.x, y: k.position.y, phase: i });
}

// Sound, generated in the browser (no audio files)
let audio;
function beep(freq, duration, volume = 0.08) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  g.gain.setValueAtTime(volume, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  o.connect(g); g.connect(audio.destination);
  o.start(); o.stop(audio.currentTime + duration);
}

// AI settings: tracking speed, pull threshold (lower pulls more often)
const LEVELS = [{ speed: 0.5, pull: 0.7 }, { speed: 0.9, pull: 0.2 }, { speed: 1.4, pull: -0.3 }];
let level = LEVELS[1], wind = 0, scrape = 0, fallen = null;

function makeKite(color, anchorX) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.1); shape.lineTo(0.9, 0); shape.lineTo(0, -1.1); shape.lineTo(-0.9, 0);
  const body = mesh(new THREE.ShapeGeometry(shape), color, anchorX, 1, 0);
  // Spine, bow and tail
  const line = (pts, c) => body.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p[0], p[1], 0.02))), new THREE.LineBasicMaterial({ color: c })));
  line([[0, 1.1], [0, -1.1]], 0x222222);
  line([[-0.9, 0], [-0.45, 0.45], [0, 0.6], [0.45, 0.45], [0.9, 0]], 0x222222);
  line([[0, -1.1], [0.25, -1.6], [-0.2, -2.1], [0.2, -2.6]], color);
  const anchor = new THREE.Vector3(anchorX, -7, 0);
  const string = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff }));
  string.frustumCulled = false;
  scene.add(string);
  return { body, anchor, string, home: anchorX, hp: 100, pulling: false, score: 0 };
}
const player = makeKite(0x17a398, -4);
const rival = makeKite(0xd7263d, 4);
const target = player.body.position.clone();
const keys = {};
let playing = false, last = 0, time = 0;

function newRound() {
  for (const k of [player, rival]) {
    k.hp = 100;
    k.body.position.set(k.home, 1, 0);
  }
  target.copy(player.body.position);
}

function endRound(winner) {
  winner.score++;
  const loser = winner === player ? rival : player;
  if (fallen) scene.remove(fallen);
  fallen = loser.body.clone();
  scene.add(fallen);
  beep(winner === player ? 880 : 180, 0.7, 0.2);
  $('score').textContent = `${player.score} : ${rival.score}`;
  if (winner.score < WIN_SCORE) return newRound();
  playing = false;
  $('msg').textContent = winner === player ? 'Bo Kata! You won the match.' : 'Your string was cut. The rival won.';
  $('start').textContent = 'Play again';
  $('panel').hidden = false;
}

$('start').onclick = () => {
  player.score = rival.score = 0;
  $('score').textContent = '0 : 0';
  $('panel').hidden = true;
  $('start').blur();
  newRound();
  level = LEVELS[$('level').value];
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  playing = true;
};

addEventListener('keydown', e => { keys[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => keys[e.code] = false);
let touchPull = false;
$('pull').onpointerdown = () => touchPull = true;
addEventListener('pointerup', () => touchPull = false);
addEventListener('pointercancel', () => touchPull = false);
renderer.domElement.addEventListener('pointermove', e => {
  if (e.buttons) { target.x += e.movementX * 0.04; target.y -= e.movementY * 0.04; }
});

function update(dt) {
  time += dt;
  const speed = 7 * dt;
  target.x += ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * speed;
  target.y += ((keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0)) * speed;
  target.x = THREE.MathUtils.clamp(target.x, -7, 7);
  target.y = THREE.MathUtils.clamp(target.y, -2, 6);
  player.pulling = keys.Space || touchPull;
  rival.pulling = Math.sin(time * 1.7) > 0.3;
  player.body.position.lerp(target, player.pulling ? 0.02 : 0.08);
  // Wind gusts push both kites
  wind = Math.sin(time * 0.4) * 0.8 + Math.sin(time * 1.1) * 0.4;
  target.x = THREE.MathUtils.clamp(target.x + wind * dt, -7, 7);
  // Rival hunts your string and retreats when its own is weak
  const goalX = rival.hp < 30 && player.hp > rival.hp ? 6 : player.body.position.x - 3 + Math.sin(time * 1.4) * 3 + wind;
  const goalY = player.body.position.y + Math.sin(time * 2) * 2;
  rival.body.position.x += (goalX - rival.body.position.x) * level.speed * dt;
  rival.body.position.y += (goalY - rival.body.position.y) * level.speed * dt;
  rival.pulling = Math.sin(time * 1.7) > level.pull;

  if (crosses(player.anchor, player.body.position, rival.anchor, rival.body.position)) {
    rival.hp -= damage(player.pulling, rival.pulling) * dt;
    player.hp -= damage(rival.pulling, player.pulling) * dt;
    if ((scrape -= dt) < 0) { beep(1200 + Math.random() * 600, 0.05, 0.03); scrape = 0.09; }
  }
  $('info').textContent = `Wind ${wind > 0 ? '→' : '←'} ${Math.round(Math.abs(wind) * 10)} km/h`;
  if (rival.hp <= 0) endRound(player);
  else if (player.hp <= 0) endRound(rival);
}

renderer.setAnimationLoop(now => {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (playing) update(dt);
  for (const k of [player, rival]) {
    k.body.rotation.z = Math.sin(now / 300 + k.home) * 0.15;
    // Slack string sags; a pulled string is tight
    const mid = k.anchor.clone().lerp(k.body.position, 0.5);
    mid.y -= k.pulling ? 0.1 : 1.2;
    mid.x -= wind * 0.5;
    k.string.geometry.setFromPoints(new THREE.QuadraticBezierCurve3(k.anchor, mid, k.body.position).getPoints(20));
  }
  for (const f of festival) {
    f.k.position.set(f.x + Math.sin(now / 1900 + f.phase), f.y + Math.sin(now / 900 + f.phase) * 0.5, f.k.position.z);
  }
  if (fallen) {
    fallen.position.x += (wind + 1) * dt * 2;
    fallen.position.y -= dt * 1.5;
    fallen.rotation.z += dt * 2;
  }
  $('hp').value = player.hp;
  $('rhp').value = rival.hp;
  renderer.render(scene, camera);
});
