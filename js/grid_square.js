"use strict";

// One tile on the board. `index` is its place in the grid's list of cells,
// `colorIndex` indexes COLORS.
//
// The outer element holds the tile's place on the board and its shadow and
// does not turn, so the shadow always falls the same way. Inside it, the body
// (the darker edge) and the inner face spin with each step, and the number
// sits on top without spinning so it stays readable.
function Tile(index, cell, turn, handlers) {
	this.index = index;
	this.cell = cell;
	this.turn = turn;
	this.colorIndex = 0;
	this.angle = 0;

	this.element = document.createElement("div");
	this.element.className = "grid_square " + cell.kind;
	this.element.tabIndex = 0;
	this.element.setAttribute("role", "button");

	this.body = document.createElement("div");
	this.body.className = "tile_body";
	this.face = document.createElement("div");
	this.face.className = "tile_face";
	this.body.appendChild(this.face);

	this.number = document.createElement("div");
	this.number.className = "tile_number";

	this.element.appendChild(this.body);
	this.element.appendChild(this.number);

	this.bindInput(handlers);
	this.redraw(false);
}

// Click/tap = forward; right-click, long-press or Shift+Enter = backward.
// Hovering with a mouse, or focusing with the keyboard, shows what a click
// would change.
Tile.prototype.bindInput = function (handlers) {
	var self = this;
	var el = this.element;
	var LONG_PRESS_MS = 450;
	var pressTimer = null;
	var longPressed = false;

	function cancelPress() {
		clearTimeout(pressTimer);
		pressTimer = null;
	}

	el.addEventListener("pointerdown", function (e) {
		longPressed = false;
		if (e.pointerType !== "touch") { return; }
		cancelPress();
		pressTimer = setTimeout(function () {
			pressTimer = null;
			longPressed = true;
			handlers.activate(self, -1);
		}, LONG_PRESS_MS);
	});
	el.addEventListener("pointerup", cancelPress);
	el.addEventListener("pointercancel", cancelPress);
	el.addEventListener("pointerleave", cancelPress);

	el.addEventListener("click", function () {
		if (longPressed) { longPressed = false; return; }
		handlers.activate(self, 1);
	});

	el.addEventListener("contextmenu", function (e) {
		e.preventDefault();
		// Android sends contextmenu on long-press too; don't undo twice.
		if (longPressed) { return; }
		handlers.activate(self, -1);
	});

	el.addEventListener("keydown", function (e) {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			handlers.activate(self, e.shiftKey ? -1 : 1);
		}
	});

	// Only a mouse hovers; a touch would leave the highlight stuck on.
	el.addEventListener("pointerenter", function (e) {
		if (e.pointerType === "mouse") { handlers.hover(self, true); }
	});
	el.addEventListener("pointerleave", function (e) {
		if (e.pointerType === "mouse") { handlers.hover(self, false); }
	});
	el.addEventListener("focus", function () {
		if (el.matches(":focus-visible")) { handlers.hover(self, true); }
	});
	el.addEventListener("blur", function () { handlers.hover(self, false); });
};

// Place the tile's box on the board, in pixels.
Tile.prototype.place = function (left, top, width, height) {
	var s = this.element.style;
	s.left = left + "px";
	s.top = top + "px";
	s.width = width + "px";
	s.height = height + "px";
	this.number.style.fontSize = (Math.min(width, height) * 0.45) + "px";
};

// Shift this tile `delta` steps along the rainbow, spinning it one turn in the
// direction of the change.
Tile.prototype.step = function (delta, showNumbers) {
	this.colorIndex = mod(this.colorIndex + delta, COLORS.length);
	this.angle += (delta > 0 ? 1 : -1) * this.turn;
	this.redraw(showNumbers);
	Sound.click();
};

// Back to red without a sound, with one full spin so the change is visible.
Tile.prototype.reset = function (showNumbers) {
	if (this.colorIndex === 0) { return; }
	this.colorIndex = 0;
	this.angle += 360;
	this.redraw(showNumbers);
};

// `on` lights the tile as one a click would change; `source` marks the tile
// that click would land on.
Tile.prototype.highlight = function (on, source) {
	this.element.classList.toggle("highlight", on);
	this.element.classList.toggle("source", on && source);
};

Tile.prototype.redraw = function (showNumbers) {
	var color = COLORS[this.colorIndex];
	var clicksToRed = mod(-this.colorIndex, COLORS.length);

	this.face.style.background = rgb(color);
	this.body.style.background = darken(color);
	// The shadow uses currentColor, so this sets its color.
	this.element.style.color = darken(color);
	this.body.style.transform = "rotate(" + this.angle + "deg)";
	this.number.textContent = showNumbers && clicksToRed ? String(clicksToRed) : "";
	this.element.setAttribute("aria-label", clicksToRed === 0
		? "Tile solved"
		: "Tile, " + clicksToRed + " click" + (clicksToRed === 1 ? "" : "s") + " from red");
};
