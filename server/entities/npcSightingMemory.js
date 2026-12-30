// ARIWORLD NPC SIGHTING MEMORY

// RECORD A REPORTED SIGHTING IN AN NPC'S PRIVATE MEMORY.
function rememberSighting(npc, message) {

	if (!npc || npc.type !== "npc") {
		return false;
	}

	if (!message || message.type !== "report_sighting") {
		return false;
	}

	const brain = require("./npcManager").getBrain(npc.id);

	if (!brain?.awareness?.reportedSightings) {
		return false;
	}

	const sighting = message.data;

	if (
		!sighting ||
		typeof sighting.entityName !== "string" ||
		typeof sighting.mapId !== "string" ||
		!Number.isInteger(sighting.x) ||
		!Number.isInteger(sighting.y)
	) {
		return false;
	}

	const sightingId = sighting.entityId ?? sighting.entityName;

	const existing = brain.awareness.reportedSightings.get(sightingId);

	const memory = {
		id: sightingId,
		entityId: sighting.entityId ?? null,
		entityName: sighting.entityName,
		mapId: sighting.mapId,
		x: sighting.x,
		y: sighting.y,
		reportedBy: message.senderId,
		reportedAt: message.timestamp ?? Date.now(),
		lastReportedAt: Date.now(),
		investigated: existing?.investigated ?? false
	};

	brain.awareness.reportedSightings.set(sightingId, memory);

	return memory;
}

// MARK A REPORTED SIGHTING AS INVESTIGATED.
function markSightingInvestigated(npc, sightingId) {

	if (!npc || npc.type !== "npc") {
		return false;
	}

	if (typeof sightingId !== "string" || !sightingId.trim()) {
		return false;
	}

	const brain = require("./npcManager").getBrain(npc.id);

	if (!brain?.awareness?.reportedSightings) {
		return false;
	}

	const memory = brain.awareness.reportedSightings.get(sightingId);

	if (!memory) {
		return false;
	}

	memory.investigated = true;
	memory.investigatedAt = Date.now();

	return memory;
}

module.exports = {
	rememberSighting,
	markSightingInvestigated
};

