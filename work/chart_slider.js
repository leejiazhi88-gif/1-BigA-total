function initPannableChart(dom) {
  const chart = echarts.init(dom, null, { renderer: "canvas" });
  const renderer = chart.getZr?.();
  renderer?.on("mousemove", event => {
    const target = event.target;
    // With brushing disabled, the fill pans; the end handles still resize.
    if (target?.draggable && target.cursor === "ew-resize" && typeof target.ondragstart === "function") {
      renderer.setCursorStyle("grab");
    }
  });
  return chart;
}

module.exports = { initPannableChart };
