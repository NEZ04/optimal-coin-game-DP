let coins = [];
let dp = [];
let n = 0;
let leftIdx = 0, rightIdx = 0;
let p1Score = 0, p2Score = 0;
let currentPlayer = 1;
let gameActive = false;
let moveHistory = [];
let autoPlayInterval = null;
let dpSteps = [];
let dpCurrentStep = -1;
let dpAutoTimer = null;
let optimalPath = [];
const P1_COINS = [], P2_COINS = [];

function buildDP(arr) {
  const m = arr.length;
  const table = Array.from({length:m}, () => new Array(m).fill(0));
  for (let i = 0; i < m; i++) table[i][i] = arr[i];
  for (let len = 2; len <= m; len++) {
    for (let i = 0; i <= m - len; i++) {
      const j = i + len - 1;
      const pickLeft  = arr[i] + Math.min(safe(table,i+2,j,m), safe(table,i+1,j-1,m));
      const pickRight = arr[j] + Math.min(safe(table,i+1,j-1,m), safe(table,i,j-2,m));
      table[i][j] = Math.max(pickLeft, pickRight);
    }
  }
  return table;
}

function safe(table, i, j, m) {
  if (i > j || i < 0 || j < 0 || i >= m || j >= m) return 0;
  return table[i][j];
}

function aiOptimalMove(arr, dpTable, i, j) {
  if (i === j) return 'left';
  const pickLeft  = arr[i] + Math.min(safe(dpTable,i+2,j,arr.length), safe(dpTable,i+1,j-1,arr.length));
  const pickRight = arr[j] + Math.min(safe(dpTable,i+1,j-1,arr.length), safe(dpTable,i,j-2,arr.length));
  return pickLeft >= pickRight ? 'left' : 'right';
}

function buildOptimalPath(arr, dpTable) {
  const path = [];
  let i = 0, j = arr.length - 1, player = 1;
  while (i <= j) {
    const pickLeft  = arr[i] + Math.min(safe(dpTable,i+2,j,arr.length), safe(dpTable,i+1,j-1,arr.length));
    const pickRight = arr[j] + Math.min(safe(dpTable,i+1,j-1,arr.length), safe(dpTable,i,j-2,arr.length));
    if (pickLeft >= pickRight) {
      path.push({player, side:'left', coin:arr[i], i, j, dpVal: dpTable[i][j]});
      i++;
    } else {
      path.push({player, side:'right', coin:arr[j], i, j, dpVal: dpTable[i][j]});
      j--;
    }
    player = 3 - player;
  }
  return path;
}

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('sec-'+name).classList.add('active');
  event.target.classList.add('active');
  if (name === 'compare') drawOpsChart();
}

function parseCoins() {
  const raw = document.getElementById('coin-input').value;
  return raw.split(',').map(x => parseInt(x.trim())).filter(x => !isNaN(x));
}

function initGame() {
  coins = parseCoins();
  if (coins.length < 2) { alert('Please enter at least 2 coins.'); return; }
  if (coins.length > 16) { alert('Maximum 16 coins for visualization.'); coins = coins.slice(0,16); }
  n = coins.length;
  dp = buildDP(coins);
  optimalPath = buildOptimalPath(coins, dp);
  leftIdx = 0; rightIdx = n - 1;
  p1Score = 0; p2Score = 0;
  currentPlayer = 1;
  gameActive = true;
  moveHistory = [];
  if (autoPlayInterval) { clearInterval(autoPlayInterval); autoPlayInterval = null; }

  document.getElementById('result-banner').classList.remove('show','p1-win','p2-win','tie');
  document.getElementById('move-log').innerHTML = '';

  const mode = document.getElementById('game-mode').value;
  const aiCtrl = document.getElementById('ai-controls');
  const explainCont = document.getElementById('explain-container');
  const pathCard = document.getElementById('optimal-path-card');

  aiCtrl.style.display = (mode === 'aivai' || mode === 'learn') ? 'block' : 'none';
  explainCont.style.display = (mode === 'learn') ? 'block' : 'none';
  pathCard.style.display = 'block';

  renderOptimalPath();
  updateScoreDisplay();
  renderCoins();
  updateRangeDisplay();
  updateTurnIndicator();
  document.getElementById('p1-card').querySelector('.player-label').textContent =
    mode === 'aivai' ? '🤖 Player 1 (AI)' : '⚡ Player 1 (YOU)';

  if (mode === 'aivai') {
    document.getElementById('play-btn').textContent = '▶ Auto Play';
  }
}

