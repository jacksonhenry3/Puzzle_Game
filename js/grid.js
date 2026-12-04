"use strict";

// Shapes of the board: where each tile sits and which tiles a click on it
// changes. Nothing here touches the page, so it can be checked outside a
// browser (see the bottom of the file).
//
// Grid.build(shape, side) returns:
//   cells   one entry per tile: {x, y, w, h, originY, kind}. x/y is the centre
//           of the tile's box and w/h its size, in tile units, measured from the
//           top left of the board. originY is how far down its box (0 to 1) the
//           middle of the shape is: below the centre for an up-triangle.
//   width, height   size of the whole board, in tile units
//   turn    degrees a tile spins per step; the shape looks the same after it
//   arms    arms[i] is the list of ripples a click on tile i sends out. Each is
//           a list of tile indexes in the order the ripple reaches them, and a
//           null keeps the timing of a tile another arm already changes, so no
//           tile changes twice in one click.
//   reach   reach[i] is every tile a click on tile i changes, itself included
//   unique  true if every puzzle on this board has only one solution
var Grid = (function () {
	var ROOT3 = Math.sqrt(3);
	var TRI_H = ROOT3 / 2; // height of a triangle with sides of 1

	var SHAPES = {
		// Pointy-top hexagons in axial coordinates (a, b), a hexagon of
		// `side` tiles on each edge. Size 1 is centre to corner.
		hex: function (side) {
			var r = side - 1;
			var cells = [];
			for (var a = -r; a <= r; a++) {
				for (var b = Math.max(-r, -a - r); b <= Math.min(r, -a + r); b++) {
					cells.push({
						a: a, b: b,
						x: ROOT3 * (a + b / 2), y: 1.5 * b,
						w: ROOT3, h: 2, originY: 0.5, kind: "hex"
					});
				}
			}
			return {
				cells: cells,
				turn: 60,
				// The three straight lines through a hexagon.
				families: [
					[function (c) { return c.b; }, function (c) { return c.a; }],
					[function (c) { return c.a + c.b; }, function (c) { return c.a; }],
					[function (c) { return c.a; }, function (c) { return c.b; }]
				]
			};
		},

		// `side` x `side` squares; the lines are the row and the column.
		square: function (side) {
			var cells = [];
			for (var col = 0; col < side; col++) {
				for (var row = 0; row < side; row++) {
					cells.push({
						a: col, b: row,
						x: col, y: row,
						w: 1, h: 1, originY: 0.5, kind: "square"
					});
				}
			}
			return {
				cells: cells,
				turn: 90,
				families: [
					[function (c) { return c.b; }, function (c) { return c.a; }],
					[function (c) { return c.a; }, function (c) { return c.b; }]
				]
			};
		},

		// A big triangle with `side` small triangles on each edge. Row b has
		// 2b+1 triangles, pointing up at even a and down at odd a. Each triangle
		// lies in one band of triangles running in each of the three edge
		// directions: its row, and two diagonal bands.
		tri: function (side) {
			var cells = [];
			for (var b = 0; b < side; b++) {
				for (var a = 0; a <= 2 * b; a++) {
					var up = a % 2 === 0;
					var k = Math.floor(a / 2);
					cells.push({
						a: a, b: b,
						// The diagonal bands, found from where the triangle's
						// middle falls between the grid lines.
						down: up ? k - b - 1 : k - b, // runs down to the right
						left: k,                      // runs down to the left
						x: (a - b) / 2, y: (b + 0.5) * TRI_H,
						w: 1, h: TRI_H,
						originY: up ? 2 / 3 : 1 / 3,
						kind: up ? "tri up" : "tri down"
					});
				}
			}
			return {
				cells: cells,
				turn: 120,
				families: [
					[function (c) { return c.b; }, function (c) { return c.a; }],
					[function (c) { return c.down; }, function (c) { return 2 * c.b + c.a; }],
					[function (c) { return c.left; }, function (c) { return 2 * c.b - c.a; }]
				]
			};
		}
	};

	// Group cells into lines: same key, sorted along the line by `order`.
	function linesOf(cells, family) {
		var groups = {};
		cells.forEach(function (cell, i) {
			var key = family[0](cell);
			(groups[key] = groups[key] || []).push(i);
		});
		return Object.keys(groups).map(function (key) {
			return groups[key].sort(function (i, j) {
				return family[1](cells[i]) - family[1](cells[j]);
			});
		});
	}

	// Whether the clicks that solve a board are always unique, which is true
	// when the click matrix can be inverted mod 6, so mod 2 and mod 3. Only
	// then is a puzzle scrambled with n clicks (at most 3 per tile) sure to need
	// all n. On most boards some sets of clicks cancel out, and the true fewest
	// is too slow to find.
	function invertibleMod(reach, p) {
		var n = reach.length;
		var m = reach.map(function () { var row = []; for (var k = 0; k < n; k++) { row.push(0); } return row; });
		reach.forEach(function (r, i) { r.forEach(function (j) { m[j][i] = 1; }); });
		for (var col = 0; col < n; col++) {
			var pivot = -1;
			for (var row = col; row < n; row++) {
				if (m[row][col] !== 0) { pivot = row; break; }
			}
			if (pivot < 0) { return false; }
			var swap = m[col]; m[col] = m[pivot]; m[pivot] = swap;
			// p is 2 or 3, where every nonzero value is its own inverse.
			var inv = m[col][col];
			for (var k = col; k < n; k++) { m[col][k] = (m[col][k] * inv) % p; }
			for (row = 0; row < n; row++) {
				var f = m[row][col];
				if (row === col || f === 0) { continue; }
				for (k = col; k < n; k++) { m[row][k] = ((m[row][k] - f * m[col][k]) % p + p) % p; }
			}
		}
		return true;
	}

	function build(shape, side) {
		var made = SHAPES[shape](side);
		var cells = made.cells;

		// Move the board so its top left corner is at (0, 0).
		var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
		cells.forEach(function (c) {
			minX = Math.min(minX, c.x - c.w / 2);
			maxX = Math.max(maxX, c.x + c.w / 2);
			minY = Math.min(minY, c.y - c.h / 2);
			maxY = Math.max(maxY, c.y + c.h / 2);
		});
		cells.forEach(function (c) { c.x -= minX; c.y -= minY; });

		// For each tile, the lines through it, with its place on each.
		var through = cells.map(function () { return []; });
		made.families.forEach(function (family) {
			linesOf(cells, family).forEach(function (line) {
				line.forEach(function (i, at) { through[i].push({ line: line, at: at }); });
			});
		});

		var arms = [];
		var reach = [];
		through.forEach(function (lines, i) {
			var seen = {};
			seen[i] = true;
			var tileArms = [];
			lines.forEach(function (l) {
				var ahead = l.line.slice(l.at + 1);
				var behind = l.line.slice(0, l.at).reverse();
				[ahead, behind].forEach(function (arm) {
					if (arm.length === 0) { return; }
					tileArms.push(arm.map(function (j) {
						if (seen[j]) { return null; }
						seen[j] = true;
						return j;
					}));
				});
			});
			arms.push(tileArms);
			reach.push(Object.keys(seen).map(Number));
		});

		return {
			cells: cells,
			width: maxX - minX,
			height: maxY - minY,
			turn: made.turn,
			arms: arms,
			reach: reach,
			unique: invertibleMod(reach, 2) && invertibleMod(reach, 3)
		};
	}

	return { build: build, shapes: Object.keys(SHAPES) };
})();

if (typeof module !== "undefined") { module.exports = Grid; }
