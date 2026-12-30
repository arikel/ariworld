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


module.exports = {
	generateGreeting
};
