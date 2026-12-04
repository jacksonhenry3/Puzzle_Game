"use strict";

// Board is SIZE x SIZE tiles.
var SIZE = 6;

// The rainbow, in click order. Index 0 (red) is the solved color.
var COLORS = [
	[255, 102, 99],  // red
	[254, 177, 68],  // orange
	[253, 253, 151], // yellow
	[158, 224, 158], // green
	[148, 183, 227], // blue
	[204, 153, 201]  // purple
];

function rgb(c) {
	return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
}

// Darkened version of a color, used for the tile's border and shadow.
function darken(c) {
	return rgb(c.map(function (v) { return Math.round(v * 0.8); }));
}

// Always-positive modulo, so -1 mod 6 is 5.
function mod(a, n) {
	return ((a % n) + n) % n;
}

function randomInt(n) {
	return Math.floor(Math.random() * n);
}

function randomChoice(arr) {
	return arr[randomInt(arr.length)];
}