function resetGame() {
  if (autoPlayInterval) { clearInterval(autoPlayInterval); autoPlayInterval = null; }
  if (dpAutoTimer) { clearTimeout(dpAutoTimer); dpAutoTimer = null; }
  gameActive = false;
  coins = []; dp = []; n = 0;
  document.getElementById('coins-display').innerHTML = '<div style="color:var(--text-dim);font-size:13px;font-family:var(--font-mono)">Enter coin values and click Solve ▶</div>';
  document.getElementById('p1-score').textContent = '0';
  document.getElementById('p2-score').textContent = '0';
  document.getElementById('p1-coins').textContent = 'Coins: —';
  document.getElementById('p2-coins').textContent = 'Coins: —';
  document.getElementById('move-log').innerHTML = '<div style="color:var(--text-dim);font-size:13px;font-family:var(--font-mono)">Moves will appear here...</div>';
  document.getElementById('result-banner').classList.remove('show','p1-win','p2-win','tie');
  document.getElementById('range-display').textContent = 'Range: [i=—, j=—] | Remaining: —';
  document.getElementById('turn-indicator').className = 'turn-indicator p1-turn';
  document.getElementById('turn-text').textContent = "Player 1's Turn — Pick left or right coin";
  document.getElementById('ai-controls').style.display = 'none';
  document.getElementById('explain-container').style.display = 'none';
  document.getElementById('optimal-path-card').style.display = 'none';
  document.getElementById('path-display').innerHTML = '';
  document.getElementById('play-btn').textContent = '▶ Auto Play';
}

function randomArray() {
  const sizes = [4,5,6,7,8];
  const sz = sizes[Math.floor(Math.random()*sizes.length)];
  const arr = Array.from({length:sz}, () => {
    const neg = Math.random() < 0.15;
    return neg ? -(Math.floor(Math.random()*5)+1) : Math.floor(Math.random()*15)+1;
  });
  document.getElementById('coin-input').value = arr.join(', ');
}

function renderCoins() {
  const container = document.getElementById('coins-display');
  const mode = document.getElementById('game-mode').value;
  container.innerHTML = '';
  for (let k = 0; k < n; k++) {
    const coinEl = document.createElement('div');
    coinEl.className = 'coin';
    coinEl.style.animationDelay = (k * 0.06) + 's';
    coinEl.innerHTML = `${coins[k]}<div class="coin-index">${k}</div>`;
    if (k < leftIdx || k > rightIdx) {
      coinEl.classList.add('out-of-range');
    } else if (k === leftIdx && gameActive) {
      coinEl.classList.add('available');
      if (currentPlayer === 1 && mode === 'hvai') {
        coinEl.classList.add('left-pick');
        coinEl.style.cursor = 'pointer';
        coinEl.onclick = () => makeMove('left');
        coinEl.classList.add('current-left');
      } else {
        coinEl.classList.add('available');
      }
    } else if (k === rightIdx && gameActive) {
      coinEl.classList.add('available');
      if (currentPlayer === 1 && mode === 'hvai') {
        coinEl.classList.add('right-pick');
        coinEl.style.cursor = 'pointer';
        coinEl.onclick = () => makeMove('right');
        coinEl.classList.add('current-right');
      } else {
        coinEl.classList.add('available');
      }
    } else if (k > leftIdx && k < rightIdx) {
      coinEl.classList.add('available');
    }
    container.appendChild(coinEl);
  }
}

function updateRangeDisplay() {
  const rem = rightIdx - leftIdx + 1;
  document.getElementById('range-display').textContent =
    `Range: [i=${leftIdx}, j=${rightIdx}] | Remaining: ${rem} coins | dp[${leftIdx}][${rightIdx}] = ${dp[leftIdx]?.[rightIdx] ?? '—'}`;
}

