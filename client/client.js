
//const SERVER_URL = "ws://localhost:3000";
const SERVER_URL = "ws://192.168.1.197:3000";



let ws = null;
let authenticated = false;
let currentUser = null;
let currentMap = null;
let mapEntities = [];
let currentCharacter = null;
let otherCharacters = [];
let movementPending = false;
let movementDirection = null;
let movementKeyDown = false;
let movementKey = null;
let movementRepeatTimer = null;
let pressedMovementKeys = new Set();
let movementSentAt = 0;

// Interface elements
const connectionStatus = document.getElementById("connectionStatus");
const messageBox = document.getElementById("message");

const authScreen = document.getElementById("authScreen");
const characterScreen = document.getElementById("characterScreen");
const gameScreen = document.getElementById("gameScreen");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const characterCreateForm = document.getElementById("characterCreateForm");

const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const characterList = document.getElementById("characterList");
const characterNameInput = document.getElementById("characterName");
const gameCharacterName = document.getElementById("gameCharacterName");
const gameCharacterInfo = document.getElementById("gameCharacterInfo");
const worldClockInfo = document.getElementById("worldClockInfo");
const returnToCharactersButton = document.getElementById("returnToCharactersButton");

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");

const chatTabs = document.getElementById("chatTabs");

const chatNotice = document.getElementById("chatNotice");

const localChatTab = document.getElementById("localChatTab");

// ENTITY ACTION MENU
const entityActionMenu = document.getElementById("entityActionMenu");
const entityActionTitle = document.getElementById("entityActionTitle");
const entityActionButtons = document.getElementById("entityActionButtons");
const entityActionDetails = document.getElementById("entityActionDetails");

// CURRENTLY SELECTED CHAT
let activeChatId = "local";

// STORE EACH CHAT'S MESSAGE HISTORY.
const chatHistories = new Map();

// STORE NPC CHAT INTERACTION IDS.
const npcChatInteractions = new Map();

chatHistories.set("local", []);

// CONNECT TO SERVER
function connect() {

    connectionStatus.textContent = "Connecting...";

    ws = new WebSocket(SERVER_URL);

    ws.addEventListener("open", () => {

        connectionStatus.textContent = "Connected";
        connectionStatus.style.color = "#5c5";

    });

    ws.addEventListener("message", (event) => {

        const response = JSON.parse(event.data);

        //console.log("Server:", response);

        handleMessage(response);

    });

    ws.addEventListener("close", () => {

        connectionStatus.textContent = "Disconnected";
        connectionStatus.style.color = "#e55";

        authenticated = false;
        currentUser = null;

        authScreen.hidden = false;
        characterScreen.hidden = true;
        gameScreen.hidden = true;

        characterList.replaceChildren();
		currentMap = null;
		currentCharacter = null;
		otherCharacters = [];
		movementPending = false;
    });

    ws.addEventListener("error", (error) => {

        console.error("WebSocket error:", error);

        showMessage("Connection error.");

    });

}


// SEND MESSAGE
function sendMessage(data) {

    if (!ws || ws.readyState !== WebSocket.OPEN) {

        showMessage("Not connected to server.");
        return false;

    }

    ws.send(JSON.stringify(data));

    return true;

}


