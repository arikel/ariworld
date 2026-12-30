const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityFactory = require("./entities/entityFactory");
const npcEncounterMemory = require("./entities/npcEncounterMemory");
const npcDialogue = require("./entities/npcDialogue");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE THREE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");

if (!elder || !guard || !villager) {
	throw new Error("Could not find all three NPCs.");
}

// INITIALIZE THEIR BRAINS.
for (const npc of [elder, guard, villager]) {
	if (!npcManager.initializeNPCBrain(npc)) {
		throw new Error(`Could not initialize brain for ${npc.name}.`);
	}
}

// CREATE A TEST PLAYER.
const player = entityFactory.createEntity({
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 7,
	y: 6
});


// TEST 1: UNKNOWN PLAYER.
console.log("\n--- UNKNOWN PLAYER ---");

for (const npc of [elder, guard, villager]) {

	const response = npcDialogue.generateGreeting(npc, player);

	if (!response || response.familiarity !== "unknown") {
		throw new Error(`${npc.name} did not recognise the player as unknown.`);
	}

	console.log(`${npc.name}: ${response.text}`);
}


// RECORD THE FIRST ENCOUNTER.
for (const npc of [elder, guard, villager]) {
	npcEncounterMemory.recordEncounter(npc, player, "conversation");
}


// TEST 2: RECOGNISED PLAYER.
console.log("\n--- RECOGNISED PLAYER ---");

for (const npc of [elder, guard, villager]) {

	const response = npcDialogue.generateGreeting(npc, player);

	if (response.familiarity !== "recognised") {
		throw new Error(`${npc.name} familiarity should be recognised.`);
	}

	console.log(`${npc.name}: ${response.text}`);
}


// RECORD THREE MORE ENCOUNTERS.
for (let i = 0; i < 3; i++) {
	for (const npc of [elder, guard, villager]) {
		npcEncounterMemory.recordEncounter(npc, player, "conversation");
	}
}


// TEST 3: FAMILIAR PLAYER.
console.log("\n--- FAMILIAR PLAYER ---");

for (const npc of [elder, guard, villager]) {

	const response = npcDialogue.generateGreeting(npc, player);

	if (response.familiarity !== "familiar") {
		throw new Error(`${npc.name} familiarity should be familiar.`);
	}

	console.log(`${npc.name}: ${response.text}`);
}


// RECORD ONE MORE ENCOUNTER.
for (const npc of [elder, guard, villager]) {
	npcEncounterMemory.recordEncounter(npc, player, "conversation");
}


// TEST 4: WELL-KNOWN PLAYER.
console.log("\n--- WELL-KNOWN PLAYER ---");

for (const npc of [elder, guard, villager]) {

	const response = npcDialogue.generateGreeting(npc, player);

	if (response.familiarity !== "well_known") {
		throw new Error(`${npc.name} familiarity should be well_known.`);
	}

	console.log(`${npc.name}: ${response.text}`);
}


// CLEAN UP.
npcManager.stop();

console.log("\nALL NPC DIALOGUE TESTS PASSED.");