function updateTurnIndicator() {
  const ind = document.getElementById('turn-indicator');
  const mode = document.getElementById('game-mode').value;
  const isHuman = mode === 'hvai' && currentPlayer === 1;
  ind.className = 'turn-indicator ' + (currentPlayer === 1 ? 'p1-turn' : 'p2-turn');
  const who = currentPlayer === 1 ? 'Player 1' : 'Player 2 (AI)';
  const hint = isHuman ? '— Click a highlighted coin to pick' : (mode === 'aivai' || mode === 'learn') ? '— Use controls below' : '— AI is thinking...';
  document.getElementById('turn-text').textContent = `${who}'s Turn ${hint}`;
  document.getElementById('p1-card').classList.toggle('active-turn', currentPlayer === 1);
  document.getElementById('p2-card').classList.toggle('active-turn', currentPlayer === 2);
}

function updateScoreDisplay() {
  document.getElementById('p1-score').textContent = p1Score;
  document.getElementById('p2-score').textContent = p2Score;
}

function renderOptimalPath() {
  const container = document.getElementById('path-display');
  container.innerHTML = '';
  optimalPath.forEach((step, idx) => {
    const div = document.createElement('div');
    div.className = 'path-step';
    const coin = document.createElement('span');
    coin.className = 'path-coin ' + (step.player === 1 ? 'p1c' : 'p2c');
    coin.textContent = `P${step.player}: ${step.coin} (${step.side[0].toUpperCase()})`;
    div.appendChild(coin);
    if (idx < optimalPath.length - 1) {
      const arr = document.createElement('span');
      arr.className = 'path-arrow';
      arr.textContent = '→';
      div.appendChild(arr);
    }
    container.appendChild(div);
  });
}

function makeMove(side) {
  if (!gameActive) return;
  if (leftIdx > rightIdx) return;

  const coin = side === 'left' ? coins[leftIdx] : coins[rightIdx];
  const idx = side === 'left' ? leftIdx : rightIdx;

  if (currentPlayer === 1) { p1Score += coin; }
  else { p2Score += coin; }

  
  const coinEls = document.getElementById('coins-display').children;
  if (coinEls[idx]) {
    coinEls[idx].classList.add('flash-taken');
    coinEls[idx].classList.add(currentPlayer === 1 ? 'taken-p1' : 'taken-p2');
  }

  
  const scoreEl = document.getElementById(currentPlayer === 1 ? 'p1-score' : 'p2-score');
  scoreEl.classList.remove('score-bump');
  void scoreEl.offsetWidth;
  scoreEl.classList.add('score-bump');

  logMove(currentPlayer, coin, side, idx);

  if (side === 'left') leftIdx++;
  else rightIdx--;

  moveHistory.push({side, coin, idx, player: currentPlayer});
  currentPlayer = 3 - currentPlayer;

  updateScoreDisplay();
  updateCoinLabels();
  updateRangeDisplay();

  setTimeout(() => {
    if (leftIdx > rightIdx) {
      endGame();
      return;
    }
    renderCoins();
    updateTurnIndicator();
    checkAndExplain();

    const mode = document.getElementById('game-mode').value;
    if (mode === 'hvai' && currentPlayer === 2 && gameActive) {
      setTimeout(() => aiTurn(), 650);
    }
  }, 350);
}

function updateCoinLabels() {
  const pickedByP1 = moveHistory.filter(m=>m.player===1).map(m=>m.coin).join(', ');
  const pickedByP2 = moveHistory.filter(m=>m.player===2).map(m=>m.coin).join(', ');
  document.getElementById('p1-coins').textContent = 'Coins: ' + (pickedByP1 || '—');
  document.getElementById('p2-coins').textContent = 'Coins: ' + (pickedByP2 || '—');
}

function aiTurn() {
  if (!gameActive || leftIdx > rightIdx) return;
  const move = aiOptimalMove(coins, dp, leftIdx, rightIdx);
  makeMove(move);
}

