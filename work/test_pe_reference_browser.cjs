const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
    const levels = chartId => page.evaluate(id => echarts.getInstanceByDom(document.getElementById(id))
      .getOption().series.flatMap(item => {
        const lines = item.markLine?.data?.filter(line => Number.isFinite(line.yAxis));
        return lines?.length ? [lines.map(line => line.yAxis)] : [];
      }), chartId);
    const overview = await levels("chart");
    assert.equal(overview.length, 2);
    assert(overview.every(([p20,p80]) => p20 < p80));
    await page.locator("#overview .ranges [data-years='10']").click();
    assert.notDeepEqual(await levels("chart"), overview);
    assert.equal((await levels("valuationChart")).length, 2);
    await page.locator("#valuationMetricTabs [data-metric='pePercentile']").click();
    assert.deepEqual(await levels("valuationChart"), [[20,80]]);
    await page.locator("#valuationSeriesControls [data-series='sh']").click();
    assert.deepEqual(await levels("valuationChart"), [[20,80]]);
    await page.locator("#valuationMetricTabs [data-metric='pbPercentile']").click();
    assert.deepEqual(await levels("valuationChart"), []);
    assert.deepEqual(errors, []);
    console.log("PASS PE thresholds, market/range changes, and PB isolation");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
