"use strict";

// The grid of tiles and the ripple that runs out from a clicked tile.
//
// Every ripple step is a pending timer. `pending` counts them, so we know when
// the board has settled; `generation` goes up whenever the board is reset, and
// any step left over from an older generation stops instead of changing the
// new puzzle.
var Board = (function () {
	var STEP_MIN_MS = 115;
	var STEP_JITTER_MS = 100;
	// [column change, row change, spin direction] for each arm of the ripple.
	var ARMS = [[-1, 0, "right"], [1, 0, "left"], [0, 1, "up"], [0, -1, "down"]];

	var tiles = [];
	var pending = 0;
	var generation = 0;
	var showNumbers = false;
	var onSettled = function () {};

	function inBounds(col, row) {
		return col >= 0 && col < SIZE && row >= 0 && row < SIZE;
	}

	function settleIfIdle() {
		if (pending === 0) { onSettled(); }
	}

	function rippleStep(col, row, arm, delta, gen) {
		pending += 1;
		setTimeout(function () {
			if (gen !== generation) { return; } // board was reset since; already uncounted
			pending -= 1;
			if (inBounds(col, row)) {
				tiles[col][row].step(arm[2], delta, showNumbers);
				rippleStep(col + arm[0], row + arm[1], arm, delta, gen);
			}
			settleIfIdle();
		}, STEP_MIN_MS + Math.random() * STEP_JITTER_MS);
	}

	// Shift the tile at (col,row) and every tile in its row and column by `delta`.
	function press(col, row, delta) {
		tiles[col][row].step("", delta, showNumbers);
		ARMS.forEach(function (arm) {
			rippleStep(col + arm[0], row + arm[1], arm, delta, generation);
		});
	}

	function build(onTile, settled) {
		onSettled = settled;
		for (var col = 0; col < SIZE; col++) {
			tiles.push([]);
			for (var row = 0; row < SIZE; row++) {
				tiles[col].push(new Tile(col, row, onTile));
			}
		}
	}

	// Stop every running ripple and turn the whole board red.
	function reset() {
		generation += 1;
		pending = 0;
		forEachTile(function (t) { t.reset(showNumbers); });
	}

	function forEachTile(fn) {
		tiles.forEach(function (column) { column.forEach(fn); });
	}

	function isSolved() {
		return tiles.every(function (column) {
			return column.every(function (t) { return t.colorIndex === 0; });
		});
	}

	function setShowNumbers(on) {
		showNumbers = on;
		forEachTile(function (t) { t.redraw(showNumbers); });
	}

	return {
		build: build,
		press: press,
		reset: reset,
		isSolved: isSolved,
		isIdle: function () { return pending === 0; },
		setShowNumbers: setShowNumbers
	};
})();
