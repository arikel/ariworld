
// ARIWORLD NPC EVENT HANDLER

// DEFAULT NPC AWARENESS RADIUS (IN MAP TILES)
const DEFAULT_AWARENESS_RADIUS = 5;

// INTERPRET A WORLD EVENT FOR ONE NPC
function handleEvent(npc, event) {

    if (!npc || npc.type !== "npc") {
        return null;
    }

    if (!event || typeof event.type !== "string") {
        return null;
    }

    const role = npc.data?.role;

    if (!role) {
        return null;
    }
	
	// Check whether this NPC can perceive the event.
	const perception = perceiveEvent(npc, event);

	if (!perception.detected) {
		return null;
	}
	
    // Interpret village attacks according to NPC role.
    if (event.type === "village_under_attack") {

        const reactions = {
            elder: {
                reaction: "seek_help",
                message: "The village is in danger. Help is needed!"
            },

            guard: {
                reaction: "defend_village",
                message: "The village must be defended!"
            },

            villager: {
                reaction: "flee",
                message: "The village is under attack. I must escape!"
            }
        };

        const interpretation = reactions[role];

        if (!interpretation) {
            return null;
        }

        return {
			npcId: npc.id,
			npcName: npc.name,
			eventId: event.id,
			eventType: event.type,
			detectedBy: perception.senses,
			...interpretation
		};
    }

    // This NPC has no interpretation for this event.
    return null;
}
/*
// CHECK WHETHER AN NPC CAN DETECT AN EVENT
function isWithinAwarenessRange(npc, event) {

    // Events without coordinates are currently considered global.
    if (
        typeof event.x !== "number" ||
        typeof event.y !== "number"
    ) {
        return true;
    }

    // Events on another map cannot be detected.
    if (npc.mapId !== event.mapId) {
        return false;
    }

    const dx = npc.x - event.x;
    const dy = npc.y - event.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    const awarenessRadius =
        npc.data?.awarenessRadius ?? DEFAULT_AWARENESS_RADIUS;

    return distance <= awarenessRadius;
}
*/

// CHECK WHETHER AN NPC CAN PERCEIVE AN EVENT
function perceiveEvent(npc, event) {

    // Events without coordinates are currently considered global.
    if (
        typeof event.x !== "number" ||
        typeof event.y !== "number"
    ) {
        return {
            detected: true,
            senses: ["global"]
        };
    }

    // Events on another map cannot be perceived.
    if (npc.mapId !== event.mapId) {
        return {
            detected: false,
            senses: []
        };
    }

    const dx = npc.x - event.x;
    const dy = npc.y - event.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    // Individual NPC senses.
	const senses = npc.data?.senses || {};

	const detectedBy = [];

	// Legacy fallback for NPCs without individual sensory settings.
	const legacyRange =
		npc.data?.awarenessRadius ?? DEFAULT_AWARENESS_RADIUS;

	// SIGHT
	const npcSight = senses.sight ?? legacyRange;
	const eventSight = event.perception?.sight;

	if (
		typeof eventSight === "number" &&
		distance <= Math.min(npcSight, eventSight)
	) {
		detectedBy.push("sight");
	}

	// HEARING
	const npcHearing = senses.hearing ?? legacyRange;
	const eventHearing = event.perception?.hearing;

	if (
		typeof eventHearing === "number" &&
		distance <= Math.min(npcHearing, eventHearing)
	) {
		detectedBy.push("hearing");
	}

    return {
        detected: detectedBy.length > 0,
        senses: detectedBy,
        distance
    };
}

module.exports = {
    handleEvent
};