// HANDLE SERVER RESPONSES
function handleMessage(response) {

    switch (response.type) {
		
		case "world_clock_update":

			if (response.time) {

				const { day, hour, minute } = response.time;

				const formattedHour = String(hour).padStart(2, "0");
				const formattedMinute = String(minute).padStart(2, "0");

				worldClockInfo.textContent =
					"World Time: Day " + day +
					" - " + formattedHour + ":" + formattedMinute;
			}

			break;
		
		case "entity_added":

            if (response.entity) {

                const existingIndex = mapEntities.findIndex(
                    entity => entity.id === response.entity.id
                );

                if (existingIndex === -1) {
                    mapEntities.push(response.entity);
                } else {
                    mapEntities[existingIndex] = response.entity;
                }

                if (currentMap && currentCharacter) {
					mapRenderer.render(
						currentMap,
						currentCharacter,
						otherCharacters,
						mapEntities
					);
				}
            }

            break;

		case "entity_updated":

			if (response.entity) {

				const existingIndex = mapEntities.findIndex(
					entity => entity.id === response.entity.id
				);

				if (existingIndex !== -1) {

					const existingEntity = mapEntities[existingIndex];

					mapEntities[existingIndex] = {
						...response.entity,

						// PRESERVE THE NPC'S PUBLIC AI STATE.
						...(existingEntity.type === "npc" && existingEntity.state
							? { state: existingEntity.state }
							: {}),

						// PRESERVE ANY ACTIVE SPEECH BUBBLE.
						...(existingEntity.speechBubble
							? { speechBubble: existingEntity.speechBubble }
							: {})
							};

				} else {
					mapEntities.push(response.entity);
				}

				if (currentMap && currentCharacter) {
					mapRenderer.render(
						currentMap,
						currentCharacter,
						otherCharacters,
						mapEntities
					);
				}
			}

			break;
        
        case "npc_state_update":

			if (response.npcId && typeof response.state === "string") {

				const npc = mapEntities.find(
					entity => entity.id === response.npcId
				);

				if (npc && npc.type === "npc") {

					npc.state = response.state;

					if (currentMap && currentCharacter) {
						mapRenderer.render(
							currentMap,
							currentCharacter,
							otherCharacters,
							mapEntities
						);
					}
				}
			}

			break;
        
		case "entity_removed":

            if (response.entityId) {

                mapEntities = mapEntities.filter(
                    entity => entity.id !== response.entityId
                );

                if (currentMap && currentCharacter) {
					mapRenderer.render(
						currentMap,
						currentCharacter,
						otherCharacters,
						mapEntities
					);
				}
            }

            break;
          
          
		
				case "broadcast":

			if (
				response.message &&
				response.message.type === "chat" &&
				typeof response.message.username === "string" &&
				typeof response.message.message === "string"
			) {
				displayChatMessage(
					response.message.username,
					response.message.message
				);

				// FIND THE PLAYER WHO SENT THE MESSAGE.
				const speakerId = `player:${response.message.characterId}`;

				// CHECK OUR OWN CHARACTER FIRST.
				let speaker = null;

				if (
					currentCharacter &&
					speakerId === `player:${currentCharacter.id}`
				) {
					speaker = currentCharacter;
				} else {
					speaker = mapEntities.find(
						entity => entity.id === speakerId
					);
				}

				// ATTACH THE SPEECH BUBBLE.
				if (speaker) {
					speaker.speechBubble = {
						message: response.message.message,
						expiresAt: Date.now() + 1000
					};

					// REDRAW THE MAP.
					if (currentMap && currentCharacter) {
						mapRenderer.render(
							currentMap,
							currentCharacter,
							otherCharacters,
							mapEntities
						);
					}
				}
			}

			break;
		
		case "npc_ambient_speech":

			if (
				typeof response.npcId === "string" &&
				typeof response.npcName === "string" &&
				typeof response.message === "string"
			) {
				displayChatMessage(
					response.npcName,
					response.message,
					"local"
				);

				// STORE THE SPEECH ON THE CORRESPONDING NPC.
				const npc = mapEntities.find(
					entity => entity.id === response.npcId
				);

				if (npc) {
					npc.speechBubble = {
						message: response.message,
						expiresAt: Date.now() + 3000
					};

					// REDRAW THE MAP TO SHOW THE NEW BUBBLE.
					mapRenderer.render(
						currentMap,
						currentCharacter,
						otherCharacters,
						mapEntities
					);
				}
			}

			break;
		
		case "private_chat_message":

			if (
				!currentCharacter ||
				!Number.isSafeInteger(Number(response.senderId)) ||
				!Number.isSafeInteger(Number(response.recipientId)) ||
				typeof response.senderName !== "string" ||
				typeof response.recipientName !== "string" ||
				typeof response.message !== "string"
			) {
				break;
			}

			// IDENTIFY THE OTHER PARTICIPANT.
			const otherPlayerId =
				Number(response.senderId) === Number(currentCharacter.id)
					? Number(response.recipientId)
					: Number(response.senderId);

			const otherPlayerName =
				Number(response.senderId) === Number(currentCharacter.id)
					? response.recipientName
					: response.senderName;

			// CREATE THE CONVERSATION TAB IF NECESSARY.
			const privateChatId = createPrivateChatTab(
				otherPlayerId,
				otherPlayerName
			);

			// STORE AND DISPLAY THE MESSAGE.
			displayChatMessage(
				response.senderName,
				response.message,
				privateChatId
			);

			break;
		
		case "npc_interaction_started":

			console.log("NPC interaction notification received:", response);

			if (response.interaction?.npcId) {
				console.log(
					"Sending conversation_start for:",
					response.interaction.npcId
				);

				const sent = sendMessage({
					type: "conversation_start",
					npcId: response.interaction.npcId
				});

				console.log("conversation_start sent:", sent);

				if (!sent) {
					showMessage("Unable to start NPC conversation.");
				}
			}

			break;
		
		case "conversation_start_result":

			if (!response.success) {
				showMessage(response.message);
				break;
			}

			// CREATE OR REUSE THE NPC CONVERSATION TAB.
			const npcChatId = createNPCChatTab(
				response.npcId,
				response.npcName,
				response.interactionId
			);

			// SELECT THE NPC CONVERSATION.
			selectChatTab(npcChatId);

			// DISPLAY THE NPC'S GREETING.
			displayChatMessage(
				response.npcName,
				response.greeting,
				npcChatId
			);

			break;
		
		case "conversation_message_result": {

			if (!response.success) {
				showMessage(response.message);
				break;
			}

			// FIND THE CORRESPONDING NPC CHAT TAB.
			const npcChatId = `npc:${response.npcId}`;

			// DISPLAY THE PLAYER'S MESSAGE.
			displayChatMessage(
				response.playerMessage.speakerName,
				response.playerMessage.text,
				npcChatId
			);

			// DISPLAY THE NPC'S RESPONSE.
			displayChatMessage(
				response.npcMessage.speakerName,
				response.npcMessage.text,
				npcChatId
			);

			break;
		}
		
		case "conversation_ended": {

			// FIND THE CORRESPONDING NPC CHAT TAB.
			const npcChatId = `npc:${response.npcId}`;

			// DISPLAY THE REASON THE CONVERSATION ENDED.
			displayChatMessage(
				response.npcName,
				response.message,
				npcChatId
			);

			break;
		}
		
		case "private_chat_error":

			showMessage(response.message);

			break;
		
        case "welcome":

            console.log(response.message);

            break;


        case "register_success":

            showMessage(response.message);

            registerForm.reset();

            showLogin();

            break;


        case "register_error":

            showMessage(response.message);

            break;


        case "login_success":

            authenticated = true;

            currentUser = {
                accountId: response.accountId,
                username: response.username,
                role: response.role
            };

            authScreen.hidden = true;
            characterScreen.hidden = false;
            gameScreen.hidden = true;

            document.getElementById("playerInfo").textContent =
                "Username: " + currentUser.username +
                " | Account ID: " + currentUser.accountId +
                " | Role: " + currentUser.role.toUpperCase();

            showMessage("");

            console.log("Logged in user:", currentUser);

            loadCharacters();

            break;


        case "login_error":

            showMessage(response.message);

            break;


        case "character_list_result":

            renderCharacters(response.characters);

            break;

        case "character_select_result":

			if (!response.success) {
				showMessage(response.message);
				break;
			}

			console.log("Received map data:", response.map);
            const character = response.character;
            mapEntities = Array.isArray(response.mapEntities)
				? response.mapEntities
				: [];
			
			
			if (
				!response.map ||
				!Array.isArray(response.map.tiles) ||
				response.map.tiles.length !== response.map.height ||
				!response.map.tileTypes
				) {
					showMessage("The server did not provide valid map data.");
					return;
				}
			
			currentMap = response.map;
			currentCharacter = character;
			otherCharacters = Array.isArray(response.otherCharacters)
				? response.otherCharacters
				: [];
			console.log("Received map entities:", mapEntities);
			
            gameCharacterName.textContent = character.name;

			gameCharacterInfo.textContent =
				"Map: " + character.map_id +
				" | Position: " + character.x + ", " + character.y +
				" | Level: " + character.level +
				" | HP: " + character.hp +
				" | MP: " + character.mp;

			characterScreen.hidden = true;
			gameScreen.hidden = false;

			// Draw the map and player
			const rendered = window.mapRenderer.render(
				response.map,
				character,
				otherCharacters,
				mapEntities
			);
			
			if (!rendered) {
				showMessage("The map could not be displayed.");
				return;
			}

			showMessage("");

            break;
		
		case "player_move_result":

			movementPending = false;
			
			//console.log("MOVE ACK:", movementKeyDown, movementDirection);
			/*
			console.log(
				"MOVE ACK:",
				"direction:", movementDirection,
				"elapsed:", Math.round(performance.now() - movementSentAt),
				"next key:", movementKey
			);
			*/
			
			if (!response.success) {

				movementDirection = {
					x: 0,
					y: 0
				};

				for (const key of pressedMovementKeys) {
					movementDirection.x += movementKeys[key].x;
					movementDirection.y += movementKeys[key].y;
				}

				movementDirection.x = Math.sign(movementDirection.x);
				movementDirection.y = Math.sign(movementDirection.y);

				//showMessage(response.message);
				//break;
				showMessage(response.message);

				// If the player is still holding a direction, try again.
				if (
					movementKey !== null &&
					movementDirection &&
					(movementDirection.x !== 0 || movementDirection.y !== 0)
				) {
					clearTimeout(movementRepeatTimer);

					movementRepeatTimer = setTimeout(() => {

						if (
							movementKey !== null &&
							movementDirection &&
							(movementDirection.x !== 0 || movementDirection.y !== 0)
						) {
							moveCharacter(
								movementDirection.x,
								movementDirection.y
							);
						}

					}, 120);
				}

				break;
			}
			
			
			// Make sure this response belongs to our selected character.
			if (
				!currentCharacter ||
				response.characterId !== currentCharacter.id
			) {
				break;
			}
			
			
            // Handle a successful map transition.
            if (response.mapTransition) {

                if (
                    !response.map ||
                    !Array.isArray(response.map.tiles) ||
                    response.map.tiles.length !== response.map.height ||
                    !response.map.tileTypes ||
                    !response.character
                ) {
                    showMessage("The server returned invalid map data.");
                    break;
                }

                currentMap = response.map;
                currentCharacter = response.character;

                otherCharacters = Array.isArray(response.otherCharacters)
					? response.otherCharacters
					: [];
				mapEntities = Array.isArray(response.mapEntities)
					? response.mapEntities
					: [];

                // Stop any movement carried over from the previous map.
                clearTimeout(movementRepeatTimer);
                movementDirection = null;
                movementKey = null;
                movementKeyDown = false;
                pressedMovementKeys.clear();

                gameCharacterInfo.textContent =
                    "Map: " + currentCharacter.map_id +
                    " | Position: " + currentCharacter.x + ", " + currentCharacter.y +
                    " | Level: " + currentCharacter.level +
                    " | HP: " + currentCharacter.hp +
                    " | MP: " + currentCharacter.mp;

                window.mapRenderer.render(
                    currentMap,
                    currentCharacter,
                    otherCharacters,
                    mapEntities
                );

                showMessage("Entered " + currentMap.name + ".");

                break;
            }

			
			// Validate the position received from the server.
			if (
				!currentMap ||
				!Number.isSafeInteger(response.x) ||
				!Number.isSafeInteger(response.y) ||
				response.x < 0 ||
				response.y < 0 ||
				response.x >= currentMap.width ||
				response.y >= currentMap.height
			) {
				showMessage("The server returned an invalid position.");
				movementDirection = null;
				break;
			}

			// Apply the server-approved position.
			currentCharacter.x = response.x;
			currentCharacter.y = response.y;

			// Apply the server-authoritative movement direction.
			if (!currentCharacter.movement) {
				currentCharacter.movement = {
					moving: false,
					direction: "down"
				};
			}

			if (
				["up", "down", "left", "right"].includes(response.direction)
			) {
				currentCharacter.movement.direction = response.direction;
			}

			currentCharacter.movement.moving = true;

			// Redraw the map.
			window.mapRenderer.render(
				currentMap,
				currentCharacter,
				otherCharacters,
				mapEntities
			);

			gameCharacterInfo.textContent =
				"Map: " + currentCharacter.map_id +
				" | Position: " + currentCharacter.x + ", " + currentCharacter.y +
				" | Level: " + currentCharacter.level +
				" | HP: " + currentCharacter.hp +
				" | MP: " + currentCharacter.mp;

			showMessage("");
			
			// Continue walking if a direction key is still held.
			if (movementKey !== null && movementDirection) {

				clearTimeout(movementRepeatTimer);

				const movementInterval =
					movementDirection.x !== 0 && movementDirection.y !== 0
						? 170
						: 120;

				const elapsed = performance.now() - movementSentAt;
				const remainingDelay = Math.max(0, movementInterval - elapsed + 20);

				movementRepeatTimer = setTimeout(() => {

					if (movementKey !== null && movementDirection) {
						moveCharacter(
							movementDirection.x,
							movementDirection.y
						);
					}

				}, remainingDelay);

			}

			break;
			

        case "character_create_result":

            showMessage(response.message);


			if (!response.success) {
				movementPending = false;
				movementKeyDown = false;
				movementDirection = null;
				showMessage(response.message);
				break;
			}
            break;


        case "character_delete_result":

            showMessage(response.message);

            if (response.success) {

                loadCharacters();

            }

            break;


        case "character_error":

            showMessage(response.message);

            break;


        case "error":

            showMessage(response.message);

            break;


        default:

            console.log("Unknown server response:", response);

    }

}


