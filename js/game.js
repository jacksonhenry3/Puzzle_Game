"use strict";

// Levels, buttons and the Settings / Instructions panels.
(function () {
	var SCRAMBLE_DELAY_MS = 350; // let the reset spin show before scrambling
	var NEXT_LEVEL_DELAY_MS = 700;

	var startButton = document.getElementById("start");
	var levelSlider = document.getElementById("starting-level");
	var levelBubble = document.getElementById("level-bubble");
	var volumeSlider = document.getElementById("volume");
	var showNumbersBox = document.getElementById("show-numbers");
	var sideSlider = document.getElementById("side-length");
	var sideBubble = document.getElementById("side-bubble");
	var shapeInputs = document.querySelectorAll("input[name=shape]");
	var ruleText = document.getElementById("rule");
	var levelText = document.getElementById("level-rule");
	var backdrop = document.getElementById("backdrop");
	var game = document.getElementById("game");

	var level = parseInt(levelSlider.value, 10);
	var started = false;
	var playing = false; // true while a scrambled puzzle is waiting to be solved
	var scrambleTimer = null;
	var openPanel = null;
	var panelOpener = null;

	// ---- Puzzle ----

	var RULES = {
		square: "Click a tile to move it, and every tile in its row and column, to the next color in the rainbow.",
		hex: "Click a tile to move it, and every tile on the three straight lines through it, to the next color in the rainbow.",
		tri: "Click a tile to move it, and every tile in the three bands of triangles it sits in (one along each edge), to the next color in the rainbow."
	};

	// Each tile is scrambled at most 3 steps (more would be quicker to undo the
	// other way round), so this is the largest level the board allows.
	function maxLevel() {
		return Board.tileCount() * 3;
	}

	function selectedShape() {
		for (var i = 0; i < shapeInputs.length; i++) {
			if (shapeInputs[i].checked) { return shapeInputs[i].value; }
		}
		return "hex";
	}

	// Choose how many backward steps each tile gets: `level` in total, at most
	// 3 per tile. On a board with only one solution, that solution takes
	// exactly `level` clicks; on the others it takes `level` at most.
	function scrambleCounts(n) {
		var counts = [];
		var open = [];
		for (var t = 0; t < Board.tileCount(); t++) { counts.push(0); open.push(t); }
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
		level = Math.min(level, maxLevel());
		updateStartLabel();
		Board.reset();

		scrambleTimer = setTimeout(function () {
			scrambleCounts(level).forEach(function (count, t) {
				if (count) { Board.press(t, -count); }
			});
			playing = true;
		}, SCRAMBLE_DELAY_MS);
	}

	// Called by the board once every ripple has finished.
	function onBoardSettled() {
		if (!playing || !Board.isSolved()) { return; }
		playing = false;
		Sound.win();
		level = Math.min(level + 1, maxLevel());
		updateStartLabel();
		scrambleTimer = setTimeout(startPuzzle, NEXT_LEVEL_DELAY_MS);
	}

	function onTile(tile, delta) {
		if (openPanel) { return; }
		Sound.init();
		Board.press(tile.index, delta);
	}

	// A new shape or side length: a new solved board, and a new puzzle on it if
	// a game is going, starting again from the chosen starting level.
	function rebuild() {
		clearTimeout(scrambleTimer);
		playing = false;
		Board.build(selectedShape(), parseInt(sideSlider.value, 10));
		describeRules();
		if (started) {
			level = parseInt(levelSlider.value, 10);
			startPuzzle();
		}
	}

	function describeRules() {
		ruleText.textContent = RULES[selectedShape()];
		levelText.textContent = Board.isUnique()
			? "The level number is the fewest clicks that solve the puzzle (you can use more)."
			: "The level number is how many clicks scrambled the puzzle, so that many always solve it. Sometimes fewer will.";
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

	sideSlider.addEventListener("input", function () {
		sideBubble.textContent = sideSlider.value;
		rebuild();
	});

	for (var i = 0; i < shapeInputs.length; i++) {
		shapeInputs[i].addEventListener("change", rebuild);
	}

	showNumbersBox.addEventListener("change", function () {
		Board.setShowNumbers(showNumbersBox.checked);
	});

	Sound.setVolume(parseFloat(volumeSlider.value));
	Board.setShowNumbers(showNumbersBox.checked);
	Board.build(selectedShape(), parseInt(sideSlider.value, 10), {
		tile: onTile,
		settled: onBoardSettled
	});
	describeRules();
	levelBubble.textContent = levelSlider.value;
	sideBubble.textContent = sideSlider.value;
	updateStartLabel();
})();
