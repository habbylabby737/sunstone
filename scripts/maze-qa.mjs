import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:8080/";
const out = process.argv[3] || "/workspace/screenshots/play.png";

const browser = await chromium.launch({
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});

await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(900);

const hasProbe = await page.evaluate(() => {
  const t = window.__controlsTest;
  if (!t?.startGame) return false;
  t.startGame();
  return true;
});

await page.waitForTimeout(350);
await page.screenshot({ path: out, type: "png" });

async function sample(codes, ms) {
  const before = await page.evaluate(() => window.__controlsTest.getPosition());
  await page.evaluate((c) => window.__controlsTest.setKeys(c), codes);
  await page.waitForTimeout(ms);
  const after = await page.evaluate(() => {
    const t = window.__controlsTest;
    const r = { pos: t.getPosition(), speed: t.getSpeed(), yaw: t.getYaw() };
    t.setKeys([]);
    return r;
  });
  await page.waitForTimeout(60);
  return {
    dx: after.pos.x - before.x,
    dz: after.pos.z - before.z,
    speed: after.speed,
    yaw: after.yaw,
  };
}

const spawn = await page.evaluate(() => window.__controlsTest.getPosition());

// Find an open heading for W (forward).
let best = { yaw: 0, move: 0, dx: 0, dz: 0 };
for (const yaw of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
  await page.evaluate(
    ({ x, y, z, yaw: yy }) => {
      window.__controlsTest.setPosition(x, y, z);
      window.__controlsTest.setYaw(yy);
    },
    { ...spawn, yaw },
  );
  const s = await sample(["KeyW"], 400);
  const move = Math.hypot(s.dx, s.dz);
  if (move > best.move) best = { yaw, move, dx: s.dx, dz: s.dz };
}

const fx = -Math.sin(best.yaw);
const fz = -Math.cos(best.yaw);
const wAlong = best.dx * fx + best.dz * fz;

await page.evaluate(
  ({ x, y, z, yaw }) => {
    window.__controlsTest.setPosition(x, y, z);
    window.__controlsTest.setYaw(yaw);
  },
  { ...spawn, yaw: best.yaw },
);
const a = await sample(["KeyA"], 400);
const rx = Math.cos(best.yaw);
const rz = -Math.sin(best.yaw);
const aAlongRight = a.dx * rx + a.dz * rz;

await page.evaluate(
  ({ x, y, z, yaw }) => {
    window.__controlsTest.setPosition(x, y, z);
    window.__controlsTest.setYaw(yaw);
  },
  { ...spawn, yaw: best.yaw },
);
const d = await sample(["KeyD"], 400);
const dAlongRight = d.dx * rx + d.dz * rz;

await page.screenshot({ path: "/workspace/screenshots/play-moved.png", type: "png" });

const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const mobileErrors = [];
mobile.on("pageerror", (e) => mobileErrors.push(String(e)));
await mobile.goto(url, { waitUntil: "networkidle", timeout: 30000 });
await mobile.waitForTimeout(800);
await mobile.screenshot({ path: "/workspace/screenshots/mobile.png", type: "png" });
const overflow = await mobile.evaluate(
  () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
);

await browser.close();

const results = {
  hasProbe,
  openYaw: best.yaw,
  wMove: best.move,
  wAlongForward: wAlong,
  aAlongRight,
  dAlongRight,
  wOk: wAlong > 0.2,
  aLeftOk: aAlongRight < -0.08,
  dRightOk: dAlongRight > 0.08,
  mobileOverflow: overflow,
  errors: [...errors, ...mobileErrors],
};

console.log(JSON.stringify(results, null, 2));
if (results.errors.length) process.exitCode = 1;
if (!results.wOk || !results.aLeftOk || !results.dRightOk) process.exitCode = 1;
