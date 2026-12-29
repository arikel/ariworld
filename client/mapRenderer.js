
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
	
	// INDIVIDUAL CHARACTER ANIMATION STATES
    animationStates: {},
    
    // LOAD CHARACTER SPRITES
    loadSprites() {

        if (this.spriteSheet) {
            return;
        }

        this.spriteSheet = new Image();

        this.spriteSheet.onload = () => {

            this.spriteLoaded = true;

            console.log("Character sprites loaded.");

            if (currentMap && currentCharacter) {
				this.render(
					currentMap,
					currentCharacter,
					otherCharacters,
					mapEntities
				);
            }
        };

        this.spriteSheet.onerror = () => {
            console.error("Could not load character sprites.");
        };

        this.spriteSheet.src =
            "assets/characters/placeholder.png";
    },
    // INITIALIZE CANVAS
    init() {

        this.canvas = document.getElementById("gameCanvas");

        if (!this.canvas) {
            console.error("Game canvas not found.");
            return false;
        }

        this.context = this.canvas.getContext("2d");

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

    const key = String(character.id);
	/*
	console.log(
    "ANIMATION INPUT:",
    character.name,
    character.movement
	);
	*/
    let state = this.animationStates[key];

    // Map authoritative directions to sprite rows.
    const directionRows = {
        down: 0,
        up: 1,
        right: 2,
        left: 3
    };

    // Create an initial state for a new character.
    if (!state) {

        const direction = character.movement?.direction || "down";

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

            row: directionRows[direction] ?? 0,
            frame: 0,
            walking: false,
            lastFrameTime: 0
        };

        this.animationStates[key] = state;

        return state;
    }

    const now = performance.now();

    // Update the current visual position if already moving.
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
            state.frame = 0;

            state.renderX = state.targetX;
            state.renderY = state.targetY;

        }
    }

    // Read the authoritative facing direction.
    const direction = character.movement?.direction;

    if (directionRows[direction] !== undefined) {
        state.row = directionRows[direction];
    }

    // Detect a new movement command.
    const dx = character.x - state.x;
    const dy = character.y - state.y;

    if (dx !== 0 || dy !== 0) {

        // Start from the current visual position.
        state.startX = state.renderX;
        state.startY = state.renderY;

        state.targetX = character.x;
        state.targetY = character.y;

        state.moveStart = now;
        state.walking = true;
        state.frame = 1;
        state.lastFrameTime = now;

        // Remember the new logical position.
        state.x = character.x;
        state.y = character.y;

    }

    // Advance the walking animation.
    if (state.walking) {

        if (now - state.lastFrameTime >= 50) {

            state.frame++;

            if (state.frame > 3) {
                state.frame = 1;
            }

            state.lastFrameTime = now;

        }
    }

    return state;

},


	// DRAW A CHARACTER SPRITE
    drawCharacter(character, tileSize) {

        if (!this.spriteLoaded) {
            return;
        }

        const state = this.updateCharacterAnimation(character);

        const frameWidth = 32;
        const frameHeight = 64;

        const frame = Math.max(0, Math.min(3, state.frame));
        const row = Math.max(0, Math.min(3, state.row));

        const sourceX = frame * frameWidth;
        const sourceY = row * frameHeight;

        const playerX = state.renderX * tileSize;

		const playerY =	state.renderY * tileSize + tileSize - frameHeight;
        this.context.drawImage(
            this.spriteSheet,
            sourceX,
            sourceY,
            frameWidth,
            frameHeight,
            playerX,
            playerY,
            frameWidth,
            frameHeight
        );

    },
    
    // DRAW A BASIC NPC
drawNPC(entity, tileSize) {

    const ctx = this.context;

    const centerX = entity.x * tileSize + tileSize / 2;
    const centerY = entity.y * tileSize + tileSize / 2;

    // Temporary NPC appearance.
    ctx.fillStyle = "#d6a64f";
    ctx.fillRect(
        centerX - 9,
        centerY - 12,
        18,
        22
    );

    // NPC name.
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
