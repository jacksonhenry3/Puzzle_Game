"use strict";

// All audio: click effects, the win jingle and the background music.
// Browsers only allow audio after a user gesture, so nothing loads until
// Sound.init() is called from inside a click or key handler.
var Sound = (function () {
	var CLICK_FILES = ["click1.wav", "click2.wav", "click3.wav", "click4.wav"];
	var MUSIC_RATIO = 0.2;     // music volume relative to the effects volume
	var MIN_CLICK_GAP = 0.025; // seconds; stops dozens of clicks stacking up at once

	var context = null;
	var gain = null;
	var clickBuffers = [];
	var winBuffer = null;
	var music = null;
	var lastClick = 0;
	var volume = 0.07;

	function load(url) {
		return fetch(url)
			.then(function (response) {
				if (!response.ok) { throw new Error(response.status + " " + response.statusText); }
				return response.arrayBuffer();
			})
			.then(function (data) {
				// Callback form of decodeAudioData works in older Safari too.
				return new Promise(function (resolve, reject) {
					context.decodeAudioData(data, resolve, reject);
				});
			})
			.catch(function (err) {
				console.warn("Could not load sound " + url + ":", err);
				return null;
			});
	}

	function play(buffer) {
		if (!context || !buffer) { return; }
		var source = context.createBufferSource();
		source.buffer = buffer;
		source.connect(gain);
		source.start(0);
	}

	function init() {
		if (context) {
			if (context.state === "suspended") { context.resume(); }
			return;
		}
		var AudioContext = window.AudioContext || window.webkitAudioContext;
		if (!AudioContext) { return; }

		context = new AudioContext();
		gain = context.createGain();
		gain.gain.value = volume;
		gain.connect(context.destination);

		CLICK_FILES.forEach(function (file) {
			load(file).then(function (buffer) {
				if (buffer) { clickBuffers.push(buffer); }
			});
		});
		load("win.mp3").then(function (buffer) { winBuffer = buffer; });

		music = new Audio("Ambient.mp3");
		music.loop = true;
		music.volume = volume * MUSIC_RATIO;
		music.addEventListener("loadedmetadata", function () {
			// Start somewhere in the first 100 s so it doesn't always sound the same.
			music.currentTime = Math.random() * Math.min(100, music.duration || 0);
		}, { once: true });
		music.play().catch(function () { /* blocked; it will stay silent */ });
	}

	function click() {
		if (!context || clickBuffers.length === 0) { return; }
		if (context.currentTime - lastClick < MIN_CLICK_GAP) { return; }
		lastClick = context.currentTime;
		play(randomChoice(clickBuffers));
	}

	function win() {
		play(winBuffer);
	}

	function setVolume(v) {
		volume = v;
		if (gain) { gain.gain.setValueAtTime(v, context.currentTime); }
		if (music) { music.volume = Math.min(1, v * MUSIC_RATIO); }
	}

	return { init: init, click: click, win: win, setVolume: setVolume };
})();
