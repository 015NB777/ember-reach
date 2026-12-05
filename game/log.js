// The ship log: every discovery, kept where the surveyor can read it.

export const LOG_MAX = 6;

const TAG_COLORS = {
  LAUNCH: '#7fe7ff',
  SCAN: '#7dff9a',
  ARRIVE: '#ffd23c',
  FUEL: '#7fe7ff',
  TARGET: '#93a7bd',
  ALERT: '#ff7a6b',
};

/** Append one line to the log; the oldest scrolls off the top. */
export function logDiscovery(state, tag, text) {
  state.log.push({ tag, text });
  if (state.log.length > LOG_MAX) state.log.shift();
}

/** The log panel, bottom-right: the newest lines, each tagged. */
export function renderLog(ctx, state) {
  const lines = state.log.slice(-4);
  const panelW = 380;
  const panelH = 34 + lines.length * 24 + 12;
  const x = 1280 - panelW - 16;
  const y = 800 - panelH - 16;
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,26,0.78)';
  ctx.strokeStyle = 'rgba(127,231,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 8);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#93a7bd';
  ctx.fillText('SHIP LOG', x + 14, y + 22);
  ctx.font = '15px system-ui, sans-serif';
  const maxTextW = panelW - 84 - 14;
  lines.forEach((line, i) => {
    const ly = y + 46 + i * 24;
    ctx.fillStyle = TAG_COLORS[line.tag] || '#eaf6ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(line.tag, x + 14, ly);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#eaf6ff';
    let text = line.text;
    while (text.length > 4 && ctx.measureText(text).width > maxTextW) text = text.slice(0, -2);
    if (text !== line.text) text = `${text.slice(0, -1)}…`;
    ctx.fillText(text, x + 84, ly);
  });
  ctx.restore();
}
