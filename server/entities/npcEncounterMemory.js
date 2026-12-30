// ARIWORLD NPC ENCOUNTER MEMORY

// RECORD AN ENCOUNTER IN ONE NPC'S PRIVATE MEMORY.
function recordEncounter(npc, entity, context = "sighting") {

	if (!npc || npc.type !== "npc") {
		return false;
	}

	if (
		!entity ||
		!entity.id ||
		!entity.name ||
		!entity.type
	) {
		return false;
	}

	const brain = require("./npcManager").getBrain(npc.id);

	if (!brain?.awareness?.encounterHistory) {
		return false;
	}

	const now = Date.now();

	const existing = brain.awareness.encounterHistory.get(entity.id);

	let memory;

	if (existing) {

		memory = {
			...existing,
			name: entity.name,
			type: entity.type,
			mapId: entity.mapId,
			x: entity.x,
			y: entity.y,
			encounterCount: existing.encounterCount + 1,
			lastEncounterAt: now,
			lastEncounterContext: context
		};

	} else {

		memory = {
			id: entity.id,
			name: entity.name,
			type: entity.type,
			mapId: entity.mapId,
			x: entity.x,
			y: entity.y,
			encounterCount: 1,
			firstEncounterAt: now,
			lastEncounterAt: now,
			lastEncounterContext: context
		};
	}

	brain.awareness.encounterHistory.set(entity.id, memory);

	return memory;
}


// CHECK WHETHER AN NPC HAS ENCOUNTERED AN ENTITY BEFORE.
function recognizeEntity(npc, entityId) {

	if (!npc || npc.type !== "npc" || !entityId) {
		return null;
	}

	const brain = require("./npcManager").getBrain(npc.id);

	if (!brain?.awareness?.encounterHistory) {
		return null;
	}

	return brain.awareness.encounterHistory.get(entityId) || null;
}

// DETERMINE HOW FAMILIAR AN ENTITY IS TO AN NPC.
function getFamiliarity(npc, entityId) {

	const memory = recognizeEntity(npc, entityId);

	if (!memory) {
		return "unknown";
	}

	if (memory.encounterCount === 1) {
		return "recognised";
	}

	if (memory.encounterCount < 5) {
		return "familiar";
	}

	return "well_known";
}

module.exports = {
	recordEncounter,
	recognizeEntity,
	getFamiliarity
};
