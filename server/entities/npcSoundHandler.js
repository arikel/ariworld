
// ARIWORLD NPC SOUND HANDLER

// INTERPRET ONE SOUND FOR ONE NPC.
function interpretSound(npc, sound) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (!sound || typeof sound.type !== "string") {
		return null;
	}

	if (npc.mapId !== sound.mapId) {
		return null;
	}

	const role = npc.data?.role;

	if (!role) {
		return null;
	}

	let interpretation = null;

	// INTERPRET FOOTSTEPS.
	if (sound.type === "footsteps") {

		switch (role) {

			case "elder":

				interpretation = {
					reaction: "investigate",
					message: "Someone may be approaching the village."
				};

				break;

			case "guard":

				interpretation = {
					reaction: "investigate",
					message: "I heard footsteps. I should investigate."
				};

				break;

			case "villager":

				interpretation = {
					reaction: "remain_alert",
					message: "I heard someone nearby."
				};

				break;
		}
	}

	if (!interpretation) {
		return null;
	}

	return {
		npcId: npc.id,
		npcName: npc.name,
		soundId: sound.id ?? null,
		soundType: sound.type,
		reaction: interpretation.reaction,
		message: interpretation.message
	};
}

module.exports = {
	interpretSound
};
