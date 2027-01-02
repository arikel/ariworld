const WebSocket = require("ws");
const accountManager = require("./accountManager");
const mapManager = require("./maps/mapManager");
const worldManager = require("./worldManager");
const entityFactory = require("./entities/entityFactory");
const npcManager = require("./entities/npcManager");
const worldClock = require("./world/worldClock");
const npcInteraction = require("./entities/npcInteraction");
const npcDialogue = require("./entities/npcDialogue");
const npcEncounterMemory = require("./entities/npcEncounterMemory");

// Initialize the game world before accepting connections.
worldManager.initialize();

// START THE ARIWORLD CLOCK
worldClock.start();




const wss = new WebSocket.Server({ port: 3000 });
console.log("Game server listening on port 3000");


// START AUTONOMOUS NPC MOVEMENT
npcManager.start(
	announceEntityUpdated,
	announceNPCStateChanged,
	announceNPCAmbientSpeech
);


// BROADCAST THE WORLD CLOCK TO ALL CONNECTED CLIENTS.
setInterval(() => {

	const time = worldClock.getTime();

	const packet = JSON.stringify({
		type: "world_clock_update",
		time: time
	});

	wss.clients.forEach(client => {

		if (client.readyState === WebSocket.OPEN) {
			client.send(packet);
		}

	});

}, 1000);

// BROADCAST A MESSAGE TO PLAYERS ON A MAP
function broadcastToMap(mapId, message, excludeConnection = null) {

    const serializedMessage = JSON.stringify(message);

    wss.clients.forEach(client => {

        if (
            client !== excludeConnection &&
            client.readyState === WebSocket.OPEN &&
            client.character &&
            client.character.map_id === mapId
        ) {
            client.send(serializedMessage);
        }
    });
}

// ANNOUNCE A NEW ENTITY
function announceEntityAdded(entity) {

    broadcastToMap(entity.mapId, {
        type: "entity_added",
        entity: entityFactory.toClientEntity(entity)
    });
}

// ANNOUNCE AN ENTITY UPDATE
function announceEntityUpdated(entity) {

    broadcastToMap(entity.mapId, {
        type: "entity_updated",
        entity: entityFactory.toClientEntity(entity)
    });
}

// ANNOUNCE AN NPC'S PUBLIC AI STATE CHANGE.
function announceNPCStateChanged(npc) {

	broadcastToMap(npc.mapId, {
		type: "npc_state_update",
		npcId: npc.id,
		name: npc.name,
		state: npc.state
	});
}


// ANNOUNCE AMBIENT SPEECH FROM AN NPC
function announceNPCAmbientSpeech(npc, message) {

	if (
		!npc ||
		npc.type !== "npc" ||
		typeof message !== "string" ||
		!message.trim()
	) {
		return false;
	}

	broadcastToMap(npc.mapId, {
		type: "npc_ambient_speech",
		npcId: npc.id,
		npcName: npc.name,
		message: message.trim()
	});

	return true;
}


// ANNOUNCE ENTITY REMOVAL
function announceEntityRemoved(entityId, mapId) {

    broadcastToMap(mapId, {
        type: "entity_removed",
        entityId: entityId,
        mapId: mapId
    });
}

// REMOVE AN ONLINE CHARACTER FROM THE GAME WORLD.
function removeOnlineCharacter(characterId) {

	const entityId = `player:${characterId}`;

	wss.clients.forEach(client => {

		if (client.characterId !== characterId || !client.character) {
			return;
		}

		const mapId = client.character.map_id;

		// Cancel active NPC interactions.
		npcInteraction.cancelEntityInteractions(entityId);

		// Cancel any pending movement-stop timer.
		clearTimeout(client.movementStopTimer);
		client.movementStopTimer = null;

		// Announce entity removal.
		announceEntityRemoved(entityId, mapId);

		// Remove the runtime entity.
		worldManager.removeEntity(entityId, mapId);

		// Remove the connection from map tracking.
		worldManager.removePlayer(mapId, client);

		// Clear the connection's character selection.
		client.characterId = null;
		client.character = null;

	});
}