// LOAD CHARACTERS
function loadCharacters() {

    if (!authenticated) {
        return;
    }

    characterList.textContent = "Loading characters...";

    sendMessage({
        type: "character_list"
    });

}


// DISPLAY CHARACTERS
function renderCharacters(characters) {

    characterList.replaceChildren();

    if (!Array.isArray(characters)) {

        characterList.textContent = "Unable to load characters.";
        return;

    }

    if (characters.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            "You don't have any characters yet. Create your first character below!";

        characterList.appendChild(emptyMessage);

        return;

    }

    characters.forEach((character) => {

        const card = document.createElement("div");
        card.className = "character-card";

        const details = document.createElement("div");
        details.className = "character-details";

        const name = document.createElement("h3");
        name.textContent = character.name;

        const stats = document.createElement("p");

        stats.textContent =
            "Level: " + character.level +
            " | HP: " + character.hp +
            " | MP: " + character.mp;

        const playButton = document.createElement("button");

        playButton.type = "button";
        playButton.textContent = "Play";
        playButton.className = "play-character";
        playButton.dataset.characterId = character.id;

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-character";
        deleteButton.dataset.characterId = character.id;

        details.appendChild(name);
        details.appendChild(stats);

        card.appendChild(details);
        card.appendChild(playButton);
        card.appendChild(deleteButton);

        characterList.appendChild(card);

    });

}


