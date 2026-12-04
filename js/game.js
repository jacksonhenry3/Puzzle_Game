"use strict";

// Levels, buttons and the Settings / Instructions panels.
(function () {
	// Each tile is scrambled at most 3 steps (more would be quicker to undo the
	// other way round), so this is the largest level that still takes exactly
	// `level` clicks to solve.
	var MAX_LEVEL = SIZE * SIZE * 3;
	var SCRAMBLE_DELAY_MS = 350; // let the reset spin show before scrambling
	var NEXT_LEVEL_DELAY_MS = 700;

	var startButton = document.getElementById("start");
	var levelSlider = document.getElementById("starting-level");
	var levelBubble = document.getElementById("level-bubble");
	var volumeSlider = document.getElementById("volume");
	var showNumbersBox = document.getElementById("show-numbers");
	var backdrop = document.getElementById("backdrop");
	var game = document.getElementById("game");

	var level = parseInt(levelSlider.value, 10);
	var started = false;
	var playing = false; // true while a scrambled puzzle is waiting to be solved
	var scrambleTimer = null;
	var openPanel = null;
	var panelOpener = null;

	// ---- Puzzle ----

	// Choose how many backward steps each tile gets: `level` in total, at most
	// 3 per tile. The board has exactly one solution, and it takes exactly
	// `level` clicks.
	function scrambleCounts(n) {
		var counts = [];
		var open = [];
		for (var t = 0; t < SIZE * SIZE; t++) { counts.push(0); open.push(t); }
		for (var k = 0; k < n; k++) {
			var pick = randomInt(open.length);
			var tile = open[pick];
			counts[tile] += 1;
			if (counts[tile] === 3) { open.splice(pick, 1); }
		}
		return counts;
	}

	function startPuzzle() {
		clearTimeout(scrambleTimer);
		playing = false;
		started = true;
		level = Math.min(level, MAX_LEVEL);
		updateStartLabel();
		Board.reset();

		scrambleTimer = setTimeout(function () {
			scrambleCounts(level).forEach(function (count, t) {
				if (count) { Board.press(Math.floor(t / SIZE), t % SIZE, -count); }
			});
			playing = true;
		}, SCRAMBLE_DELAY_MS);
	}

	// Called by the board once every ripple has finished.
	function onBoardSettled() {
		if (!playing || !Board.isSolved()) { return; }
		playing = false;
		Sound.win();
		level = Math.min(level + 1, MAX_LEVEL);
		updateStartLabel();
		scrambleTimer = setTimeout(startPuzzle, NEXT_LEVEL_DELAY_MS);
	}

	function onTile(tile, delta) {
		if (openPanel) { return; }
		Sound.init();
		Board.press(tile.col, tile.row, delta);
	}

	function updateStartLabel() {
		startButton.textContent = started ? "Fresh level " + level : "Start";
	}

	// ---- Panels ----

	function showPanel(panel, opener) {
		if (openPanel) { hidePanel(); }
		openPanel = panel;
		panelOpener = opener;
		panel.classList.add("open");
		panel.setAttribute("aria-hidden", "false");
		backdrop.classList.add("open");
		panel.querySelector(".done").focus();
	}

	function hidePanel() {
		if (!openPanel) { return; }
		openPanel.classList.remove("open");
		openPanel.setAttribute("aria-hidden", "true");
		backdrop.classList.remove("open");
		openPanel = null;
		if (panelOpener) { panelOpener.focus(); }
	}

	function bindPanel(buttonId, panelId) {
		var button = document.getElementById(buttonId);
		var panel = document.getElementById(panelId);
		button.addEventListener("click", function () {
			if (openPanel === panel) { hidePanel(); } else { showPanel(panel, button); }
		});
		panel.querySelector(".done").addEventListener("click", hidePanel);
	}

	// ---- Wiring ----

	// Audio may only start inside a user gesture. Listening in the capture
	// phase means it is ready before the clicked element's own handler runs.
	window.addEventListener("click", Sound.init, true);
	window.addEventListener("keydown", Sound.init, true);

	bindPanel("open-settings", "settings");
	bindPanel("open-instructions", "instructions");
	backdrop.addEventListener("click", hidePanel);
	document.addEventListener("keydown", function (e) {
		if (e.key === "Escape") { hidePanel(); }
	});

	startButton.addEventListener("click", function () {
		startPuzzle();
		game.scrollIntoView({ behavior: "smooth", block: "center" });
	});

	levelSlider.addEventListener("input", function () {
		level = parseInt(levelSlider.value, 10);
		levelBubble.textContent = levelSlider.value;
		updateStartLabel();
	});

	volumeSlider.addEventListener("input", function () {
		Sound.setVolume(parseFloat(volumeSlider.value));
	});

	showNumbersBox.addEventListener("change", function () {
		Board.setShowNumbers(showNumbersBox.checked);
	});

	Sound.setVolume(parseFloat(volumeSlider.value));
	Board.build(onTile, onBoardSettled);
	Board.setShowNumbers(showNumbersBox.checked);
	levelBubble.textContent = levelSlider.value;
	updateStartLabel();
})();
