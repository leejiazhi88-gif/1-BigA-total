const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

const charts = ["chart", "valuationChart", "retailSentimentChart", "retailAccountsChart", "retailFundsChart",
  "largeMoneyChart", "officialSentimentChart", "nationalTeamDirectChart", "nationalTeamEtfFlowChart"];

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
    for (const id of charts) {
      const locator = page.locator("#" + id);
      await locator.evaluate(dom => {
        dom.scrollIntoView({ block: "end" });
        echarts.getInstanceByDom(dom).dispatchAction({ type: "dataZoom", start: 25, end: 75 });
      });
      const state = () => locator.evaluate(dom => {
        const chart = echarts.getInstanceByDom(dom);
        const zr = chart.getZr();
        const { brushSelect, start, end } = chart.getOption().dataZoom[0];
        if (brushSelect !== false) throw new Error("Slider brushing still enabled");
        const canvas = dom.querySelector("canvas").getBoundingClientRect();
        const fill = [], ends = [];
        for (let y = zr.getHeight() - 45; y < zr.getHeight(); y += 2) {
          for (let x = 0; x < zr.getWidth(); x += 2) {
            const t = zr.findHover(x, y).target;
            if (t?.draggable && t.cursor === "ew-resize") {
              (t.ondragstart ? fill : ends).push({ x: x + canvas.left, y: y + canvas.top });
            }
          }
        }
        return { start, end, fill, ends };
      });
      const cursor = point => page.evaluate(({ x, y }) => getComputedStyle(document.elementFromPoint(x, y)).cursor, point);
      const drag = async (point, dx, expected) => {
        await page.mouse.move(point.x, point.y);
        assert.equal(await cursor(point), expected, id);
        await page.mouse.down();
        await page.mouse.move(point.x + dx, point.y, { steps: 8 });
        await page.mouse.up();
        await page.waitForTimeout(150);
      };
      const edge = (s, right) => {
        const center = s.fill[Math.floor(s.fill.length / 2)].x;
        const side = s.ends.filter(p => right ? p.x > center : p.x < center);
        const ys = [...new Set(side.map(p => p.y))].sort((a, b) => a - b);
        const points = side.filter(p => p.y === ys[Math.floor(ys.length / 2)]);
        return points[Math.floor(points.length / 2)];
      };
      const a = await state();
      await drag(edge(a, false), 25, "ew-resize");
      const b = await state();
      assert(b.start > a.start && Math.abs(b.end - a.end) < .05, id + ": left handle");
      await drag(edge(b, true), -25, "ew-resize");
      const c = await state();
      assert(c.end < b.end && Math.abs(c.start - b.start) < .05, id + ": right handle");
      const middle = c.fill[Math.floor(c.fill.length / 2)];
      const ys = c.fill.filter(p => p.x === middle.x).map(p => p.y);
      for (const y of [Math.min(...ys) + 2, Math.max(...ys) - 2]) {
        await page.mouse.move(middle.x, y);
        assert.equal(await cursor({ x: middle.x, y }), "grab", id);
      }
      await drag(middle, -35, "grab");
      const d = await state();
      assert(d.start < c.start && d.end < c.end && Math.abs(d.end - d.start - (c.end - c.start)) < .05, id + ": pan");
    }
    assert.deepEqual(errors, []);
    console.log("PASS: full-selection grab and independent handles on all nine chart sliders");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
