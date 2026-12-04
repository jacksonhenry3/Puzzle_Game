"use strict";

// One tile on the board. `col`/`row` are its position; `colorIndex` indexes COLORS.
function Tile(col, row, onActivate) {
	this.col = col;
	this.row = row;
	this.colorIndex = 0;
	this.hAngle = 0;
	this.vAngle = 0;
	this.zAngle = 0;
	this.hFlips = 0;
	this.vFlips = 0;

	this.element = document.createElement("div");
	this.element.className = "grid_square";
	this.element.tabIndex = 0;
	this.element.setAttribute("role", "button");
	this.textElement = document.createElement("div");
	this.element.appendChild(this.textElement);
	document.getElementById("col" + col).appendChild(this.element);

	this.bindInput(onActivate);
	this.redraw(false);
}

// Click/tap = forward; right-click, long-press or Shift+Enter = backward.
Tile.prototype.bindInput = function (onActivate) {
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
			onActivate(self, -1);
		}, LONG_PRESS_MS);
	});
	el.addEventListener("pointerup", cancelPress);
	el.addEventListener("pointercancel", cancelPress);
	el.addEventListener("pointerleave", cancelPress);

	el.addEventListener("click", function () {
		if (longPressed) { longPressed = false; return; }
		onActivate(self, 1);
	});

	el.addEventListener("contextmenu", function (e) {
		e.preventDefault();
		// Android sends contextmenu on long-press too; don't undo twice.
		if (longPressed) { return; }
		onActivate(self, -1);
	});

	el.addEventListener("keydown", function (e) {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			onActivate(self, e.shiftKey ? -1 : 1);
		}
	});
};

// Shift this tile `delta` steps along the rainbow and spin it in direction `dir`.
// dir is "right", "left", "up", "down", or "" for the tile that was clicked.
Tile.prototype.step = function (dir, delta, showNumbers) {
	var flip = delta > 0 ? 180 : -180;
	this.colorIndex = mod(this.colorIndex + delta, COLORS.length);

	if (dir === "right" || dir === "left") {
		var sign = (dir === "right" ? -1 : 1) * (this.vFlips % 2 === 0 ? 1 : -1);
		this.hFlips += 1;
		this.hAngle += sign * flip;
	} else if (dir === "up") {
		this.vFlips += 1;
		this.vAngle += flip;
	} else if (dir === "down") {
		this.vFlips += 1;
		this.vAngle -= flip;
	} else {
		this.zAngle += 360;
	}

	this.redraw(showNumbers);
	Sound.click();
};

// Back to red without a sound, with one spin so the change is visible.
Tile.prototype.reset = function (showNumbers) {
	if (this.colorIndex === 0) { return; }
	this.colorIndex = 0;
	this.zAngle += 360;
	this.redraw(showNumbers);
};

Tile.prototype.redraw = function (showNumbers) {
	var color = COLORS[this.colorIndex];
	var clicksToRed = mod(-this.colorIndex, COLORS.length);
	var transform = "perspective(300px) rotateX(" + this.vAngle + "deg) rotateY(" +
		this.hAngle + "deg) rotateZ(" + this.zAngle + "deg)";

	this.element.style.background = rgb(color);
	// The border and shadow use currentColor, so this sets their color.
	this.element.style.color = darken(color);
	this.element.style.transform = transform;
	this.element.style.boxShadow = ((this.hFlips % 2 ? -1 : 1) * 0.3) + "vmin " +
		((this.vFlips % 2 ? -1 : 1) * 0.3) + "vmin 0px 0px";
	this.textElement.style.transform = transform;
	this.textElement.textContent = showNumbers && clicksToRed ? String(clicksToRed) : "";
	this.element.setAttribute("aria-label", clicksToRed === 0
		? "Tile solved"
		: "Tile, " + clicksToRed + " click" + (clicksToRed === 1 ? "" : "s") + " from red");
};
