
// TEST NPC SOUND DECISIONS

const worldManager = require("./worldManager");
const soundManager = require("./entities/soundManager");
const npcSoundHandler = require("./entities/npcSoundHandler");
const npcDecisionMaker = require("./entities/npcDecisionMaker");

// INITIALIZE THE WORLD.
worldManager.initialize();

// CREATE A FOOTSTEPS SOUND.
const sound = soundManager.createSound({
	type: "footsteps",
	mapId: "start",
	x: 6,
	y: 4,
	intensity: 6,
	sourceId: "player:test"
});

// GET THE THREE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");

// CREATE INDEPENDENT INTERPRETATIONS.
const elderInterpretation = npcSoundHandler.interpretSound(elder, sound);
const guardInterpretation = npcSoundHandler.interpretSound(guard, sound);
const villagerInterpretation = npcSoundHandler.interpretSound(villager, sound);

// EVALUATE EACH NPC'S DECISION.
const elderDecision = npcDecisionMaker.evaluateSound(
	elder,
	sound,
	elderInterpretation,
	{ goal: null }
);

const guardDecision = npcDecisionMaker.evaluateSound(
	guard,
	sound,
	guardInterpretation,
	{ goal: null }
);

const villagerDecision = npcDecisionMaker.evaluateSound(
	villager,
	sound,
	villagerInterpretation,
	{ goal: null }
);

// DISPLAY THE RESULTS.
console.log("\nVillage Elder decision:");
console.log(elderDecision);

console.log("\nVillage Guard decision:");
console.log(guardDecision);

console.log("\nVillage Villager decision:");
console.log(villagerDecision);

// TEST A BUSY NPC.
const busyBrain = {
	goal: {
		id: "goal:test",
		priority: 8
	}
};

const busyGuardDecision = npcDecisionMaker.evaluateSound(
	guard,
	sound,
	guardInterpretation,
	busyBrain
);

console.log("\nBusy Village Guard decision:");
console.log(busyGuardDecision);

// VALIDATE ALL DECISIONS.
if (
	elderDecision?.decision !== "accept" ||
	guardDecision?.decision !== "accept" ||
	villagerDecision?.decision !== "accept" ||
	busyGuardDecision?.decision !== "postpone"
) {
	throw new Error("NPC sound decision test failed.");
}

console.log("\nTEST PASSED: NPC sound decisions behave as expected.");
