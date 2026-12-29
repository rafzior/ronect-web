// Background globe: Natural Earth countries (public domain, via world-atlas, ISC) drawn with d3-geo (ISC).
// Bundled into assets/globe.js with: npm run build (see package.json).
import { geoOrthographic, geoPath, geoGraticule10 } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import topo from 'world-atlas/countries-110m.json';

const land = feature(topo, topo.objects.land);
const borders = mesh(topo, topo.objects.countries, (a, b) => a !== b);
const grat = geoGraticule10();
// A few glowing "locals" (lon, lat): Lisbon, Rome, Cairo, Nairobi, Mumbai, Bangkok, Tokyo, Sydney, Mexico City, Rio, New York, Cape Town
const DOTS = [[-9.1, 38.7], [12.5, 41.9], [31.2, 30], [36.8, -1.3], [72.9, 19.1], [100.5, 13.8], [139.7, 35.7], [151.2, -33.9], [-99.1, 19.4], [-43.2, -22.9], [-74, 40.7], [18.4, -33.9]];

const box = document.querySelector('.bg-globe');
const canvas = box && box.querySelector('canvas');
if (canvas) {
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const proj = geoOrthographic().clipAngle(90).precision(0.4);
  const path = geoPath(proj, ctx);
  let lon = -10, last = performance.now(), raf = 0;

  function draw(now) {
    const dt = Math.min(64, now - last); last = now;
    if (!still.matches) lon += dt * 0.004; // about 4 degrees per second
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.round(box.clientWidth * dpr);
    if (canvas.width !== size) { canvas.width = size; canvas.height = size; }
    const c = size / 2, r = size * 0.39; // the glow fills the rest of the box
    proj.translate([c, c]).scale(r).rotate([lon, -12]);
    ctx.clearRect(0, 0, size, size);

    const ocean = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.1, c, c, r);
    ocean.addColorStop(0, '#2a1a12'); ocean.addColorStop(0.7, '#140c08'); ocean.addColorStop(1, '#0a0605');
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = ocean; ctx.fill();
    ctx.beginPath(); path(grat); ctx.strokeStyle = 'rgba(255, 190, 120, 0.07)'; ctx.lineWidth = 0.7 * dpr; ctx.stroke();

    const landFill = ctx.createRadialGradient(c - r * 0.3, c - r * 0.35, r * 0.05, c, c, r);
    landFill.addColorStop(0, '#7a5a3e'); landFill.addColorStop(0.45, '#4d3a2a'); landFill.addColorStop(1, '#241a13');
    ctx.beginPath(); path(land); ctx.fillStyle = landFill; ctx.fill();
    ctx.strokeStyle = 'rgba(255, 170, 80, 0.5)'; ctx.lineWidth = 0.8 * dpr; ctx.stroke();
    ctx.beginPath(); path(borders); ctx.strokeStyle = 'rgba(255, 200, 140, 0.22)'; ctx.lineWidth = 0.6 * dpr; ctx.stroke();

    const pulse = still.matches ? 1 : 0.65 + 0.35 * Math.sin(now / 700);
    for (const d of DOTS) {
      const p = path.centroid({ type: 'Point', coordinates: d }); if (!p || isNaN(p[0])) continue; // behind the globe
      const R = 9 * dpr * pulse, g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
      g.addColorStop(0, 'rgba(255, 214, 150, 0.95)'); g.addColorStop(0.35, 'rgba(255, 150, 60, 0.45)'); g.addColorStop(1, 'rgba(255, 138, 42, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], R, 0, Math.PI * 2); ctx.fill();
    }

    const shade = ctx.createRadialGradient(c - r * 0.45, c - r * 0.5, r * 0.05, c, c, r * 1.02);
    shade.addColorStop(0, 'rgba(255, 230, 200, 0.12)'); shade.addColorStop(0.55, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = shade; ctx.fill();
    if (!document.body.classList.contains('has-intro')) { // thin rim only once the site is open
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.strokeStyle = 'rgba(255, 154, 69, 0.7)'; ctx.lineWidth = 1 * dpr; ctx.stroke();
    }
    raf = requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(draw); } });
  raf = requestAnimationFrame(draw);
}