function checkAndExplain() {
  const mode = document.getElementById('game-mode').value;
  if (mode !== 'learn' || !gameActive || leftIdx > rightIdx) return;
  const i = leftIdx, j = rightIdx;
  const pickLeft  = coins[i] + Math.min(safe(dp,i+2,j,n), safe(dp,i+1,j-1,n));
  const pickRight = coins[j] + Math.min(safe(dp,i+1,j-1,n), safe(dp,i,j-2,n));
  const best = pickLeft >= pickRight ? 'left' : 'right';
  const box = document.getElementById('explain-box');
  const leftVal = safe(dp,i+2,j,n), leftAltVal = safe(dp,i+1,j-1,n);
  const rightVal = safe(dp,i+1,j-1,n), rightAltVal = safe(dp,i,j-2,n);
  box.innerHTML = `
    <strong>Current range:</strong> [${i}, ${j}]  |  dp[i][j] = <strong style="color:var(--gold)">${dp[i][j]}</strong><br/>
    <span class="highlight-left">▶ Pick LEFT (${coins[i]}):</span>  ${coins[i]} + min(dp[${i+2}][${j}]=${leftVal}, dp[${i+1}][${j-1}]=${leftAltVal}) = <strong>${pickLeft}</strong><br/>
    <span class="highlight-right">▶ Pick RIGHT (${coins[j]}):</span> ${coins[j]} + min(dp[${i+1}][${j-1}]=${rightVal}, dp[${i}][${j-2}]=${rightAltVal}) = <strong>${pickRight}</strong><br/>
    <span class="highlight-green">✓ Optimal: Pick ${best.toUpperCase()} → guarantees ${Math.max(pickLeft,pickRight)} for current player</span>
  `;
}

