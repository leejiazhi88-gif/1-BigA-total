function percentileColor(value) {
  if (!Number.isFinite(value)) return 'var(--text)';
  const colors = ['#319a82', '#8ebd77', '#c2bd77', '#d9ac58', '#c65d76'];
  return colors[Math.min(4, Math.floor(Math.max(0, Math.min(100, value)) / 20))];
}

function percentileGauge(value) {
  if (!Number.isFinite(value)) return '';
  const position = Math.max(0, Math.min(100, value));
  return '<span class="valuation-gauge" role="img" aria-label="历史分位 ' + position.toFixed(2) + '%"><i style="left:' + position + '%"></i></span>';
}

function pairedPeReading(rows, sorted, date, fallbackRows) {
  const row = date ? rows.find(row => row.date === date) : rows.at(-1);
  const fallback = date ? fallbackRows.find(row => row.date === date) : fallbackRows.at(-1);
  const point = row || fallback;
  let low = 0, high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid] <= row?.pe) low = mid + 1; else high = mid;
  }
  return { date: point?.date, pe: point?.pe,
    percentile: row && sorted.length ? low / sorted.length * 100 : null };
}
function peReferenceLines(sorted, market, color, inside = "insideEndTop") {
  const isPercentile = !market;
  if (!isPercentile && !sorted.length) return undefined;
  return {
    silent: true, symbol: ["none", "none"],
    label: { position: inside, fontSize: 11, color },
    lineStyle: { color, type: "dashed", opacity: .75 },
    data: [20, 80].map(percent => {
      const value = isPercentile ? percent : sorted[Math.ceil(sorted.length * percent / 100) - 1];
      const band = percent === 20 ? "历史低位" : "历史高位";
      return { yAxis: value, name: band, label: {
        formatter: isPercentile ? percent + "% · " + band : market + " P" + percent + " · " + value.toFixed(2) + "倍"
      } };
    })
  };
}
module.exports = { percentileGauge, pairedPeReading, percentileColor, peReferenceLines };