wss.on("connection", (ws) => {
	ws.lastMoveTime = 0;
	console.log("Client connected");

    // Send welcome message
    ws.send(JSON.stringify({
        type: "welcome",
        message: "Welcome to the game server!"
    }));

    ws.on("message", async (data) => {

        let message;

        // Parse incoming JSON
        try {
            message = JSON.parse(data.toString());
        } catch (err) {
            ws.send(JSON.stringify({
                type: "error",
                message: "Invalid JSON."
            }));
            return;
        }

        try {

            // REGISTRATION
            if (message.type === "register") {

                const result = await accountManager.register(
                    message.username,
                    message.password,
                    message.email
                );

                if (result.success) {
                    ws.send(JSON.stringify({
                        type: "register_success",
                        message: "Account created successfully!",
                        accountId: result.accountId
                    }));
                } else {
                    ws.send(JSON.stringify({
                        type: "register_error",
                        message: result.message
                    }));
                }

            }

            // LOGIN
            else if (message.type === "login") {

                const result = await accountManager.login(
                    message.username,
                    message.password
                );

                if (result.success) {
					// CLEAN UP ANY PREVIOUS CHARACTER SELECTION.
					if (ws.character) {

						const entityId = `player:${ws.character.id}`;
						const mapId = ws.character.map_id;

						// Cancel active NPC interactions.
						npcInteraction.cancelEntityInteractions(entityId);

						// Cancel any pending movement-stop timer.
						clearTimeout(ws.movementStopTimer);
						ws.movementStopTimer = null;

						// Announce the player leaving.
						announceEntityRemoved(entityId, mapId);

						// Remove the runtime entity.
						worldManager.removeEntity(entityId, mapId);

						// Remove the connection from map tracking.
						worldManager.removePlayer(mapId, ws);
					}

					// CLEAR THE PREVIOUS CHARACTER SELECTION.
					ws.characterId = null;
					ws.character = null;
					
                    // Associate this connection with the account
                    ws.accountId = result.accountId;
                    ws.username = result.username;
                    ws.role = result.role;

                    ws.send(JSON.stringify({
                        type: "login_success",
                        message: "Login successful!",
                        accountId: result.accountId,
                        username: result.username,
                        role: result.role
                    }));

                    console.log(
                        `User logged in: ${ws.username} (${ws.role})`
                    );

                } else {
                    ws.send(JSON.stringify({
                        type: "login_error",
                        message: result.message
                    }));
                }

            }

            // CHARACTER: CREATE
            else if (message.type === "character_create") {

                if (!ws.accountId) {
                    ws.send(JSON.stringify({
                        type: "character_error",
                        message: "You must log in first."
                    }));
                    return;
                }

                const result = accountManager.createCharacter(
                    ws.accountId,
                    message.name
                );

                ws.send(JSON.stringify({
                    type: "character_create_result",
                    ...result
                }));
            }

            // CHARACTER: LIST
            else if (message.type === "character_list") {

                if (!ws.accountId) {
                    ws.send(JSON.stringify({
                        type: "character_error",
                        message: "You must log in first."
                    }));
                    return;
                }

                const characters = accountManager.getCharacters(
                    ws.accountId
                );

                ws.send(JSON.stringify({
                    type: "character_list_result",
                    characters: characters
                }));
            }

            // CHARACTER: DELETE
            else if (message.type === "character_delete") {

                if (!ws.accountId) {
                    ws.send(JSON.stringify({
                        type: "character_error",
                        message: "You must log in first."
                    }));
                    return;
                }

                const result = accountManager.deleteCharacter(
					message.characterId,
					ws.accountId
				);

				// REMOVE THE CHARACTER FROM THE WORLD IF IT IS ONLINE.
				if (result.success) {
					removeOnlineCharacter(result.characterId);
				}

				ws.send(JSON.stringify({
					type: "character_delete_result",
					...result
				}));
            }


           
            
            // CHARACTER: SELECT
            else if (message.type === "character_select") {

                if (!ws.accountId) {
                    ws.send(JSON.stringify({
                        type: "character_select_result",
                        success: false,
                        message: "You must log in first."
                    }));
                    return;
                }

                // Remove any previous selection from its map.
				if (ws.character) {

					const entityId = `player:${ws.character.id}`;
					const mapId = ws.character.map_id;
					
					// CANCEL ACTIVE NPC INTERACTIONS.
					npcInteraction.cancelEntityInteractions(entityId);
					
					// ANNOUNCE ENTITY REMOVAL
					announceEntityRemoved(entityId, mapId);

					// Remove the runtime entity.
					worldManager.removeEntity(entityId, mapId);

					// Remove the connection from player tracking.
					worldManager.removePlayer(mapId, ws);
				}

				// Clear any previous selection.
				ws.characterId = null;
				ws.character = null;

                // Retrieve only a character belonging to this account
                const character = accountManager.getCharacterForAccount(
                    ws.accountId,
                    message.characterId
                );

                if (!character) {
                    ws.send(JSON.stringify({
                        type: "character_select_result",
                        success: false,
                        message: "Character not found or does not belong to your account."
                    }));
                    return;
                }
				// Make sure this character isn't already being played.
				let characterAlreadyOnline = false;

				wss.clients.forEach((client) => {

					if (
						client !== ws &&
						client.readyState === WebSocket.OPEN &&
						client.characterId === character.id
					) {
						characterAlreadyOnline = true;
					}

				});

				if (characterAlreadyOnline) {
					ws.send(JSON.stringify({
						type: "character_select_result",
						success: false,
						message: "This character is already online."
					}));
					return;
				}
                // Load the character's assigned map
                let map;

                try {
                    //map = mapManager.getMap(character.map_id);
                    map = worldManager.getMap(character.map_id);

					if (!map) {
						throw new Error("Character map is not loaded in the world.");
					}
                } catch (error) {
                    console.error("Map loading failed:", error);

                    ws.send(JSON.stringify({
                        type: "character_select_result",
                        success: false,
                        message: "Could not load the character's map."
                    }));

                    return;
                }

                // Validate the character's saved position
                if (
                    !Number.isSafeInteger(character.x) ||
                    !Number.isSafeInteger(character.y) ||
                    character.x < 0 ||
                    character.y < 0 ||
                    character.x >= map.width ||
                    character.y >= map.height
                ) {
                    ws.send(JSON.stringify({
                        type: "character_select_result",
                        success: false,
                        message: "The character has an invalid map position."
                    }));

                    return;
                }

                // Make sure the starting tile is walkable
                const startingTileId = map.tiles[character.y][character.x];
                const startingTile = map.tileTypes[String(startingTileId)];

                if (!startingTile.walkable) {
                    ws.send(JSON.stringify({
                        type: "character_select_result",
                        success: false,
                        message: "The character's starting position is blocked."
                    }));

                    return;
                }
			
                // Store the verified selection on this connection
				ws.characterId = character.id;
				ws.character = character;

				// Create the player's runtime entity.
				const playerEntity = entityFactory.createPlayerEntity(
					character,
					ws
				);

				// Register the player entity in the world.
				worldManager.addEntity(playerEntity);
				
				// ANNOUNCE THE NEW PLAYER ENTITY
				announceEntityAdded(playerEntity);
				
				// GET ALL CLIENT-SAFE ENTITIES ON THIS MAP.
				const mapEntities = worldManager.getClientMapEntities(
					character.map_id
				).map(entity => {

					if (entity.type === "npc") {

						return {
							...entity,
							state: npcManager.getPublicState(entity.id)
						};
					}

					return entity;
				});
				
				// Keep the existing player connection tracking for now.
				worldManager.addPlayer(character.map_id, ws);
				// FIND OTHER PLAYERS ALREADY ON THIS MAP
				const otherCharacters = [];

				wss.clients.forEach((client) => {

					if (
						client !== ws &&
						client.readyState === WebSocket.OPEN &&
						client.character &&
						client.character.map_id === character.map_id
					) {

						otherCharacters.push({
							id: client.character.id,
							name: client.character.name,
							x: client.character.x,
							y: client.character.y
						});

					}

				});
                // Send the character and map to the client
				ws.send(JSON.stringify({
					type: "character_select_result",
					success: true,
					character: character,
					map: map,
					otherCharacters: otherCharacters,
					mapEntities: mapEntities
				}));
				
			console.log(
                    `Character selected: ${character.name} by ${ws.username}`
                );
            }


            // PLAYER: MOVE
            else if (message.type === "player_move") {

                // Require an authenticated account and selected character.
                if (!ws.accountId || !ws.characterId) {
                    ws.send(JSON.stringify({
                        type: "player_move_result",
                        success: false,
                        message: "You must select a character first."
                    }));
                    return;
                }

                // Accept exactly one tile of movement in one direction.
                // Accept one tile of movement in any of eight directions.
				const validDirection =
					Number.isInteger(message.dx) &&
					Number.isInteger(message.dy) &&
					Math.abs(message.dx) <= 1 &&
					Math.abs(message.dy) <= 1 &&
					(message.dx !== 0 || message.dy !== 0);
                

                if (!validDirection) {
                    ws.send(JSON.stringify({
                        type: "player_move_result",
                        success: false,
                        message: "Invalid movement direction."
                    }));
                    return;
                }
                
				// Enforce server-side movement speed.
				const now = Date.now();
				const movementInterval = 120;
				
				if (now - ws.lastMoveTime < movementInterval) {
					ws.send(JSON.stringify({
						type: "player_move_result",
						success: false,
						message: "Moving too fast."
					}));
					return;
				}
				
                // Retrieve the character again from the database.
                const character = accountManager.getCharacterForAccount(
                    ws.accountId,
                    ws.characterId
                );

                if (!character) {
                    ws.characterId = null;
                    ws.character = null;

                    ws.send(JSON.stringify({
                        type: "player_move_result",
                        success: false,
                        message: "Character not found or account inactive."
                    }));
                    return;
                }

                // Load the character's current map.
                let map;

                try {
                    //map = mapManager.getMap(character.map_id);
                    map = worldManager.getMap(character.map_id);

					if (!map) {
						throw new Error("Character map is not loaded in the world.");
					}
                } catch (error) {
                    console.error("Movement map loading failed:", error);

                    ws.send(JSON.stringify({
                        type: "player_move_result",
                        success: false,
                        message: "Could not load the character's map."
                    }));
                    return;
                }

                // Validate the character's current position.
                if (
                    !Number.isSafeInteger(character.x) ||
                    !Number.isSafeInteger(character.y) ||
                    character.x < 0 ||
                    character.y < 0 ||
                    character.x >= map.width ||
                    character.y >= map.height
                ) {
                    ws.send(JSON.stringify({
                        type: "player_move_result",
                        success: false,
                        message: "Invalid character position."
                    }));
                    return;
                }

				// Calculate the requested destination.
				let nextX = character.x + message.dx;
				let nextY = character.y + message.dy;
				// Determine the authoritative facing direction.
				let direction;

				if (message.dx > 0) direction = "right";
				else if (message.dx < 0) direction = "left";
				else if (message.dy < 0) direction = "up";
				else direction = "down";
                // Prevent movement outside the map.// Check whether a position is inside the map and walkable.
function isWalkable(x, y) {

    if (
        x < 0 ||
        y < 0 ||
        x >= map.width ||
        y >= map.height
    ) {
        return false;
    }

    const tileId = map.tiles[y][x];
    const tileType = map.tileTypes[String(tileId)];

    return !!tileType && tileType.walkable;
}


// Handle diagonal movement and collision sliding.
if (message.dx !== 0 && message.dy !== 0) {

    const diagonalClear =
        isWalkable(nextX, nextY) &&
        isWalkable(character.x + message.dx, character.y) &&
        isWalkable(character.x, character.y + message.dy);

    if (!diagonalClear) {

        // Try horizontal movement first.
        const horizontalX = character.x + message.dx;

        if (isWalkable(horizontalX, character.y)) {

            nextX = horizontalX;
            nextY = character.y;

        } else {

            // If horizontal movement is blocked, try vertical.
            const verticalY = character.y + message.dy;

            if (isWalkable(character.x, verticalY)) {

                nextX = character.x;
                nextY = verticalY;

            } else {

                ws.send(JSON.stringify({
                    type: "player_move_result",
                    success: false,
                    message: "Movement blocked."
                }));

                return;
            }
        }
    }

	} else {

		// Normal horizontal or vertical movement.
		if (!isWalkable(nextX, nextY)) {

			ws.send(JSON.stringify({
				type: "player_move_result",
				success: false,
				message: "That tile is blocked."
			}));

			return;
		}
	}
		// Check the destination tile.
		const tileId = map.tiles[nextY][nextX];
		const tileType = map.tileTypes[String(tileId)];

		if (!tileType || !tileType.walkable) {
			ws.send(JSON.stringify({
				type: "player_move_result",
				success: false,
				message: "That tile is blocked."
			}));
			return;
		}
		
		// Check whether the destination tile is a map transition.
		const transition = (map.transitions || []).find(
			item => item.x === nextX && item.y === nextY
		);

		if (transition) {

			let destinationMap;

			try {
				destinationMap = worldManager.getMap(
				transition.targetMap
			);

			if (!destinationMap) {
				throw new Error("Destination map is not loaded in the world.");
			}
			
			} catch (error) {
				console.error("Transition map loading failed:", error);

				ws.send(JSON.stringify({
					type: "player_move_result",
					success: false,
					message: "Could not load the destination map."
				}));

				return;
			}

			const targetX = transition.targetX;
			const targetY = transition.targetY;

			// Validate the arrival position.
			if (
				targetX >= destinationMap.width ||
				targetY >= destinationMap.height
			) {
				ws.send(JSON.stringify({
					type: "player_move_result",
					success: false,
					message: "Invalid destination position."
				}));

				return;
			}

			const destinationTileId =
				destinationMap.tiles[targetY][targetX];

			const destinationTile =
				destinationMap.tileTypes[String(destinationTileId)];

			if (!destinationTile || !destinationTile.walkable) {
				ws.send(JSON.stringify({
					type: "player_move_result",
					success: false,
					message: "The destination tile is blocked."
				}));

				return;
			}

			// Save the new map and arrival position.
			const updated = accountManager.updateCharacterPosition(
				ws.accountId,
				ws.characterId,
				targetX,
				targetY,
				transition.targetMap
			);

			if (!updated) {
				ws.send(JSON.stringify({
					type: "player_move_result",
					success: false,
					message: "Could not save the map transition."
				}));

				return;
			}

			ws.lastMoveTime = now;

			// Move this player between map populations.
			worldManager.removePlayer(character.map_id, ws);
			worldManager.addPlayer(transition.targetMap, ws);
			// Announce the entity leaving the old map.
			announceEntityRemoved(
				`player:${character.id}`,
				character.map_id
			);
			
			// CANCEL ACTIVE INTERACTIONS BEFORE LEAVING THE MAP.
			npcInteraction.cancelEntityInteractions(
				`player:${character.id}`
			);
			
			// Move the player's runtime entity between maps.
			worldManager.removeEntity(
				`player:${character.id}`,
				character.map_id
			);

			const updatedPlayerEntity = entityFactory.createPlayerEntity(
				{
					...character,
					map_id: transition.targetMap,
					x: targetX,
					y: targetY
				},
				ws
			);

			worldManager.addEntity(updatedPlayerEntity);

			// Announce the entity arriving on the new map.
			announceEntityAdded(updatedPlayerEntity);
			
			// Update this connection's character.
			ws.character = {
				...character,
				map_id: transition.targetMap,
				x: targetX,
				y: targetY
			};

			// Find players already on the destination map.
			const otherCharacters = [];

			wss.clients.forEach((client) => {

				if (
					client !== ws &&
					client.readyState === WebSocket.OPEN &&
					client.character &&
					client.character.map_id === transition.targetMap
				) {
					otherCharacters.push({
						id: client.character.id,
						name: client.character.name,
						x: client.character.x,
						y: client.character.y
					});
				}

			});


			// Send the destination map to the moving player.
			ws.send(JSON.stringify({
				type: "player_move_result",
				success: true,
				characterId: character.id,
				mapTransition: true,
				map: destinationMap,
				character: ws.character,
				x: targetX,
				y: targetY,
				otherCharacters: otherCharacters,
				mapEntities: worldManager.getClientMapEntities(
					transition.targetMap
					).map(entity => {
						if (entity.type === "npc") {
							return {
								...entity,
								state: npcManager.getPublicState(entity.id)
							};
						}
					return entity;
				})
			}));

			console.log(
				`${character.name} moved from ${character.map_id} to ${transition.targetMap}`
			);

			return;
		}

		
		// Save the approved position.
		const updated = accountManager.updateCharacterPosition(
			ws.accountId,
			ws.characterId,
			nextX,
			nextY
		);

		if (!updated) {
			ws.send(JSON.stringify({
				type: "player_move_result",
				success: false,
				message: "Could not save character position."
			}));
			return;
		}
		
		// Record the successful movement time.
		ws.lastMoveTime = now;
		
		// Update the character stored on this connection.
		ws.character = {
			...character,
			x: nextX,
			y: nextY
		};
		// Update the player's runtime entity.
		const playerEntity = worldManager.getEntity(
			`player:${character.id}`,
			character.map_id
		);
		
	if (playerEntity) {

		

		// Update position and movement state together.
		const entityUpdated = worldManager.updateEntity(
			playerEntity.id,
			playerEntity.mapId,
			{
				x: nextX,
				y: nextY,
				movement: {
					moving: true,
					direction: direction
				}
			}
		);
		
		// CHECK WHETHER THE PLAYER HAS MOVED AWAY FROM ACTIVE NPC INTERACTIONS.
		if (entityUpdated) {
			const interactions = npcInteraction.getEntityInteractions(
				playerEntity.id
			);

			for (const interaction of interactions) {
				if (interaction.status !== "active") {
					continue;
				}

				// VALIDATE THE DISTANCE BETWEEN THE PARTICIPANTS.
				const stillValid = npcInteraction.validateInteraction(
					interaction.id
				);

				// NOTIFY THE PLAYER IF THE CONVERSATION WAS CANCELLED.
				if (!stillValid) {
					ws.send(JSON.stringify({
						type: "conversation_ended",
						interactionId: interaction.id,
						npcId: interaction.npcId,
						npcName: interaction.npcName,
						reason: "walked_away",
						message: `You moved too far away from ${interaction.npcName}.`
					}));
				}
			}
		}

		if (entityUpdated) {
			announceEntityUpdated(playerEntity);

			// Restart the movement-stop timer.
			clearTimeout(ws.movementStopTimer);

			const entityId = playerEntity.id;
			const mapId = playerEntity.mapId;

			ws.movementStopTimer = setTimeout(() => {

				ws.movementStopTimer = null;

				// Ignore the timer if the player changed map or character.
				if (
					!ws.character ||
					`player:${ws.character.id}` !== entityId ||
					ws.character.map_id !== mapId
				) {
					return;
				}

				// Stop moving, but preserve the facing direction.
				const stopped = worldManager.updateEntity(
					entityId,
					mapId,
					{
						movement: {
							moving: false
						}
					}
				);

				if (stopped) {
					const entity = worldManager.getEntity(entityId, mapId);

					if (entity) {
						announceEntityUpdated(entity);
					}
				}

			}, 250);
		}
	}

			
		

		// Confirm the approved position to the player who moved.
		ws.send(JSON.stringify({
			type: "player_move_result",
			success: true,
			characterId: character.id,
			x: nextX,
			y: nextY,
			direction: direction
		}));

	   

	}

	// PLAYER: START A CONVERSATION WITH AN NPC
	else if (message.type === "conversation_start") {

		// REQUIRE AN AUTHENTICATED PLAYER.
		if (!ws.accountId || !ws.characterId || !ws.character) {
			ws.send(JSON.stringify({
				type: "conversation_start_result",
				success: false,
				message: "You must select a character first."
			}));
			return;
		}

		// FIND THE PLAYER'S RUNTIME ENTITY.
		const playerEntity = worldManager.getEntity(
			`player:${ws.characterId}`,
			ws.character.map_id
		);

		if (!playerEntity) {
			ws.send(JSON.stringify({
				type: "conversation_start_result",
				success: false,
				message: "Your character is not present in the world."
			}));
			return;
		}

		// FIND THE REQUESTED NPC ON THE SAME MAP.
		const npc = worldManager.getEntity(
			message.npcId,
			ws.character.map_id
		);

		if (!npc || npc.type !== "npc") {
			ws.send(JSON.stringify({
				type: "conversation_start_result",
				success: false,
				message: "That NPC could not be found."
			}));
			return;
		}

		// REQUIRE THE PLAYER TO BE WITHIN INTERACTION RANGE.
		const distance =
			Math.abs(playerEntity.x - npc.x) +
			Math.abs(playerEntity.y - npc.y);

		if (distance > 1) {
			ws.send(JSON.stringify({
				type: "conversation_start_result",
				success: false,
				message: "You are too far away to talk."
			}));
			return;
		}

		// CREATE THE INTERACTION.
		const interaction = npcInteraction.initiateInteraction(
			npc,
			playerEntity
		);

		if (!interaction) {
			ws.send(JSON.stringify({
				type: "conversation_start_result",
				success: false,
				message: "A conversation with this NPC is already active."
			}));
			return;
		}
		
		// GENERATE THE NPC'S GREETING BEFORE RECORDING THE ENCOUNTER.
		const greeting = npcDialogue.generateGreeting(
			npc,
			playerEntity
		);

		if (!greeting) {
			npcInteraction.cancelInteraction(interaction.id);

			ws.send(JSON.stringify({
				type: "conversation_start_result",
				success: false,
				message: "The NPC cannot respond right now."
			}));
			return;
		}

		// RECORD THIS SUCCESSFUL CONVERSATION IN THE NPC'S MEMORY.
		npcEncounterMemory.recordEncounter(
			npc,
			playerEntity,
			"conversation"
		);
		
		// RECORD THE NPC'S GREETING IN THE CONVERSATION HISTORY.
		npcInteraction.addConversationMessage(
			interaction.id,
			npc.id,
			npc.name,
			greeting.text
		);
		
		// SET THE NPC'S STATE TO TALKING.
		const conversationStarted = npcManager.startNPCConversation(npc.id);

		const brain = npcManager.getBrain(npc.id);

		console.log("CONVERSATION STATE DEBUG:", {
			npcId: npc.id,
			npcState: brain?.state,
			previousState: brain?.previousState,
			conversationStarted: conversationStarted,
			interactionStarted: interaction.conversation.started
		});
		
		// SEND THE GREETING PRIVATELY TO THE PLAYER.
		ws.send(JSON.stringify({
			type: "conversation_start_result",
			success: true,
			interactionId: interaction.id,
			npcId: npc.id,
			npcName: npc.name,
			greeting: greeting.text,
			message: greeting.text
		}));

	}


	// PLAYER: SEND A MESSAGE TO AN NPC
	else if (message.type === "conversation_message") {

		// REQUIRE AN AUTHENTICATED PLAYER.
		if (!ws.accountId || !ws.characterId || !ws.character) {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "You must select a character first."
			}));
			return;
		}

		// VALIDATE THE MESSAGE.
		if (
			typeof message.message !== "string" ||
			!message.message.trim() ||
			message.message.length > 200
		) {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "Invalid message. Maximum length is 200 characters."
			}));
			return;
		}

		// VALIDATE THE INTERACTION ID.
		if (
			typeof message.interactionId !== "string" ||
			!message.interactionId
		) {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "Invalid conversation."
			}));
			return;
		}

		// FIND THE PLAYER'S RUNTIME ENTITY.
		const playerEntity = worldManager.getEntity(
			`player:${ws.characterId}`,
			ws.character.map_id
		);

		if (!playerEntity) {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "Your character is not present in the world."
			}));
			return;
		}

		// FIND THE ACTIVE INTERACTION.
		const interaction = npcInteraction.getInteraction(
			message.interactionId
		);
		/*
		console.log("CONVERSATION DEBUG:", {
			messageNpcId: message.npcId,
			messageInteractionId: message.interactionId,
			playerEntityId: playerEntity.id,
			playerMapId: playerEntity.mapId,
			interaction: interaction ? {
				npcId: interaction.npcId,
				targetId: interaction.targetId,
				mapId: interaction.mapId,
				status: interaction.status
			} : null
		});
		*/
		if (
			!interaction ||
			interaction.status !== "active" ||
			interaction.targetId !== playerEntity.id ||
			interaction.npcId !== message.npcId ||
			interaction.mapId !== playerEntity.mapId
		) {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "This conversation is no longer available."
			}));
			return;
		}

		// VALIDATE THAT THE PARTICIPANTS ARE STILL CLOSE ENOUGH.
		if (!npcInteraction.validateInteraction(interaction.id)) {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "You are too far away to continue talking."
			}));
			return;
		}

		// FIND THE NPC.
		const npc = worldManager.getEntity(
			interaction.npcId,
			interaction.mapId
		);

		if (!npc || npc.type !== "npc") {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "That NPC is no longer available."
			}));
			return;
		}

		// GENERATE THE NPC'S RESPONSE.
		const response = npcDialogue.generateResponse(
			npc,
			playerEntity,
			message.message.trim()
		);
		
		// CHECK WHETHER THE PLAYER IS SAYING FAREWELL.
		const isFarewell = /^(bye|goodbye|farewell|see you|got to go|i have to go)\b/i
			.test(message.message.trim());
		
		if (!response) {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "The NPC cannot respond right now."
			}));
			return;
		}

		// RECORD THE PLAYER'S MESSAGE.
		const playerMessage = npcInteraction.addConversationMessage(
			interaction.id,
			playerEntity.id,
			playerEntity.name,
			message.message.trim()
		);

		if (!playerMessage) {
			ws.send(JSON.stringify({
				type: "conversation_message_result",
				success: false,
				message: "Could not record your message."
			}));
			return;
		}

		// RECORD THE NPC'S RESPONSE.
		const npcMessage = npcInteraction.addConversationMessage(
			interaction.id,
			npc.id,
			npc.name,
			response.text
		);

		// SEND BOTH MESSAGES PRIVATELY TO THE PLAYER.
		ws.send(JSON.stringify({
			type: "conversation_message_result",
			success: true,
			interactionId: interaction.id,
			npcId: npc.id,
			playerMessage: playerMessage,
			npcMessage: npcMessage
			
		}));
		
		// COMPLETE THE INTERACTION IF THE PLAYER SAID FAREWELL.
		if (isFarewell && npcInteraction.completeInteraction(interaction.id)) {
			npcManager.endNPCConversation(npc.id);

			ws.send(JSON.stringify({
				type: "conversation_ended",
				interactionId: interaction.id,
				npcId: npc.id,
				npcName: npc.name,
				message: "The conversation has ended."
			}));
		}

	}


