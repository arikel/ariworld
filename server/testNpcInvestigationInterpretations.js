const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcInvestigationHandler = require("./entities/npcInvestigationHandler");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE THREE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");

if (!elder || !guard || !villager) {
	throw new Error("Could not find all three NPCs.");
}

// CREATE A SHARED INVESTIGATION OUTCOME.
const outcome = {
	mapId: "start",
	x: 6,
	y: 4,
	discoveredEntities: [
		{
			id: "player:test",
			name: "Test Player",
			type: "player"
		}
	],
	examinedAt: Date.now()
};

// INTERPRET THE DISCOVERY.
const elderInterpretation =
	npcInvestigationHandler.interpretInvestigation(elder, outcome);

const guardInterpretation =
	npcInvestigationHandler.interpretInvestigation(guard, outcome);

const villagerInterpretation =
	npcInvestigationHandler.interpretInvestigation(villager, outcome);

console.log("Elder:", elderInterpretation);
console.log("Guard:", guardInterpretation);
console.log("Villager:", villagerInterpretation);

// VERIFY THE RESULTS.
if (
	elderInterpretation.interpretations[0]?.reaction !== "offer_help" ||
	guardInterpretation.interpretations[0]?.reaction !== "inspect_visitor" ||
	villagerInterpretation.interpretations[0]?.reaction !== "remain_cautious"
) {
	throw new Error("NPC investigation interpretation test failed.");
}

console.log("TEST PASSED: NPCs interpreted the same discovery according to their roles.");
