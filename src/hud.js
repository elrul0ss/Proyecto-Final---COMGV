export function createHud({ onRestart } = {}) {
  const root = document.createElement('div');
  root.id = 'hud-root';
  root.style.cssText = `
    position: fixed;
    inset: 0;
    pointer-events: none;
    font-family: system-ui, -apple-system, sans-serif;
    color: #ffffff;
    padding: 16px;
    z-index: 20;
  `;

  root.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
      <div style="display:flex;align-items:center;gap:10px;background:rgba(15,23,42,0.72);padding:8px 12px;border-radius:10px;">
        <span style="font-size:13px;font-weight:700;">VIDA</span>
        <div style="width:200px;height:16px;background:rgba(255,255,255,0.16);border-radius:6px;overflow:hidden;">
          <div id="hud-hp-fill" style="width:100%;height:100%;background:#22c55e;transition:width 0.15s ease,background-color 0.2s ease;"></div>
        </div>
        <span id="hud-hp-text" style="font-size:13px;font-variant-numeric:tabular-nums;">100%</span>
      </div>

      <div style="display:flex;gap:10px;">
        <div id="hud-level" style="background:rgba(15,23,42,0.72);padding:8px 14px;border-radius:10px;font-weight:700;font-size:14px;">
          Nivel 1
        </div>
        <div id="hud-timer" style="background:rgba(15,23,42,0.72);padding:8px 14px;border-radius:10px;font-weight:700;font-size:14px;font-variant-numeric:tabular-nums;">
          00:00.0
        </div>
      </div>
    </div>

    <div id="hud-end-screen" style="
      display:none;
      position:fixed;
      inset:0;
      background:rgba(2,6,23,0.78);
      pointer-events:auto;
      align-items:center;
      justify-content:center;
      flex-direction:column;
      gap:16px;
      text-align:center;
    ">
      <h2 id="hud-end-title" style="margin:0;font-size:36px;letter-spacing:1px;"></h2>
      <p id="hud-end-subtitle" style="margin:0;font-size:16px;opacity:0.9;"></p>
      <button id="hud-restart-btn" type="button" style="
        margin-top:6px;
        padding:10px 22px;
        font-size:15px;
        font-weight:700;
        border:none;
        border-radius:8px;
        background:#3b82f6;
        color:#fff;
        cursor:pointer;
      ">Reintentar</button>
    </div>
  `;

  document.body.appendChild(root);

  const hpFill = root.querySelector('#hud-hp-fill');
  const hpText = root.querySelector('#hud-hp-text');
  const levelEl = root.querySelector('#hud-level');
  const timerEl = root.querySelector('#hud-timer');
  const endScreen = root.querySelector('#hud-end-screen');
  const endTitle = root.querySelector('#hud-end-title');
  const endSubtitle = root.querySelector('#hud-end-subtitle');
  const restartBtn = root.querySelector('#hud-restart-btn');

  restartBtn.addEventListener('click', () => {
    endScreen.style.display = 'none';
    if (typeof onRestart === 'function') onRestart();
  });

  function setHealth(current, max = 100) {
    const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
    const pct = Math.round(ratio * 100);
    hpFill.style.width = `${pct}%`;
    hpText.textContent = `${pct}%`;

    if (pct > 50) {
      hpFill.style.backgroundColor = '#22c55e';
    } else if (pct > 25) {
      hpFill.style.backgroundColor = '#eab308';
    } else {
      hpFill.style.backgroundColor = '#ef4444';
    }
  }

  function setLevel(levelNumber) {
    levelEl.textContent = `Nivel ${levelNumber}`;
  }

  function setTime(seconds) {
    const safe = Math.max(0, seconds);
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const tenths = Math.floor((safe * 10) % 10);
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    timerEl.textContent = `${mm}:${ss}.${tenths}`;
  }

  function showEndScreen({ victory, subtitle = '' } = {}) {
    endTitle.textContent = victory ? '¡VICTORIA!' : 'DERROTA';
    endTitle.style.color = victory ? '#4ade80' : '#f87171';
    endSubtitle.textContent = subtitle;
    endScreen.style.display = 'flex';
  }

  function hideEndScreen() {
    endScreen.style.display = 'none';
  }

  return { setHealth, setLevel, setTime, showEndScreen, hideEndScreen };
}