// ADMIN: DASHBOARD AND ACCOUNT MANAGEMENT
else if (

	message.type === "admin_stats" ||
	message.type === "admin_list_accounts" ||
	message.type === "admin_set_role" ||
	message.type === "admin_set_suspension" ||
	message.type === "admin_delete_account" ||
	message.type === "admin_delete_character"
) {

    // Verify that this connection is authenticated as admin
    //if (!ws.accountId || ws.role !== "admin") {
	if (!ws.accountId || !accountManager.isActiveAdmin(ws.accountId)) {
        ws.send(JSON.stringify({
            type: "admin_error",
            message: "Administrator access denied."
        }));
        return;
    }

    // ADMIN: DASHBOARD STATISTICS
    if (message.type === "admin_stats") {

        const stats = accountManager.getDashboardStats();

        ws.send(JSON.stringify({
            type: "admin_stats_success",
            stats: stats
        }));

    }

    // ADMIN: ACCOUNT LIST
    else if (message.type === "admin_list_accounts") {

        const accounts = accountManager.listAccounts();

        ws.send(JSON.stringify({
            type: "admin_accounts_success",
            accounts: accounts
        }));

    }

    // ADMIN: CHANGE ACCOUNT ROLE
    else if (message.type === "admin_set_role") {

        const result = accountManager.setAccountRole(
            message.accountId,
            message.role,
            ws.accountId
        );

        ws.send(JSON.stringify({
            type: "admin_set_role_result",
            success: result.success,
            message: result.message,
            accountId: result.accountId,
            role: result.role
        }));

        if (result.success) {

            // Update any existing connections belonging to this account
            wss.clients.forEach((client) => {

                if (
                    client.accountId === result.accountId &&
                    client.readyState === WebSocket.OPEN
                ) {
                    client.role = result.role;

                    client.send(JSON.stringify({
                        type: "account_role_updated",
                        role: result.role
                    }));
                }

            });

            // Refresh the administrator dashboard
            ws.send(JSON.stringify({
                type: "admin_stats_success",
                stats: accountManager.getDashboardStats()
            }));

            ws.send(JSON.stringify({
                type: "admin_accounts_success",
                accounts: accountManager.listAccounts()
            }));

        }

    }
	
    // ADMIN: SUSPEND OR RESTORE ACCOUNT
    else if (message.type === "admin_set_suspension") {

        const result = accountManager.setAccountSuspension(
            message.accountId,
            message.suspended,
            ws.accountId
        );

        ws.send(JSON.stringify({
            type: "admin_set_suspension_result",
            success: result.success,
            message: result.message,
            accountId: result.accountId,
            suspended: result.suspended
        }));

        if (result.success) {

            if (result.suspended) {

                wss.clients.forEach((client) => {

                    if (
                        client.accountId === result.accountId &&
                        client.readyState === WebSocket.OPEN
                    ) {
                        client.send(JSON.stringify({
                            type: "account_suspended",
                            message: "Your account has been suspended."
                        }));

                        client.close(1008, "Account suspended");
                    }

                });

            }

            ws.send(JSON.stringify({
                type: "admin_stats_success",
                stats: accountManager.getDashboardStats()
            }));

            ws.send(JSON.stringify({
                type: "admin_accounts_success",
                accounts: accountManager.listAccounts()
            }));

        }

    }

    // ADMIN: DELETE ACCOUNT
    else if (message.type === "admin_delete_account") {

        const result = accountManager.deleteAccount(
            message.accountId,
            ws.accountId
        );

        ws.send(JSON.stringify({
            type: "admin_delete_account_result",
            success: result.success,
            message: result.message,
            accountId: result.accountId,
            username: result.username
        }));

        if (result.success) {

            wss.clients.forEach((client) => {

                if (
                    client.accountId === result.accountId &&
                    client.readyState === WebSocket.OPEN
                ) {
                    client.send(JSON.stringify({
                        type: "account_deleted",
                        message: "Your account has been deleted."
                    }));

                    client.close(1008, "Account deleted");
                }

            });

            ws.send(JSON.stringify({
                type: "admin_stats_success",
                stats: accountManager.getDashboardStats()
            }));

            ws.send(JSON.stringify({
                type: "admin_accounts_success",
                accounts: accountManager.listAccounts()
            }));

        }

    }

    // ADMIN: DELETE CHARACTER
    else if (message.type === "admin_delete_character") {

	const result = accountManager.deleteCharacter(
		message.characterId,
		ws.accountId
	);

	// REMOVE THE CHARACTER FROM THE WORLD IF IT IS ONLINE.
	if (result.success) {
		removeOnlineCharacter(result.characterId);
	}

	ws.send(JSON.stringify({
		type: "admin_delete_character_result",
		...result
	}));
	}
}

	// CHAT / BROADCAST
	else if (message.type === "chat") {

		// REQUIRE A SELECTED CHARACTER.
		if (!ws.accountId || !ws.characterId || !ws.character) {
			ws.send(JSON.stringify({
				type: "chat_error",
				message: "You must select a character first."
			}));
			return;
		}

		// VALIDATE THE CHAT MESSAGE.
		if (
			typeof message.message !== "string" ||
			!message.message.trim() ||
			message.message.length > 200
		) {
			ws.send(JSON.stringify({
				type: "chat_error",
				message: "Invalid chat message. Maximum length is 200 characters."
			}));
			return;
		}

		// BROADCAST ONLY SERVER-APPROVED CHAT DATA.
		broadcastToMap(ws.character.map_id, {
			type: "broadcast",
			message: {
				type: "chat",
				characterId: ws.characterId,
				username: ws.character.name,
				message: message.message.trim()
			}
		});
	}
	
	// PRIVATE CHAT
	else if (message.type === "private_chat") {

		// REQUIRE A SELECTED CHARACTER.
		if (!ws.accountId || !ws.characterId || !ws.character) {
			ws.send(JSON.stringify({
				type: "private_chat_error",
				message: "You must select a character first."
			}));
			return;
		}

		// VALIDATE THE RECIPIENT.
		const targetId = Number(message.targetId);

		if (
			!Number.isSafeInteger(targetId) ||
			targetId <= 0 ||
			targetId === Number(ws.characterId)
		) {
			ws.send(JSON.stringify({
				type: "private_chat_error",
				message: "Invalid private message recipient."
			}));
			return;
		}

		// VALIDATE THE MESSAGE.
		if (
			typeof message.message !== "string" ||
			!message.message.trim() ||
			message.message.length > 200
		) {
			ws.send(JSON.stringify({
				type: "private_chat_error",
				message: "Invalid private message. Maximum length is 200 characters."
			}));
			return;
		}

		// FIND THE RECIPIENT'S ACTIVE CONNECTION.
		let recipient = null;

		for (const client of wss.clients) {

			if (
				client !== ws &&
				client.readyState === WebSocket.OPEN &&
				client.character &&
				String(client.characterId) === String(targetId)
			) {
				recipient = client;
				break;
			}

		}

		// INFORM THE SENDER IF THE RECIPIENT IS OFFLINE.
		if (!recipient) {
			ws.send(JSON.stringify({
				type: "private_chat_error",
				message: "That player is currently offline."
			}));
			return;
		}

		// CREATE A SERVER-APPROVED PRIVATE MESSAGE.
		const privateMessage = {
			type: "private_chat_message",
			senderId: ws.characterId,
			recipientId: recipient.characterId,
			senderName: ws.character.name,
			recipientName: recipient.character.name,
			message: message.message.trim()
		};

		// DELIVER ONLY TO THE TWO PARTICIPANTS.
		const packet = JSON.stringify(privateMessage);

		ws.send(packet);
		recipient.send(packet);

	}
	
	// UNKNOWN MESSAGE
	else {
		ws.send(JSON.stringify({
			type: "error",
			message: "Unknown message type."
		}));
	}

	} catch (err) {
		console.error("Message processing error:", err);

		if (ws.readyState === WebSocket.OPEN) {
			ws.send(JSON.stringify({
				type: "error",
				message: "Internal server error."
			}));
		}
	}

});

   
ws.on("close", () => {

    console.log("Client disconnected:", ws.username || "Guest");
    
    // Cancel any pending movement-stop timer.
	clearTimeout(ws.movementStopTimer);
	ws.movementStopTimer = null;
	
	// Remove this player from the world's map state.
	if (ws.character) {

		// Remove the runtime entity.
		const entityId = `player:${ws.character.id}`;
		const mapId = ws.character.map_id;
		
		// Cancel any active NPC interactions involving this player.
		npcInteraction.cancelEntityInteractions(entityId);
		
		// RESET NPC REACTION STATE FOR THIS PLAYER.
		npcManager.forgetEntity(entityId);
		
		// ANNOUNCE ENTITY REMOVAL
		announceEntityRemoved(entityId, mapId);

		// Remove it from the world.
		worldManager.removeEntity(entityId, mapId);

		// Remove the connection from player tracking.
		worldManager.removePlayer(ws.character.map_id, ws);
	}

});


    ws.on("error", (err) => {
        console.error("WebSocket error:", err);
    });

});
