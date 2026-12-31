
// ARIWORLD MAP RENDERER

window.mapRenderer = {

    canvas: null,
    context: null,
    
	// CHARACTER ANIMATION
    animationFrameId: null,
    lastMap: null,
    lastCharacter: null,
    lastOtherCharacters: [],
    lastMapEntities: [],
    spriteSheet: null,
    spriteLoaded: false,
	spriteLoadPromise: null,
	
	selectedEntity: null,
	clickListenerAttached: false,
	
	// INDIVIDUAL CHARACTER ANIMATION STATES
    animationStates: {},
	
	// LOAD CHARACTER SPRITES
	async loadSprites() {

		if (this.spriteLoadPromise) {
			return this.spriteLoadPromise;
		}

		this.spriteLoadPromise = Promise.all([
			spriteManager.loadDefinition("assets/sprites/player.json"),
			spriteManager.loadDefinition("assets/sprites/village_elder.json"),
			spriteManager.loadDefinition("assets/sprites/village_guard.json"),
			spriteManager.loadDefinition("assets/sprites/villager.json")
		]).then(sprites => {

			this.spriteSheet = sprites[0].image;
			this.spriteLoaded = true;

			console.log("Character and NPC sprites loaded.");

			if (currentMap && currentCharacter) {
				this.render(
					currentMap,
					currentCharacter,
					otherCharacters,
					mapEntities
				);
			}

			return sprites[0];

		}).catch(error => {

			console.error("Could not load character sprites:", error);

			this.spriteLoadPromise = null;

			return null;
		});

		return this.spriteLoadPromise;
	},
    
    // INITIALIZE CANVAS
    init() {

        this.canvas = document.getElementById("gameCanvas");

        if (!this.canvas) {
            console.error("Game canvas not found.");
            return false;
        }

        this.context = this.canvas.getContext("2d");
		
		// ATTACH THE CANVAS CLICK LISTENER ONLY ONCE.
		if (!this.clickListenerAttached) {

			this.canvas.addEventListener("click", event => {
				this.handleCanvasClick(event);
			});

			this.clickListenerAttached = true;
		}
		
        if (!this.context) {
            console.error("Could not initialize Canvas 2D context.");
            return false;
        }

        // Keep pixel graphics crisp when scaled.
		this.context.imageSmoothingEnabled = false;
		this.loadSprites();
		return true;
	},


	// UPDATE CHARACTER ANIMATION STATE
	updateCharacterAnimation(character) {

		const key = typeof character.id === "string" &&
			character.id.includes(":")
			? character.id
			: `player:${character.id}`;

		const now = performance.now();

		let state = this.animationStates[key];

		const directions = ["down", "up", "right", "left"];

		// READ THE AUTHORITATIVE FACING DIRECTION.
		let direction = character.movement?.direction || "down";

		if (!directions.includes(direction)) {
			direction = state?.direction || "down";
		}

		// CREATE INITIAL MOVEMENT STATE.
		if (!state) {

			state = {
				x: character.x,
				y: character.y,

				renderX: character.x,
				renderY: character.y,

				startX: character.x,
				startY: character.y,

				targetX: character.x,
				targetY: character.y,

				moveStart: 0,
				moveDuration: 160,

				direction,
				walking: false,
				animationName: null
			};

			this.animationStates[key] = state;
		}

		// UPDATE VISUAL MOVEMENT POSITION.
		if (state.walking) {

			const progress = Math.min(
				1,
				(now - state.moveStart) / state.moveDuration
			);

			state.renderX =
				state.startX + (state.targetX - state.startX) * progress;

			state.renderY =
				state.startY + (state.targetY - state.startY) * progress;

			if (progress >= 1) {

				state.walking = false;

				state.renderX = state.targetX;
				state.renderY = state.targetY;
			}
		}

		state.direction = direction;

		// DETECT A NEW MOVEMENT COMMAND.
		const dx = character.x - state.x;
		const dy = character.y - state.y;

		if (dx !== 0 || dy !== 0) {

			state.startX = state.renderX;
			state.startY = state.renderY;

			state.targetX = character.x;
			state.targetY = character.y;

			state.moveStart = now;
			state.walking = true;

			state.x = character.x;
			state.y = character.y;
		}

		// SELECT THE APPROPRIATE ANIMATION.
		const animationName = state.walking
			? `walk_${state.direction}`
			: `idle_${state.direction}`;

		if (state.animationName !== animationName) {

			const sprite = spriteManager.getDefinition(
				character.spriteId || "player"
			);

			if (sprite && spriteAnimator.play(
				key,
				sprite,
				animationName,
				now
			)) {
				state.animationName = animationName;
			}
		}

		return state;
	},

// FIND THE ENTITY UNDER A CANVAS POSITION
getEntityAt(canvasX, canvasY) {

	const map = this.lastMap;
	const entities = this.lastMapEntities;

	if (!map || !Array.isArray(entities)) {
		return null;
	}

	const tileSize = map.tileSize;

	// CHECK IN REVERSE DRAWING ORDER.
	for (let i = entities.length - 1; i >= 0; i--) {

		const entity = entities[i];
		// DON'T SELECT OUR OWN PLAYER.
		if (
			this.lastCharacter &&
			entity?.id === `player:${this.lastCharacter.id}`
		) {
			continue;
		}
		if (!entity || !Number.isSafeInteger(entity.x) ||
			!Number.isSafeInteger(entity.y)) {
			continue;
		}

		let left;
		let top;
		let width;
		let height;

		if (entity.type === "npc") {

			const state = this.updateCharacterAnimation(entity);
			const sprite = spriteManager.getDefinition(
				entity.spriteId || "player"
			);

			if (!sprite) {
				continue;
			}

			width = sprite.frameWidth;
			height = sprite.frameHeight;

			left = state.renderX * tileSize;
			top = state.renderY * tileSize + tileSize - height;

		} else if (entity.type === "player") {

			const state = this.updateCharacterAnimation(entity);
			const sprite = spriteManager.getDefinition(
				entity.spriteId || "player"
			);

			if (!sprite) {
				continue;
			}

			width = sprite.frameWidth;
			height = sprite.frameHeight;

			left = state.renderX * tileSize;
			top = state.renderY * tileSize + tileSize - height;

		} else {
			continue;
		}

		if (
			canvasX >= left &&
			canvasX <= left + width &&
			canvasY >= top &&
			canvasY <= top + height
		) {
			return entity;
		}
	}

	return null;
},

// HANDLE CLICKS ON THE GAME CANVAS
handleCanvasClick(event) {

	const rect = this.canvas.getBoundingClientRect();

	// CONVERT SCREEN COORDINATES TO CANVAS COORDINATES.
	const scaleX = this.canvas.width / rect.width;
	const scaleY = this.canvas.height / rect.height;

	const canvasX = (event.clientX - rect.left) * scaleX;
	const canvasY = (event.clientY - rect.top) * scaleY;

	// FIND THE ENTITY UNDER THE CURSOR.
	const entity = this.getEntityAt(canvasX, canvasY);

	// UPDATE THE CURRENT SELECTION.
	this.selectedEntity = entity;
	
	// UPDATE THE ENTITY ACTION MENU.
	displayEntityActionMenu(entity);
	
	// REDRAW IMMEDIATELY AFTER SELECTION CHANGES.
	if (
		this.lastMap &&
		this.lastCharacter
	) {
		this.render(
			this.lastMap,
			this.lastCharacter,
			this.lastOtherCharacters,
			this.lastMapEntities
		);
	}
	if (entity) {
		console.log("Selected entity:", entity.name, entity.type, entity.id);
	} else {
		console.log("Entity selection cleared.");
	}
},

// DRAW A CHARACTER SPRITE
drawCharacter(character, tileSize) {

	const state = this.updateCharacterAnimation(character);

	const key = typeof character.id === "string" &&
		character.id.includes(":")
		? character.id
		: `player:${character.id}`;

	const frame = spriteAnimator.getFrame(key);

	if (!frame) {
		return;
	}

	const playerX = state.renderX * tileSize;

	const playerY =
		state.renderY * tileSize + tileSize - frame.height;

	this.context.drawImage(
		frame.image,
		frame.x,
		frame.y,
		frame.width,
		frame.height,
		playerX,
		playerY,
		frame.width,
		frame.height
	);
},

// WRAP TEXT TO FIT WITHIN A MAXIMUM WIDTH.
wrapText(text, maxWidth) {

	const ctx = this.context;
	const words = text.split(/\s+/);
	const lines = [];

	let currentLine = "";

	for (const word of words) {

		const testLine = currentLine
			? `${currentLine} ${word}`
			: word;

		if (
			currentLine &&
			ctx.measureText(testLine).width > maxWidth
		) {
			lines.push(currentLine);
			currentLine = word;

		} else {
			currentLine = testLine;
		}
	}

	if (currentLine) {
		lines.push(currentLine);
	}

	return lines;
},

	// DRAW A SPEECH BUBBLE.
	drawSpeechBubble(entity, centerX, spriteTop) {

		if (
			!entity.speechBubble ||
			Date.now() >= entity.speechBubble.expiresAt
		) {
			return;
		}

		const ctx = this.context;
		const message = entity.speechBubble.message;

		ctx.font = "11px sans-serif";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";

		const maxTextWidth = 160;
		const paddingX = 7;
		const paddingY = 5;
		const lineHeight = 14;

		const lines = this.wrapText(message, maxTextWidth);

		const textWidth = Math.max(
			...lines.map(line => ctx.measureText(line).width)
		);

		const bubbleWidth = textWidth + paddingX * 2;
		const bubbleHeight = lines.length * lineHeight + paddingY * 2;

		const bubbleX = centerX - bubbleWidth / 2;
		const bubbleY = spriteTop - 21 - bubbleHeight - 5;

		// BUBBLE BACKGROUND.
		ctx.fillStyle = "#fff8dc";
		ctx.strokeStyle = "#493c2b";
		ctx.lineWidth = 1;

		ctx.beginPath();
		ctx.roundRect(
			bubbleX,
			bubbleY,
			bubbleWidth,
			bubbleHeight,
			5
		);
		ctx.fill();
		ctx.stroke();

		// SPEECH BUBBLE TAIL.
		ctx.beginPath();
		ctx.moveTo(centerX - 4, bubbleY + bubbleHeight);
		ctx.lineTo(centerX, bubbleY + bubbleHeight + 5);
		ctx.lineTo(centerX + 4, bubbleY + bubbleHeight);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();

		// DRAW EACH LINE OF SPEECH.
		ctx.fillStyle = "#302719";

		lines.forEach((line, index) => {
			const textY = bubbleY + paddingY +
				lineHeight / 2 + index * lineHeight;

			ctx.fillText(line, centerX, textY);
		});
	},

// DRAW AN NPC
drawNPC(entity, tileSize) {

	// DRAW THE NPC USING THE SHARED SPRITE ANIMATOR.
	this.drawCharacter(entity, tileSize);

	const state = this.updateCharacterAnimation(entity);

	const centerX =
		state.renderX * tileSize + tileSize / 2;

	const spriteTop =
		state.renderY * tileSize + tileSize - 64;

	const ctx = this.context;

	// NPC NAME.
	if (typeof entity.name === "string" && entity.name.length > 0) {

		ctx.font = "10px sans-serif";
		ctx.textAlign = "center";
		ctx.textBaseline = "bottom";

		ctx.fillStyle = "#000000";
		ctx.fillText(entity.name, centerX + 1, spriteTop - 14);

		ctx.fillStyle = "#ffffff";
		ctx.fillText(entity.name, centerX, spriteTop - 15);
	}

	// NPC PUBLIC AI STATE.
	if (typeof entity.state === "string" && entity.state.length > 0) {

		ctx.font = "9px sans-serif";
		ctx.textAlign = "center";
		ctx.textBaseline = "bottom";

		ctx.fillStyle = "#000000";
		ctx.fillText(entity.state, centerX + 1, spriteTop - 2);

		ctx.fillStyle = "#d8d8d8";
		ctx.fillText(entity.state, centerX, spriteTop - 3);
	}
	
	// DRAW THE NPC'S SPEECH BUBBLE.
	this.drawSpeechBubble(entity, centerX, spriteTop);

},


// DRAW A PLAYER ENTITY
drawPlayerEntity(entity, tileSize) {

    const ctx = this.context;

    const centerX = entity.x * tileSize + tileSize / 2;
    const centerY = entity.y * tileSize + tileSize / 2;

    // Temporary player appearance.
    ctx.fillStyle = "#4f9bd6";
    ctx.fillRect(
        centerX - 9,
        centerY - 12,
        18,
        22
    );

    // Player name.
    if (typeof entity.name === "string" && entity.name.length > 0) {

        ctx.font = "10px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";

        ctx.fillStyle = "#000000";
        ctx.fillText(entity.name, centerX + 1, centerY - 13);

        ctx.fillStyle = "#ffffff";
        ctx.fillText(entity.name, centerX, centerY - 14);
    }
},

		// ANIMATION LOOP
		animate(timestamp) {

        // The current animation frame has started.
        this.animationFrameId = null;

        if (!this.lastMap || !this.lastCharacter) {
            return;
        }

        // Redraw the scene.
        // render() schedules another frame if someone is walking.
        this.render(
		this.lastMap,
		this.lastCharacter,
		this.lastOtherCharacters,
		this.lastMapEntities
		);

    },

// DRAW THE SELECTION HIGHLIGHT
drawSelectionHighlight(entity, tileSize) {

	if (!entity) return;

	const ctx = this.context;

	let centerX;
	let centerY;
	let radius;

	if (entity.type === "npc") {

		const state = this.updateCharacterAnimation(entity);

		centerX = state.renderX * tileSize + tileSize / 2;
		centerY = state.renderY * tileSize + tileSize / 2;
		radius = 19;

	} else if (entity.type === "player") {

		const state = this.updateCharacterAnimation(entity);

		centerX = state.renderX * tileSize + tileSize / 2;
		centerY = state.renderY * tileSize + tileSize / 2;
		radius = 19;

	} else {
		return;
	}

	ctx.save();

	ctx.strokeStyle = "#ffd54a";
	ctx.lineWidth = 2;
	ctx.shadowColor = "#ffcc33";
	ctx.shadowBlur = 7;

	ctx.beginPath();
	ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
	ctx.stroke();

	ctx.restore();
},


    // DRAW THE MAP
    render(map, character, otherCharacters = [], entities = []) {

        if (!this.context && !this.init()) {
            return false;
        }

        if (
            !map ||
            !Array.isArray(map.tiles) ||
            !map.tileTypes ||
            !Number.isSafeInteger(map.width) ||
            !Number.isSafeInteger(map.height) ||
            !Number.isSafeInteger(map.tileSize)
        ) {
            console.error("Invalid map data.");
            return false;
        }

        if (
            map.tiles.length !== map.height ||
            map.tiles.some(row =>
                !Array.isArray(row) || row.length !== map.width
            )
        ) {
            console.error("Map dimensions do not match its tile grid.");
            return false;
        }

        
        // Reset animation states when entering a different map.
		if (this.lastMap && this.lastMap.id !== map.id) {
			this.animationStates = {};
		}

		// Remember the current scene for animation.
		this.lastMap = map;
		this.lastCharacter = character;
		this.lastOtherCharacters = otherCharacters;
		this.lastMapEntities = entities;
        // Only resize the canvas when its dimensions change.
        const canvasWidth = map.width * map.tileSize;
        const canvasHeight = map.height * map.tileSize;

        if (
            this.canvas.width !== canvasWidth ||
            this.canvas.height !== canvasHeight
        ) {
            this.canvas.width = canvasWidth;
            this.canvas.height = canvasHeight;
        }

        const ctx = this.context;
        const tileSize = map.tileSize;

        ctx.imageSmoothingEnabled = false;

        // DRAW TILES
        for (let y = 0; y < map.height; y++) {

            for (let x = 0; x < map.width; x++) {

                const tileId = map.tiles[y][x];
                const tileType = map.tileTypes[String(tileId)];

                if (!tileType) {
                    console.error(
                        `Unknown tile type at (${x}, ${y}).`
                    );
                    return false;
                }

                ctx.fillStyle = tileType.color;

                ctx.fillRect(
                    x * tileSize,
                    y * tileSize,
                    tileSize,
                    tileSize
                );

                ctx.strokeStyle = "rgba(0, 0, 0, 0.12)";
                ctx.lineWidth = 1;

                ctx.strokeRect(
                    x * tileSize + 0.5,
                    y * tileSize + 0.5,
                    tileSize - 1,
                    tileSize - 1
                );

            }

        }

// DRAW GENERIC WORLD ENTITIES
if (Array.isArray(entities)) {

    entities.forEach(entity => {

        if (
            !entity ||
            !Number.isSafeInteger(entity.x) ||
            !Number.isSafeInteger(entity.y) ||
            entity.x < 0 ||
            entity.y < 0 ||
            entity.x >= map.width ||
            entity.y >= map.height
        ) {
            return;
        }

        // Draw NPCs.
        if (entity.type === "npc") {
            this.drawNPC(entity, tileSize);
        }

        // Draw other players.
        else if (
            entity.type === "player" &&
            (!character || entity.id !== `player:${character.id}`)
        ) {

            this.drawCharacter(entity, tileSize);
			
			// DRAW THE PLAYER'S SPEECH BUBBLE.
			const state = this.updateCharacterAnimation(entity);

			const bubbleCenterX =
				state.renderX * tileSize + tileSize / 2;

			const bubbleSpriteTop =
				state.renderY * tileSize + tileSize - 64;

			this.drawSpeechBubble(
				entity,
				bubbleCenterX,
				bubbleSpriteTop
			);
            
            // Display the player's name.
            const centerX = entity.x * tileSize + tileSize / 2;
            const centerY = entity.y * tileSize;

            ctx.font = "10px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";

            ctx.fillStyle = "#000000";
            ctx.fillText(entity.name, centerX + 1, centerY + 5);

            ctx.fillStyle = "#ffffff";
            ctx.fillText(entity.name, centerX, centerY + 4);
        }

    });

}

        

        // DRAW YOUR OWN PLAYER LAST
        if (
            character &&
            Number.isSafeInteger(character.x) &&
            Number.isSafeInteger(character.y) &&
            character.x >= 0 &&
            character.y >= 0 &&
            character.x < map.width &&
            character.y < map.height
        ) {

            this.drawCharacter(character, tileSize);
			// DRAW OUR OWN SPEECH BUBBLE.
			const ownState = this.updateCharacterAnimation(character);

			const ownCenterX =
				ownState.renderX * tileSize + tileSize / 2;

			const ownSpriteTop =
				ownState.renderY * tileSize + tileSize - 64;

			this.drawSpeechBubble(
				character,
				ownCenterX,
				ownSpriteTop
			);
        }
		
		// DRAW THE SELECTED ENTITY HIGHLIGHT.
		if (this.selectedEntity) {

			const selectedEntity = entities.find(
				entity => entity.id === this.selectedEntity.id
			);

			if (selectedEntity) {
				this.selectedEntity = selectedEntity;
				this.drawSelectionHighlight(
					selectedEntity,
					tileSize
				);
			} else {
				this.selectedEntity = null;
			}
		}
		
		// CHECK FOR ACTIVE SPEECH BUBBLES ON ALL ENTITIES.
		const hasActiveSpeechBubbles =
			entities.some(entity =>
				entity.speechBubble &&
				Date.now() < entity.speechBubble.expiresAt
			) ||
			(
				character &&
				character.speechBubble &&
				Date.now() < character.speechBubble.expiresAt
			);
		
		
		// KEEP REDRAWING WHILE A SPEECH BUBBLE IS VISIBLE.
		if (
			hasActiveSpeechBubbles &&
			this.animationFrameId === null
		) {
			this.animationFrameId = requestAnimationFrame(
				time => this.animate(time)
			);
		}
		
		
        // Start or continue animation if someone is walking.
        const hasWalkingCharacters = Object.values(
            this.animationStates
        ).some(state => state.walking);

        if (
            hasWalkingCharacters &&
            this.animationFrameId === null
        ) {
            this.animationFrameId = requestAnimationFrame(
                time => this.animate(time)
            );
        }

        return true;
    }
    


};
