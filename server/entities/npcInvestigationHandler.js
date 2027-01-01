

// INTERPRET AN NPC'S INVESTIGATION OUTCOME.
function interpretInvestigation(npc, outcome) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (!outcome || !Array.isArray(outcome.discoveredEntities)) {
		return null;
	}

	const role = npc.data?.role;

	if (!role) {
		return null;
	}

	const interpretations = [];

	for (const entity of outcome.discoveredEntities) {

		let interpretation = null;

		if (entity.type === "player") {

			switch (role) {

				case "elder":

					interpretation = {
						subjectId: entity.id,
						subjectName: entity.name,
						reaction: "offer_help",
						message: "Someone unfamiliar may need help."
					};

					break;

				case "guard":

					interpretation = {
						subjectId: entity.id,
						subjectName: entity.name,
						reaction: "inspect_visitor",
						message: "An unfamiliar person should be inspected."
					};

					break;

				case "villager":

					interpretation = {
						subjectId: entity.id,
						subjectName: entity.name,
						reaction: "remain_cautious",
						message: "There is someone unfamiliar nearby."
					};

					break;
			}
		}

		if (interpretation) {
			interpretations.push(interpretation);
		}
	}

	return {
		npcId: npc.id,
		npcName: npc.name,
		interpretations,
		interpretedAt: Date.now()
	};
}

module.exports = {
	interpretInvestigation
};
