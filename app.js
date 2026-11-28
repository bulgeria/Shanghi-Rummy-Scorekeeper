const CONTRACTS = [
  "Round 1: 2 Sets",
  "Round 2: 1 Set, 1 Run",
  "Round 3: 2 Runs",
  "Round 4: 3 Sets",
  "Round 5: 2 Sets, 1 Run",
  "Round 6: 1 Set, 2 Runs",
  "Round 7: 3 Runs"
];

const STORAGE_KEY = "shanghai_rummy_state_v1";

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  players: [],
  rounds: [], // Each entry: array of scores matching players index
  started: false
};

const setupScreen = document.getElementById("setupScreen");
const gameScreen = document.getElementById("gameScreen");
const playerNameInput = document.getElementById("playerNameInput");
const addPlayerBtn = document.getElementById("addPlayerBtn");
const setupPlayerList = document.getElementById("setupPlayerList");
const startGameBtn = document.getElementById("startGameBtn");
const newGameBtn = document.getElementById("newGameBtn");
const roundLabel = document.getElementById("roundLabel");
const dealerLabel = document.getElementById("dealerLabel");
const contractLabel = document.getElementById("contractLabel");
const playerInputs = document.getElementById("playerInputs");
const submitRoundBtn = document.getElementById("submitRoundBtn");
const undoRoundBtn = document.getElementById("undoRoundBtn");
const scoringSection = document.getElementById("scoringSection");
const scoreTable = document.getElementById("scoreTable");

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderSetup() {
  setupPlayerList.innerHTML = "";
  state.players.forEach((name, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${idx + 1}. ${name}</span>`;
    const delBtn = document.createElement("button");
    delBtn.textContent = "Remove";
    delBtn.className = "secondary-btn";
    delBtn.style.padding = "4px 8px";
    delBtn.onclick = () => {
      state.players.splice(idx, 1);
      saveState();
      renderSetup();
    };
    li.appendChild(delBtn);
    setupPlayerList.appendChild(li);
  });
  startGameBtn.disabled = state.players.length < 2;
}

function addPlayer() {
  const name = playerNameInput.value.trim();
  if (!name || state.players.length >= 8) return;
  state.players.push(name);
  playerNameInput.value = "";
  saveState();
  renderSetup();
}

addPlayerBtn.onclick = addPlayer;
playerNameInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") addPlayer();
});

startGameBtn.onclick = () => {
  state.started = true;
  state.rounds = [];
  saveState();
  render();
};

newGameBtn.onclick = () => {
  if (!confirm("Reset current game and start over?")) return;
  state = { players: [], rounds: [], started: false };
  saveState();
  render();
};

function renderGame() {
  const currentRound = state.rounds.length;
  const gameOver = currentRound >= CONTRACTS.length;

  undoRoundBtn.classList.toggle("hidden", currentRound === 0);

  if (gameOver) {
    roundLabel.textContent = "Game Complete!";
    dealerLabel.textContent = "7 of 7 Rounds Played";
    contractLabel.textContent = "Final Standings (Lowest Wins)";
    scoringSection.classList.add("hidden");
  } else {
    scoringSection.classList.remove("hidden");
    roundLabel.textContent = `Round ${currentRound + 1} of ${CONTRACTS.length}`;
    const dealerName = state.players[currentRound % state.players.length];
    dealerLabel.textContent = `Dealer: ${dealerName}`;
    contractLabel.textContent = CONTRACTS[currentRound];
    renderInputs();
  }

  renderScoreboard(gameOver);
}

function renderInputs() {
  playerInputs.innerHTML = "";
  state.players.forEach((player, idx) => {
    const card = document.createElement("div");
    card.className = "player-score-card";
    card.innerHTML = `
      <div class="player-score-top">
        <strong>${player}</strong>
        <input type="number" id="score_${idx}" min="0" value="0" inputmode="numeric" />
      </div>
      <div class="quick-btns">
        <button type="button" class="out-btn" data-idx="${idx}" data-set="0">Went Out (0)</button>
        <button type="button" data-idx="${idx}" data-add="5">+5</button>
        <button type="button" data-idx="${idx}" data-add="10">+10</button>
        <button type="button" data-idx="${idx}" data-add="15">+15</button>
        <button type="button" data-idx="${idx}" data-set="0">Clear</button>
      </div>
    `;
    playerInputs.appendChild(card);
  });

  playerInputs.querySelectorAll("button").forEach((btn) => {
    btn.onclick = () => {
      const idx = btn.dataset.idx;
      const input = document.getElementById(`score_${idx}`);
      const current = parseInt(input.value, 10) || 0;
      if (btn.dataset.set !== undefined) {
        input.value = btn.dataset.set;
      } else if (btn.dataset.add !== undefined) {
        input.value = current + parseInt(btn.dataset.add, 10);
      }
    };
  });
}

submitRoundBtn.onclick = () => {
  const roundScores = state.players.map((_, idx) => {
    const input = document.getElementById(`score_${idx}`);
    const val = parseInt(input.value, 10);
    input.value = "0";
    return isNaN(val) || val < 0 ? 0 : val;
  });
  state.rounds.push(roundScores);
  saveState();
  renderGame();
};

undoRoundBtn.onclick = () => {
  if (state.rounds.length === 0) return;
  state.rounds.pop();
  saveState();
  renderGame();
};

function renderScoreboard(gameOver) {
  const thead = scoreTable.querySelector("thead");
  const tbody = scoreTable.querySelector("tbody");

  thead.innerHTML = `
    <tr>
      <th>Round</th>
      ${state.players.map((p) => `<th>${p}</th>`).join("")}
    </tr>
  `;

  tbody.innerHTML = "";
  const totals = new Array(state.players.length).fill(0);

  state.rounds.forEach((scores, rIdx) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>R${rIdx + 1}</td>` + scores.map((s, pIdx) => {
      totals[pIdx] += s;
      return `<td>${s}</td>`;
    }).join("");
    tbody.appendChild(tr);
  });

  const minTotal = Math.min(...totals);
  const totalTr = document.createElement("tr");
  totalTr.className = "total-row";
  totalTr.innerHTML = `<td>Total</td>` + totals.map((t) => {
    const crown = gameOver && t === minTotal ? " 🏆" : "";
    return `<td>${t}${crown}</td>`;
  }).join("");
  tbody.appendChild(totalTr);
}

function render() {
  if (state.started) {
    setupScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    renderGame();
  } else {
    setupScreen.classList.remove("hidden");
    gameScreen.classList.add("hidden");
    renderSetup();
  }
}

// Register offline Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

render();
