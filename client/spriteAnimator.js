
// ARIWORLD SPRITE ANIMATOR

window.spriteAnimator = {

	// ACTIVE ANIMATIONS, INDEXED BY ENTITY INSTANCE ID.
	states: new Map(),

	// START PLAYING AN ANIMATION.
	play(entityId, sprite, animationName, now = performance.now()) {

		if (!entityId || !sprite || !sprite.animations) {
			return false;
		}

		const animation = sprite.animations[animationName];

		if (
			!animation ||
			!Array.isArray(animation.frames) ||
			animation.frames.length === 0 ||
			!Number.isInteger(animation.row) ||
			!Number.isFinite(animation.fps) ||
			animation.fps <= 0
		) {
			console.warn(`Invalid sprite animation: ${animationName}`);
			return false;
		}

		// DON'T RESTART AN ANIMATION THAT IS ALREADY PLAYING.
		const existing = this.states.get(entityId);

		if (
			existing &&
			existing.sprite === sprite &&
			existing.animationName === animationName &&
			existing.playing
		) {
			return true;
		}

		this.states.set(entityId, {
			sprite,
			animation,
			animationName,
			frameIndex: 0,
			frameDuration: 1000 / animation.fps,
			lastFrameTime: now,
			playing: true,
			finished: false
		});

		return true;
	},

	// GET THE CURRENT FRAME AND ADVANCE ANIMATION TIMING.
	getFrame(entityId, now = performance.now()) {

		const state = this.states.get(entityId);

		if (!state) {
			return null;
		}

		if (state.playing) {

			const elapsed = now - state.lastFrameTime;
			const framesToAdvance = Math.floor(
				elapsed / state.frameDuration
			);

			if (framesToAdvance > 0) {

				if (state.animation.loop) {

					state.frameIndex = (
						state.frameIndex + framesToAdvance
					) % state.animation.frames.length;

				} else if (
					state.frameIndex + framesToAdvance >=
					state.animation.frames.length
				) {

					// NON-LOOPING ANIMATIONS RESET AND STOP.
					state.frameIndex = 0;
					state.playing = false;
					state.finished = true;

				} else {

					state.frameIndex += framesToAdvance;
				}

				state.lastFrameTime += (
					framesToAdvance * state.frameDuration
				);
			}
		}

		const frame = state.animation.frames[state.frameIndex];

		return {
			image: state.sprite.image,
			x: frame * state.sprite.frameWidth,
			y: state.animation.row * state.sprite.frameHeight,
			width: state.sprite.frameWidth,
			height: state.sprite.frameHeight,
			frameIndex: state.frameIndex,
			animationName: state.animationName,
			playing: state.playing,
			finished: state.finished
		};
	},

	// STOP AN ANIMATION.
	stop(entityId, reset = true) {

		const state = this.states.get(entityId);

		if (!state) {
			return false;
		}

		state.playing = false;

		if (reset) {
			state.frameIndex = 0;
		}

		return true;
	},

	// REMOVE AN ENTITY'S ANIMATION STATE.
	remove(entityId) {
		return this.states.delete(entityId);
	},

	// CHECK WHETHER AN ENTITY IS CURRENTLY ANIMATING.
	isPlaying(entityId) {
		const state = this.states.get(entityId);
		return Boolean(state && state.playing);
	}
};
