"use strict";

// The tiles on the page and the ripple that runs out from a clicked tile.
//
// Every ripple step is a pending timer. `pending` counts them, so we know when
// the board has settled; `generation` goes up whenever the board is reset or
// rebuilt, and any step left over from an older generation stops instead of
// changing the new puzzle.
var Board = (function () {
	var STEP_MIN_MS = 115;
	var STEP_JITTER_MS = 100;
	var MARGIN = 0.03; // space kept clear around the tiles, as a share of the board width
	var GAP = 0.94;    // tiles are drawn this much smaller than their spacing

	var container = document.getElementById("board");
	var grid = null;
	var tiles = [];
	var lit = [];
	var pending = 0;
	var generation = 0;
	var showNumbers = false;
	var onTile = function () {};
	var onSettled = function () {};

	function settleIfIdle() {
		if (pending === 0) { onSettled(); }
	}

	function rippleStep(arm, k, delta, gen) {
		if (k >= arm.length) { return; }
		pending += 1;
		setTimeout(function () {
			if (gen !== generation) { return; } // board was reset since; already uncounted
			pending -= 1;
			if (arm[k] !== null) { tiles[arm[k]].step(delta, showNumbers); }
			rippleStep(arm, k + 1, delta, gen);
			settleIfIdle();
		}, STEP_MIN_MS + Math.random() * STEP_JITTER_MS);
	}

	// Shift tile `index` and every tile on the lines through it by `delta`.
	function press(index, delta) {
		tiles[index].step(delta, showNumbers);
		grid.arms[index].forEach(function (arm) {
			rippleStep(arm, 0, delta, generation);
		});
		settleIfIdle();
	}

	function highlight(tile, on) {
		lit.forEach(function (i) { tiles[i].highlight(false, false); });
		lit = on ? grid.reach[tile.index] : [];
		lit.forEach(function (i) { tiles[i].highlight(true, i === tile.index); });
	}

	// Size the tiles to the width the board has on the page.
	function layout() {
		if (!grid) { return; }
		var width = container.clientWidth;
		var pad = width * MARGIN;
		var unit = (width - 2 * pad) / grid.width;
		container.style.height = (grid.height * unit + 2 * pad) + "px";

		tiles.forEach(function (tile) {
			var c = tile.cell;
			var w = c.w * unit * GAP;
			var h = c.h * unit * GAP;
			// Shrink toward the middle of the shape, so the gaps come out even
			// around triangles too.
			var midY = (c.y - c.h / 2 + c.originY * c.h) * unit;
			tile.place(pad + c.x * unit - w / 2, pad + midY - c.originY * h, w, h);
		});
	}

	// Replace the board with a solved one of the given shape and side length.
	function build(shape, side, handlers) {
		if (handlers) {
			onTile = handlers.tile;
			onSettled = handlers.settled;
		}
		generation += 1;
		pending = 0;
		lit = [];
		grid = Grid.build(shape, side);

		// Keep the new tiles from sliding in from the corner while they are placed.
		container.classList.add("no-anim");
		container.textContent = "";
		var tileHandlers = { activate: onTile, hover: highlight };
		tiles = grid.cells.map(function (cell, i) {
			var tile = new Tile(i, cell, grid.turn, tileHandlers);
			tile.redraw(showNumbers);
			container.appendChild(tile.element);
			return tile;
		});
		layout();
		container.offsetWidth; // apply the placement before transitions return
		container.classList.remove("no-anim");
	}

	// Stop every running ripple and turn the whole board red.
	function reset() {
		generation += 1;
		pending = 0;
		tiles.forEach(function (t) { t.reset(showNumbers); });
	}

	function isSolved() {
		return tiles.every(function (t) { return t.colorIndex === 0; });
	}

	function setShowNumbers(on) {
		showNumbers = on;
		tiles.forEach(function (t) { t.redraw(showNumbers); });
	}

	var resizeQueued = false;
	window.addEventListener("resize", function () {
		if (resizeQueued) { return; }
		resizeQueued = true;
		requestAnimationFrame(function () {
			resizeQueued = false;
			layout();
		});
	});

	return {
		build: build,
		press: press,
		reset: reset,
		isSolved: isSolved,
		isIdle: function () { return pending === 0; },
		setShowNumbers: setShowNumbers,
		tileCount: function () { return tiles.length; },
		isUnique: function () { return grid.unique; }
	};
})();