// DELETE CHARACTER BUTTONS

/*
characterList.addEventListener("click", (event) => {

    const button = event.target.closest(".delete-character");

    if (!button) {
        return;
    }

    const characterId = Number(button.dataset.characterId);

    if (!Number.isSafeInteger(characterId) || characterId < 1) {

        showMessage("Invalid character ID.");
        return;

    }

    const confirmed = confirm(
        "Are you sure you want to permanently delete this character?"
    );

    if (!confirmed) {
        return;
    }

    sendMessage({
        type: "character_delete",
        characterId: characterId
    });

});
*/


// CHARACTER BUTTONS: PLAY AND DELETE
characterList.addEventListener("click", (event) => {

    const playButton = event.target.closest(".play-character");

    if (playButton) {

        const characterId = Number(playButton.dataset.characterId);

        if (!Number.isSafeInteger(characterId) || characterId < 1) {
            showMessage("Invalid character ID.");
            return;
        }

        showMessage("Loading character...");

        sendMessage({
            type: "character_select",
            characterId: characterId
        });

        return;
    }

    const deleteButton = event.target.closest(".delete-character");

    if (!deleteButton) {
        return;
    }

    const characterId = Number(deleteButton.dataset.characterId);

    if (!Number.isSafeInteger(characterId) || characterId < 1) {
        showMessage("Invalid character ID.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to permanently delete this character?"
    );

    if (!confirmed) {
        return;
    }

    sendMessage({
        type: "character_delete",
        characterId: characterId
    });

});

// DISPLAY A CHAT'S STORED HISTORY
function displayChatHistory(chatId) {

	chatMessages.replaceChildren();

	const history = chatHistories.get(chatId) || [];

	for (const entry of history) {

		const line = document.createElement("div");

		const name = document.createElement("strong");
		name.textContent = entry.username + ": ";

		const text = document.createElement("span");
		text.textContent = entry.message;

		line.appendChild(name);
		line.appendChild(text);

		chatMessages.appendChild(line);

	}

	// SHOW THE LATEST MESSAGES.
	chatMessages.scrollTop = chatMessages.scrollHeight;

}

// DISPLAY AN INCOMING CHAT MESSAGE
function displayChatMessage(username, message, chatId = "local") {

	// CREATE HISTORY IF IT DOES NOT EXIST.
	if (!chatHistories.has(chatId)) {
		chatHistories.set(chatId, []);
	}

	// STORE THE MESSAGE.
	chatHistories.get(chatId).push({
		username: username,
		message: message
	});

	// IGNORE DISPLAY IF THIS CHAT IS NOT ACTIVE.
	if (chatId !== activeChatId) return;

	// CHECK THE SCROLL POSITION.
	const distanceFromBottom =
		chatMessages.scrollHeight -
		chatMessages.scrollTop -
		chatMessages.clientHeight;

	const shouldAutoScroll = distanceFromBottom < 40;

	const line = document.createElement("div");

	const name = document.createElement("strong");
	name.textContent = username + ": ";

	const text = document.createElement("span");
	text.textContent = message;

	line.appendChild(name);
	line.appendChild(text);

	chatMessages.appendChild(line);

	if (shouldAutoScroll) {
		chatMessages.scrollTop = chatMessages.scrollHeight;
	}

}

// DISPLAY MESSAGE
function showMessage(text) {

    messageBox.textContent = text;

}


// SHOW LOGIN
function showLogin() {

    loginForm.hidden = false;
    registerForm.hidden = true;

    loginTab.classList.add("active");
    registerTab.classList.remove("active");

}


// SHOW REGISTRATION
function showRegister() {

    loginForm.hidden = true;
    registerForm.hidden = false;

    loginTab.classList.remove("active");
    registerTab.classList.add("active");

}


// TAB EVENTS
loginTab.addEventListener("click", () => {

    showLogin();
    showMessage("");

});

registerTab.addEventListener("click", () => {

    showRegister();
    showMessage("");

});


// LOGIN FORM
loginForm.addEventListener("submit", (event) => {

    event.preventDefault();

    sendMessage({

        type: "login",

        username: document.getElementById("loginUsername").value,

        password: document.getElementById("loginPassword").value

    });

});


// REGISTRATION FORM
registerForm.addEventListener("submit", (event) => {

    event.preventDefault();

    sendMessage({

        type: "register",

        username: document.getElementById("registerUsername").value,

        password: document.getElementById("registerPassword").value,

        email: document.getElementById("registerEmail").value

    });

});


// CREATE CHARACTER FORM
characterCreateForm.addEventListener("submit", (event) => {

    event.preventDefault();

    if (!authenticated) {
        showMessage("You must log in first.");
        return;
    }

    const name = characterNameInput.value.trim();

    sendMessage({

        type: "character_create",
        name: name

    });

});

// DISPLAY THE ACTION MENU FOR A SELECTED ENTITY
function displayEntityActionMenu(entity) {

	if (!entity) {
		entityActionMenu.hidden = true;
		entityActionButtons.replaceChildren();
		entityActionDetails.replaceChildren();
		return;
	}

	// DISPLAY THE ENTITY NAME.
	entityActionTitle.textContent = entity.name;

	// CLEAR PREVIOUS ACTIONS.
	entityActionButtons.replaceChildren();
	
	// CLEAR PREVIOUS ENTITY DETAILS.
	entityActionDetails.replaceChildren();

	let actions = [];

	// DETERMINE AVAILABLE ACTIONS BY ENTITY TYPE.
	switch (entity.type) {

		case "npc":
			actions = ["Talk", "Inspect"];
			break;

		case "player":
			actions = ["Private Message", "Inspect"];
			break;

		default:
			entityActionMenu.hidden = true;
			return;
	}

	// CREATE THE ACTION BUTTONS.
	for (const action of actions) {
		const button = document.createElement("button");

		button.type = "button";
		button.textContent = action;
		button.dataset.action = action.toLowerCase().replace(" ", "_");
		button.dataset.entityId = entity.id;

		// EXECUTE THE SELECTED ACTION.
		button.addEventListener("click", () => {
			handleEntityAction(
				button.dataset.action,
				button.dataset.entityId
			);
		});

		entityActionButtons.appendChild(button);
	}

	entityActionMenu.hidden = false;
}

// INSPECT A SELECTED ENTITY
function inspectEntity(entity) {

	if (!entity) return;

	const details = [
		`Type: ${entity.type}`,
		`Position: ${entity.x}, ${entity.y}`,
		`Map: ${entity.mapId}`
	];

	entityActionDetails.replaceChildren();

	const description = document.createElement("div");

	description.textContent = details.join(" | ");
	description.style.fontSize = "12px";
	description.style.lineHeight = "1.5";

	entityActionDetails.appendChild(description);
}

// START A CONVERSATION WITH AN NPC
function startNPCConversation(npc) {

	if (!npc || npc.type !== "npc") {
		return;
	}

	const sent = sendMessage({
		type: "conversation_start",
		npcId: npc.id
	});

	if (!sent) {
		showMessage("Unable to start conversation.");
	}
}

// HANDLE CONTEXTUAL ENTITY ACTIONS
function handleEntityAction(action, entityId) {

	const entity = mapEntities.find(
		entity => entity.id === entityId
	);

	if (!entity) {
		showMessage("That entity is no longer available.");
		return;
	}

	switch (action) {
		case "talk":

			if (entity.type === "npc") {
				startNPCConversation(entity);
			}

			break;
			
		case "private_message":

			if (entity.type === "player") {

				// EXTRACT THE CHARACTER ID FROM THE ENTITY ID.
				const playerId = entity.id.replace("player:", "");

				// CREATE OR REUSE THE PRIVATE CHAT TAB.
				const chatId = createPrivateChatTab(
					playerId,
					entity.name
				);

				// OPEN THE PRIVATE CONVERSATION.
				selectChatTab(chatId);
			}

			break;

		case "inspect":
			inspectEntity(entity);
			break;
		
		default:
			console.warn("Unknown entity action:", action);
	}
}


// SELECT A CHAT TAB
function selectChatTab(chatId) {

	activeChatId = chatId;

	// UPDATE ACTIVE TAB APPEARANCE.
	document.querySelectorAll(".chat-tab").forEach(tab => {
		tab.classList.remove("active");
	});

	document.querySelectorAll(".chat-tab-close").forEach(button => {
		button.classList.remove("active");
	});

	const selectedTab = document.querySelector(
		`.chat-tab[data-chat-id="${chatId}"]`
	);

	if (selectedTab) {
		selectedTab.classList.add("active");

		const tabContainer = selectedTab.closest(
			".private-chat-tab"
		);

		if (tabContainer) {
			const closeButton = tabContainer.querySelector(
				".chat-tab-close"
			);

			closeButton.classList.add("active");
		}
	}

	// UPDATE THE CONVERSATION NOTICE.
	if (chatId === "local") {
		chatNotice.hidden = true;
	} else {
		chatNotice.hidden = false;
		chatNotice.textContent =
			`Private conversation with ${selectedTab.textContent}`;
	}

	// DISPLAY THE SELECTED CONVERSATION.
	displayChatHistory(chatId);
}

// CREATE A PRIVATE CHAT TAB
function createPrivateChatTab(playerId, playerName) {

	const chatId = `private:${playerId}`;

	// DON'T CREATE DUPLICATE TABS.
	const existingTab = chatTabs.querySelector(
		`[data-chat-id="${chatId}"]`
	);

	if (existingTab) {
		return chatId;
	}

	// PRESERVE EXISTING MESSAGE HISTORY.
	if (!chatHistories.has(chatId)) {
		chatHistories.set(chatId, []);
	}

	// CREATE THE TAB CONTAINER.
	const tabContainer = document.createElement("div");
	tabContainer.className = "private-chat-tab";

	// CREATE THE CONVERSATION BUTTON.
	const tab = document.createElement("button");

	tab.type = "button";
	tab.className = "chat-tab";
	tab.dataset.chatId = chatId;
	tab.textContent = playerName;

	tab.addEventListener("click", () => {
		selectChatTab(chatId);
	});

	// CREATE THE CLOSE BUTTON.
	const closeButton = document.createElement("button");

	closeButton.type = "button";
	closeButton.className = "chat-tab-close";
	closeButton.textContent = "×";
	closeButton.title = "Close conversation";
	closeButton.setAttribute(
		"aria-label",
		`Close conversation with ${playerName}`
	);

	closeButton.addEventListener("click", () => {

		// RETURN TO LOCAL CHAT IF THIS TAB IS ACTIVE.
		if (activeChatId === chatId) {
			selectChatTab("local");
		}

		// REMOVE THE VISIBLE TAB.
		tabContainer.remove();

	});

	// ASSEMBLE THE TAB.
	tabContainer.appendChild(tab);
	tabContainer.appendChild(closeButton);

	chatTabs.appendChild(tabContainer);

	return chatId;
}

// CREATE AN NPC CONVERSATION TAB
function createNPCChatTab(npcId, npcName, interactionId) {
	
	const chatId = `npc:${npcId}`;
	npcChatInteractions.set(chatId, interactionId);
	
	// DON'T CREATE DUPLICATE TABS.
	const existingTab = chatTabs.querySelector(
		`[data-chat-id="${chatId}"]`
	);

	if (existingTab) {
		return chatId;
	}

	// PRESERVE EXISTING MESSAGE HISTORY.
	if (!chatHistories.has(chatId)) {
		chatHistories.set(chatId, []);
	}

	// CREATE THE TAB CONTAINER.
	const tabContainer = document.createElement("div");
	tabContainer.className = "private-chat-tab npc-chat-tab";

	// CREATE THE CONVERSATION BUTTON.
	const tab = document.createElement("button");

	tab.type = "button";
	tab.className = "chat-tab";
	tab.dataset.chatId = chatId;
	tab.textContent = npcName;

	tab.addEventListener("click", () => {
		selectChatTab(chatId);
	});

	// CREATE THE CLOSE BUTTON.
	const closeButton = document.createElement("button");

	closeButton.type = "button";
	closeButton.className = "chat-tab-close";
	closeButton.textContent = "×";
	closeButton.title = "Close conversation";
	closeButton.setAttribute(
		"aria-label",
		`Close conversation with ${npcName}`
	);

	closeButton.addEventListener("click", () => {

		if (activeChatId === chatId) {
			selectChatTab("local");
		}

		tabContainer.remove();

	});

	// ASSEMBLE THE TAB.
	tabContainer.appendChild(tab);
	tabContainer.appendChild(closeButton);

	chatTabs.appendChild(tabContainer);

	return chatId;
}


// SELECT THE LOCAL CHAT TAB
localChatTab.addEventListener("click", () => {
	selectChatTab("local");
});


// CHAT FORM
chatForm.addEventListener("submit", (event) => {

	event.preventDefault();

	const text = chatInput.value.trim();

	if (!text) {
		return;
	}

	let sent = false;

	if (activeChatId === "local") {

		sent = sendMessage({
			type: "chat",
			message: text
		});

	} else if (activeChatId.startsWith("private:")) {

		const targetId = activeChatId.split(":")[1];

		sent = sendMessage({
			type: "private_chat",
			targetId: Number(targetId),
			message: text
		});
	
	} else if (activeChatId.startsWith("npc:")) {

		const npcId = activeChatId.substring(4);
		const interactionId = npcChatInteractions.get(activeChatId);

		sent = sendMessage({
			type: "conversation_message",
			npcId: npcId,
			interactionId: interactionId,
			message: text
		});

	}
	console.log("CHAT SEND DEBUG:", {
		activeChatId,
		npcInteractionId: npcChatInteractions.get(activeChatId),
		text
	});
	if (sent) {
		chatInput.value = "";
	}

	chatInput.focus();

});


// RELEASE CHAT INPUT FOCUS WITH ESCAPE.
chatInput.addEventListener("keydown", (event) => {

	if (event.code === "Escape") {
		event.preventDefault();
		chatInput.blur();
	}

});

// DISCONNECT
document.getElementById("logoutButton").addEventListener("click", () => {

    authenticated = false;

    if (ws) {
        ws.close();
    }

});

// RETURN TO CHARACTER SELECTION
returnToCharactersButton.addEventListener("click", () => {

    gameScreen.hidden = true;
    characterScreen.hidden = false;

    showMessage("");

    loadCharacters();

});



// MOVE CHARACTER
function moveCharacter(dx, dy) {

    if (!currentMap || !currentCharacter) {
        return;
    }

    if (movementPending) {
        return;
    }

    if (!ws || ws.readyState !== WebSocket.OPEN) {
        showMessage("Not connected to server.");
        return;
    }

    movementPending = true;
	movementSentAt = performance.now();
    const sent = sendMessage({
        type: "player_move",
        dx: dx,
        dy: dy
    });
	
	//console.log("MOVE ACKNOWLEDGED", response.x, response.y, movementDirection);
	//console.log("MOVE SENT:", dx, dy, "KEY DOWN:", movementKeyDown);
    if (!sent) {
        movementPending = false;
    }

}


// KEYBOARD MOVEMENT

const movementKeys = {

    KeyW: { x: 0, y: -1 },
    KeyA: { x: -1, y: 0 },
    KeyS: { x: 0, y: 1 },
    KeyD: { x: 1, y: 0 },

    ArrowUp: { x: 0, y: -1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowDown: { x: 0, y: 1 },
    ArrowRight: { x: 1, y: 0 }

};

// KEYDOWN
document.addEventListener("keydown", (event) => {

	if (gameScreen.hidden) return;
	if (event.target.closest("input, textarea, select")) return;

	// OPEN CHAT WITH ENTER.
	if (event.code === "Enter") {
		event.preventDefault();
		chatInput.focus();
		return;
	}

	if (!movementKeys[event.code]) return;

    event.preventDefault();
	
	
    //const alreadyMoving = pressedMovementKeys.size > 0;
    //const alreadyMoving = pressedMovementKeys.size > 0;
    const shouldStartMovement =
		pressedMovementKeys.size === 0 ||
		movementDirection === null;
	
	pressedMovementKeys.add(event.code);

    movementDirection = {
        x: 0,
        y: 0
    };

    for (const key of pressedMovementKeys) {
        movementDirection.x += movementKeys[key].x;
        movementDirection.y += movementKeys[key].y;
    }

    movementDirection.x = Math.sign(movementDirection.x);
    movementDirection.y = Math.sign(movementDirection.y);

    movementKeyDown = true;
    movementKey = event.code;
	/*
	if (!alreadyMoving && !movementPending && !event.repeat) {
		moveCharacter(movementDirection.x, movementDirection.y);
	}
	
	
	if (!movementPending && !event.repeat) {
		moveCharacter(movementDirection.x, movementDirection.y);
	}
	*/
	
	if (shouldStartMovement && !movementPending && !event.repeat) {
		moveCharacter(movementDirection.x, movementDirection.y);
	}
});

// KEYUP
document.addEventListener("keyup", (event) => {

    if (!movementKeys[event.code]) return;

    pressedMovementKeys.delete(event.code);

    movementDirection = {
        x: 0,
        y: 0
    };

    for (const key of pressedMovementKeys) {
        movementDirection.x += movementKeys[key].x;
        movementDirection.y += movementKeys[key].y;
    }

    movementDirection.x = Math.sign(movementDirection.x);
    movementDirection.y = Math.sign(movementDirection.y);

    movementKeyDown = pressedMovementKeys.size > 0;
    movementKey = pressedMovementKeys.size > 0
        ? [...pressedMovementKeys].pop()
        : null;

	//console.log("KEYS HELD:", [...pressedMovementKeys]);

});

// STOP WHEN WINDOW LOSES FOCUS
window.addEventListener("blur", () => {

    pressedMovementKeys.clear();

    movementKey = null;
    movementDirection = null;
    movementKeyDown = false;

});



// START
connect();