function logMove(player, coin, side, idx) {
  const log = document.getElementById('move-log');
  if (log.querySelector('.start-msg')) log.querySelector('.start-msg').remove();
  const div = document.createElement('div');
  div.className = `log-entry p${player}-entry`;
  div.textContent = `Player ${player} picks ${coin} from ${side.toUpperCase()} (index ${idx})  →  total now ${player===1?p1Score:p2Score}`;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function aiStep() {
  if (!gameActive || leftIdx > rightIdx) return;
  const mode = document.getElementById('game-mode').value;
  if (mode === 'aivai' || mode === 'learn') {
    checkAndExplain();
    aiTurn();
  }
}

function toggleAutoPlay() {
  const btn = document.getElementById('play-btn');
  if (autoPlayInterval) {
    clearInterval(autoPlayInterval);
    autoPlayInterval = null;
    btn.textContent = '▶ Auto Play';
  } else {
    btn.textContent = '⏸ Pause';
    const speed = parseInt(document.getElementById('speed-slider').value);
    checkAndExplain();
    autoPlayInterval = setInterval(() => {
      if (!gameActive || leftIdx > rightIdx) {
        clearInterval(autoPlayInterval);
        autoPlayInterval = null;
        btn.textContent = '▶ Auto Play';
        return;
      }
      checkAndExplain();
      aiTurn();
    }, speed);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const slider = document.getElementById('speed-slider');
  if (slider) {
    slider.addEventListener('input', () => {
      document.getElementById('speed-label').textContent = slider.value + 'ms';
    });
  }
});

function endGame() {
  gameActive = false;
  renderCoins();
  const banner = document.getElementById('result-banner');
  banner.classList.add('show');
  if (p1Score > p2Score) {
    banner.classList.add('p1-win');
    document.getElementById('result-emoji').textContent = '🏆';
    document.getElementById('result-title').textContent = 'Player 1 Wins!';
    document.getElementById('result-title').style.color = 'var(--gold)';
  } else if (p2Score > p1Score) {
    banner.classList.add('p2-win');
    document.getElementById('result-emoji').textContent = '🤖';
    document.getElementById('result-title').textContent = 'Player 2 Wins!';
    document.getElementById('result-title').style.color = 'var(--red)';
  } else {
    banner.classList.add('tie');
    document.getElementById('result-emoji').textContent = '🤝';
    document.getElementById('result-title').textContent = "It's a Tie!";
    document.getElementById('result-title').style.color = 'var(--cyan)';
  }
  document.getElementById('result-sub').textContent = `Final Scores — P1: ${p1Score} | P2: ${p2Score} | Optimal: ${dp[0]?.[n-1] ?? '—'}`;
  document.getElementById('turn-indicator').innerHTML = '<span>Game Over</span>';
}

function startDPVisualization() {
  const arr = parseCoins();
  if (arr.length < 2) { alert('Enter at least 2 coins in the Play tab first.'); return; }
  if (arr.length > 14) { alert('DP table visualization limited to 14 coins.'); return; }
  coins = arr; n = arr.length;
  dp = buildDP(coins);
  dpSteps = computeDPSteps(coins);
  dpCurrentStep = -1;
  buildDPTableHTML(arr);
  document.getElementById('dp-prev-btn').disabled = false;
  document.getElementById('dp-next-btn').disabled = false;
  document.getElementById('dp-step-counter').textContent = `Step 0 / ${dpSteps.length}`;
  document.getElementById('dp-explain').textContent = 'Use Next → to step through the DP table filling.';
  document.getElementById('dp-path-display').innerHTML = 'Complete the table to see the optimal path.';
}

function computeDPSteps(arr) {
  const m = arr.length;
  const steps = [];
  const table = Array.from({length:m}, () => new Array(m).fill(null));
  
  for (let i = 0; i < m; i++) {
    table[i][i] = arr[i];
    steps.push({
      i, j:i, val:arr[i],
      explain:`Base case: dp[${i}][${i}] = ${arr[i]} (single coin — must take it)`,
      table: table.map(r=>[...r])
    });
  }
  for (let len = 2; len <= m; len++) {
    for (let i = 0; i <= m - len; i++) {
      const j = i + len - 1;
      const lv1 = (i+2<=j && i+2<m) ? table[i+2][j] : 0;
      const lv2 = (i+1<=j-1 && i+1<m && j-1>=0) ? table[i+1][j-1] : 0;
      const rv1 = (i+1<=j-1 && i+1<m && j-1>=0) ? table[i+1][j-1] : 0;
      const rv2 = (i<=j-2 && j-2>=0) ? table[i][j-2] : 0;
      const pickLeft  = arr[i] + Math.min(lv1, lv2);
      const pickRight = arr[j] + Math.min(rv1, rv2);
      const val = Math.max(pickLeft, pickRight);
      table[i][j] = val;
      steps.push({
        i, j, val,
        explain:`dp[${i}][${j}]: Pick LEFT (${arr[i]}) → ${arr[i]} + min(dp[${i+2}][${j}]=${lv1}, dp[${i+1}][${j-1}]=${lv2}) = ${pickLeft}  |  Pick RIGHT (${arr[j]}) → ${arr[j]} + min(dp[${i+1}][${j-1}]=${rv1}, dp[${i}][${j-2}]=${rv2}) = ${pickRight}  →  dp[${i}][${j}] = max(${pickLeft}, ${pickRight}) = ${val}  [chose ${pickLeft>=pickRight?'LEFT':'RIGHT'}]`,
        table: table.map(r=>[...r])
      });
    }
  }
  return steps;
}

function buildDPTableHTML(arr) {
  const m = arr.length;
  const tbody = document.querySelector('#dp-table tbody');
  tbody.innerHTML = '';
  
  const hRow = document.createElement('tr');
  const hCorner = document.createElement('th');
  hCorner.textContent = 'i\\j';
  hRow.appendChild(hCorner);
  for (let j = 0; j < m; j++) {
    const th = document.createElement('th');
    th.textContent = j;
    hRow.appendChild(th);
  }
  tbody.appendChild(hRow);
  
  const cRow = document.createElement('tr');
  const cLabel = document.createElement('th');
  cLabel.textContent = 'val';
  cLabel.style.color = 'var(--gold)';
  cRow.appendChild(cLabel);
  for (let j = 0; j < m; j++) {
    const td = document.createElement('td');
    td.textContent = arr[j];
    td.style.color = 'var(--gold)';
    td.style.background = 'var(--gold-dim)';
    td.style.border = '1px solid rgba(245,200,66,0.3)';
    cRow.appendChild(td);
  }
  tbody.appendChild(cRow);
  
  for (let i = 0; i < m; i++) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = i;
    tr.appendChild(th);
    for (let j = 0; j < m; j++) {
      const td = document.createElement('td');
      td.id = `dp-${i}-${j}`;
      if (j < i) { td.classList.add('invalid'); td.textContent = ''; }
      else { td.textContent = '—'; }
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

function dpStep(dir) {
  dpCurrentStep = Math.max(-1, Math.min(dpSteps.length-1, dpCurrentStep + dir));
  renderDPStep();
}

function renderDPStep() {
  if (!dpSteps.length) return;
  document.getElementById('dp-step-counter').textContent = `Step ${dpCurrentStep+1} / ${dpSteps.length}`;
  
  const m = coins.length;
  for (let i = 0; i < m; i++)
    for (let j = i; j < m; j++) {
      const td = document.getElementById(`dp-${i}-${j}`);
      if (!td) continue;
      td.classList.remove('current-cell','filled','optimal-path');
    }
  
  for (let s = 0; s <= dpCurrentStep; s++) {
    const {i, j, val} = dpSteps[s];
    const td = document.getElementById(`dp-${i}-${j}`);
    if (!td) continue;
    td.textContent = val;
    td.classList.add(s === dpCurrentStep ? 'current-cell' : 'filled');
  }
  
  if (dpCurrentStep >= 0) {
    document.getElementById('dp-explain').innerHTML = dpSteps[dpCurrentStep].explain
      .replace(/Pick LEFT/g,'<span style="color:var(--gold)">Pick LEFT</span>')
      .replace(/Pick RIGHT/g,'<span style="color:var(--cyan)">Pick RIGHT</span>')
      .replace(/chose LEFT/g,'<span style="color:var(--gold)">chose LEFT ← optimal</span>')
      .replace(/chose RIGHT/g,'<span style="color:var(--cyan)">chose RIGHT ← optimal</span>');
  }
  
  if (dpCurrentStep === dpSteps.length - 1) {
    showOptimalPathOnTable();
  }
}

function showOptimalPathOnTable() {
  const path = buildOptimalPath(coins, dp);
  const container = document.getElementById('dp-path-display');
  container.innerHTML = '';
  path.forEach((step, idx) => {
    const td = document.getElementById(`dp-${step.i}-${step.j}`);
    if (td) { td.classList.add('optimal-path'); }
    const div = document.createElement('div');
    div.className = 'path-step';
    const coin = document.createElement('span');
    coin.className = 'path-coin ' + (step.player===1?'p1c':'p2c');
    coin.textContent = `P${step.player}:${step.coin}(${step.side[0].toUpperCase()}) dp[${step.i}][${step.j}]=${step.dpVal}`;
    div.appendChild(coin);
    if (idx < path.length-1) {
      const arr = document.createElement('span');
      arr.className = 'path-arrow'; arr.textContent = '→';
      div.appendChild(arr);
    }
    container.appendChild(div);
  });
}

function dpAutoPlay() {
  if (dpAutoTimer) { clearTimeout(dpAutoTimer); dpAutoTimer = null; return; }
  const tick = () => {
    if (dpCurrentStep < dpSteps.length-1) {
      dpCurrentStep++;
      renderDPStep();
      dpAutoTimer = setTimeout(tick, 300);
    } else { dpAutoTimer = null; }
  };
  tick();
}

function naiveRecursion(arr, i, j, memo) {
  if (i > j) return 0;
  if (memo && memo[i]?.[j] !== undefined) return memo[i][j];
  let res;
  if (i === j) res = arr[i];
  else {
    const pickLeft  = arr[i] + Math.min(naiveRecursion(arr,i+2,j,null), naiveRecursion(arr,i+1,j-1,null));
    const pickRight = arr[j] + Math.min(naiveRecursion(arr,i+1,j-1,null), naiveRecursion(arr,i,j-2,null));
    res = Math.max(pickLeft, pickRight);
  }
  if (memo) { if (!memo[i]) memo[i]={}; memo[i][j] = res; }
  return res;
}

function runComparison() {
  const nSize = Math.min(28, Math.max(2, parseInt(document.getElementById('compare-n').value)));
  const arr = Array.from({length:nSize}, () => Math.floor(Math.random()*20)+1);

  
  const t0 = performance.now();
  buildDP(arr);
  const tabTime = performance.now() - t0;

  
  const t1 = performance.now();
  naiveRecursion(arr, 0, arr.length-1, {});
  const memoTime = performance.now() - t1;

  
  let naiveTime = null;
  if (nSize <= 22) {
    const t2 = performance.now();
    naiveRecursion(arr, 0, arr.length-1, null);
    naiveTime = performance.now() - t2;
  }

  const maxTime = Math.max(naiveTime || 0, memoTime, tabTime, 0.01);

  document.getElementById('comparison-results').style.display = 'block';
  animateBar('bar-naive', naiveTime !== null ? (naiveTime/maxTime)*100 : 100, 'time-naive', naiveTime !== null ? naiveTime.toFixed(3)+'ms' : 'N/A (n>22)');
  animateBar('bar-memo', (memoTime/maxTime)*100, 'time-memo', memoTime.toFixed(4)+'ms');
  animateBar('bar-tab', Math.max((tabTime/maxTime)*100, 2), 'time-tab', tabTime.toFixed(4)+'ms');

  const naive_ops = nSize <= 22 ? Math.pow(2, nSize).toLocaleString() : '~'+Math.pow(2,nSize).toExponential(2);
  const dp_ops = (nSize * nSize).toLocaleString();
  document.getElementById('compare-explain').innerHTML =
    `<strong>n = ${nSize}</strong> | Naive operations: ~${naive_ops} | DP operations: ${dp_ops}<br/>
     Speedup factor: <strong style="color:var(--green)">${naiveTime ? (naiveTime/tabTime).toFixed(0)+'x' : 'astronomical'}</strong> faster with DP tabulation.
     This gap grows exponentially as n increases.`;
}

function animateBar(barId, pct, timeId, timeText) {
  const bar = document.getElementById(barId);
  const timeEl = document.getElementById(timeId);
  bar.style.width = '0%';
  timeEl.textContent = timeText;
  setTimeout(() => { bar.style.width = Math.min(100, pct) + '%'; }, 50);
}

function drawOpsChart() {
  const canvas = document.getElementById('ops-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.offsetWidth || 600;
  const H = 200;
  canvas.width = W; canvas.height = H;

  ctx.fillStyle = '#0d0d1a';
  ctx.fillRect(0,0,W,H);

  const sizes = [2,4,6,8,10,12,14,16,18,20];
  const dpOps  = sizes.map(n => n*n);
  const navOps = sizes.map(n => Math.pow(2,n));
  const maxOp  = Math.pow(2, 20);

  const pad = {l:55,r:20,t:20,b:35};
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;

  
  ctx.strokeStyle = 'rgba(100,100,200,0.1)';
  ctx.lineWidth = 1;
  for (let g = 0; g <= 5; g++) {
    const y = pad.t + (ph/5)*g;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l+pw, y); ctx.stroke();
  }

  
  ctx.fillStyle = '#7070a0';
  ctx.font = '10px JetBrains Mono, monospace';
  ctx.textAlign = 'right';
  const labels = ['2²⁰','2¹⁶','2¹²','2⁸','2⁴','0'];
  labels.forEach((lbl,i) => {
    ctx.fillText(lbl, pad.l-5, pad.t + (ph/5)*i + 4);
  });

  ctx.textAlign = 'center';
  sizes.forEach((sz, i) => {
    const x = pad.l + (i/(sizes.length-1))*pw;
    ctx.fillText(sz, x, H-8);
  });

  ctx.fillStyle = '#7070a0';
  ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'center';
  ctx.fillText('Array size n', W/2, H-1);

  
  ctx.beginPath(); ctx.strokeStyle = '#00ff99'; ctx.lineWidth = 2;
  sizes.forEach((sz, i) => {
    const x = pad.l + (i/(sizes.length-1))*pw;
    const y = pad.t + ph - (dpOps[i]/maxOp)*ph;
    i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
  });
  ctx.stroke();

  
  ctx.beginPath(); ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 2;
  sizes.forEach((sz, i) => {
    const x = pad.l + (i/(sizes.length-1))*pw;
    const y = pad.t + ph - Math.min(1, navOps[i]/maxOp)*ph;
    i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
  });
  ctx.stroke();

  
  ctx.fillStyle = '#ff4d6d'; ctx.fillRect(pad.l, 8, 20, 6);
  ctx.fillStyle = '#7070a0'; ctx.font='10px JetBrains Mono'; ctx.textAlign='left';
  ctx.fillText('Naive O(2ⁿ)', pad.l+25, 15);
  ctx.fillStyle = '#00ff99'; ctx.fillRect(pad.l+130, 8, 20, 6);
  ctx.fillStyle = '#7070a0';
  ctx.fillText('DP O(n²)', pad.l+155, 15);
}

window.addEventListener('load', () => {
  randomArray();
  renderCoins();
  
  document.getElementById('coins-display').innerHTML =
    '<div style="color:var(--text-dim);font-size:13px;font-family:var(--font-mono)">Enter coin values and click ▶ Solve to begin</div>';
});
