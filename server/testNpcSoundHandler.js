
// TEST NPC SOUND INTERPRETATION

const worldManager = require("./worldManager");
const soundManager = require("./entities/soundManager");
const npcSoundHandler = require("./entities/npcSoundHandler");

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

// INTERPRET THE SOUND INDEPENDENTLY.
const elderInterpretation = npcSoundHandler.interpretSound(
	elder,
	sound
);

const guardInterpretation = npcSoundHandler.interpretSound(
	guard,
	sound
);

const villagerInterpretation = npcSoundHandler.interpretSound(
	villager,
	sound
);

// DISPLAY THE RESULTS.
console.log("\nVillage Elder:");
console.log(elderInterpretation);

console.log("\nVillage Guard:");
console.log(guardInterpretation);

console.log("\nVillage Villager:");
console.log(villagerInterpretation);

// VALIDATE THE RESULTS.
if (
	elderInterpretation?.reaction !== "investigate" ||
	guardInterpretation?.reaction !== "investigate" ||
	villagerInterpretation?.reaction !== "remain_alert"
) {
	throw new Error("NPC sound interpretation test failed.");
}

console.log("\nTEST PASSED: All three NPCs interpreted the sound independently.");
