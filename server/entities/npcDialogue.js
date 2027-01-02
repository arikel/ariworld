// ARIWORLD NPC DIALOGUE SYSTEM

const npcEncounterMemory = require("./npcEncounterMemory");


// GENERATE A GREETING FOR ONE NPC.
function generateGreeting(npc, player) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (!player || player.type !== "player") {
		return null;
	}

	const familiarity = npcEncounterMemory.getFamiliarity(
		npc,
		player.id
	);

	const role = npc.data?.role;

	let dialogue = null;

	switch (role) {

		case "elder":

			if (familiarity === "unknown") {
				dialogue = `Welcome to Greenhaven, ${player.name}.`;
			} else if (familiarity === "recognised") {
				dialogue = `Ah, ${player.name}. We have met before.`;
			} else if (familiarity === "familiar") {
				dialogue = `Good to see you again, ${player.name}.`;
			} else {
				dialogue = `It is always good to see you, ${player.name}.`;
			}

			break;


		case "guard":

			if (familiarity === "unknown") {
				dialogue = `Halt a moment, ${player.name}. What brings you to Greenhaven?`;
			} else if (familiarity === "recognised") {
				dialogue = `I remember you, ${player.name}.`;
			} else if (familiarity === "familiar") {
				dialogue = `Welcome back, ${player.name}.`;
			} else {
				dialogue = `Good to see a familiar face, ${player.name}.`;
			}

			break;


		case "villager":

			if (familiarity === "unknown") {
				dialogue = `Hello, ${player.name}. I don't believe we've met.`;
			} else if (familiarity === "recognised") {
				dialogue = `Oh, hello again, ${player.name}.`;
			} else if (familiarity === "familiar") {
				dialogue = `Nice to see you again, ${player.name}.`;
			} else {
				dialogue = `It's always nice when you visit, ${player.name}.`;
			}

			break;


		default:
			dialogue = `Hello, ${player.name}.`;
	}

	return {
		npcId: npc.id,
		npcName: npc.name,
		playerId: player.id,
		playerName: player.name,
		familiarity: familiarity,
		text: dialogue
	};
}

// GENERATE A RESPONSE TO A PLAYER MESSAGE.
function generateResponse(npc, player, message) {

	if (
		!npc ||
		npc.type !== "npc" ||
		!player ||
		player.type !== "player" ||
		typeof message !== "string" ||
		!message.trim()
	) {
		return null;
	}

	const text = message.trim().toLowerCase();
	const role = npc.data?.role;

	let dialogue = null;

	// RECOGNISE FAREWELLS.
	if (/^(bye|goodbye|farewell|see you|got to go|i have to go)\b/.test(text)) {

		switch (role) {
			case "elder":
				dialogue = "Until we meet again. May your path be peaceful.";
				break;

			case "guard":
				dialogue = "Very well. Stay safe out there.";
				break;

			case "villager":
				dialogue = "Goodbye! Take care of yourself.";
				break;

			default:
				dialogue = "Goodbye.";
		}

	// RECOGNISE SIMPLE GREETINGS.
	} else if (/^(hello|hi|hey|greetings)\b/.test(text)) {

		switch (role) {
			case "elder":
				dialogue = "It is good to speak with you. What would you like to know?";
				break;

			case "guard":
				dialogue = "Greetings. Is there something concerning the village?";
				break;

			case "villager":
				dialogue = "Hello again! How are things with you?";
				break;

			default:
				dialogue = "Hello. What can I do for you?";
		}

	} else if (text.includes("help")) {

		switch (role) {
			case "elder":
				dialogue = "Perhaps I can help. Tell me what troubles you.";
				break;

			case "guard":
				dialogue = "If someone is in danger, tell me where.";
				break;

			case "villager":
				dialogue = "I will help if I can, though I'm not sure what to do.";
				break;

			default:
				dialogue = "What kind of help do you need?";
		}

	} else if (
		text.includes("village") ||
		text.includes("greenhaven")
	) {

		switch (role) {
			case "elder":
				dialogue = "Greenhaven is our home. We must look after it.";
				break;

			case "guard":
				dialogue = "My duty is to keep Greenhaven safe.";
				break;

			case "villager":
				dialogue = "It's a peaceful place, most of the time.";
				break;

			default:
				dialogue = "Greenhaven is an interesting place.";
		}

	} else {

		switch (role) {
			case "elder":
				dialogue = "Tell me more. I am listening.";
				break;

			case "guard":
				dialogue = "I see. Is there anything else?";
				break;

			case "villager":
				dialogue = "Oh, really? I hadn't thought about that.";
				break;

			default:
				dialogue = "I see.";
		}

	}

	return {
		npcId: npc.id,
		npcName: npc.name,
		playerId: player.id,
		playerName: player.name,
		text: dialogue
	};
}


module.exports = {
	generateGreeting,
	generateResponse
};
