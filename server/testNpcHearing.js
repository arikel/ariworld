const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const soundManager = require("./entities/soundManager");

// INITIALIZE THE WORLD.
worldManager.initialize();

// INITIALIZE NPC BRAINS.
npcManager.start(() => {});

// EMIT A SOUND NEAR THE VILLAGE CENTER.
const listeners = soundManager.emitSound({
	type: "footsteps",
	mapId: "start",
	x: 6,
	y: 4,
	intensity: 6,
	sourceId: "player:test"
});

console.log("\nNPCs that heard the sound:", listeners);

// INSPECT EACH NPC'S HEARING MEMORY.
for (const npcId of ["npc:1", "npc:2", "npc:3"]) {

	const brain = npcManager.getBrain(npcId);
	const sounds = [...brain.awareness.heardSounds.values()];

	console.log(`\n${npcId} heard:`);
	console.log(sounds);
}

// VERIFY EXPECTED RESULTS.
const elder = npcManager.getBrain("npc:1");
const guard = npcManager.getBrain("npc:2");
const villager = npcManager.getBrain("npc:3");

const elderHeard = elder.awareness.heardSounds.size === 1;
const guardHeard = guard.awareness.heardSounds.size === 1;
const villagerHeard = villager.awareness.heardSounds.size === 0;

if (elderHeard && guardHeard && villagerHeard && listeners === 2) {
	console.log("\nPASS: Hearing ranges work correctly.");
} else {
	console.log("\nFAIL: Unexpected hearing results.");
}

// STOP NPC TIMERS.
npcManager.stop();
