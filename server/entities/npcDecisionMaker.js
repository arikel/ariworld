// ARIWORLD NPC DECISION MAKER

// AVAILABLE DECISION TYPES.
const validDecisions = [
    "accept",
    "refuse",
    "postpone",
    "ignore",
    "delegate"
];

// PENDING DECISION QUEUES, ONE PER NPC.
const pendingDecisions = new Map();

// EVALUATE ONE NPC'S INTERPRETATION OF A MESSAGE.
function evaluateMessage(npc, message, interpretation, brain, isReconsideration = false) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (!message || !interpretation) {
		return null;
	}

	// VALIDATE MESSAGE PRIORITY.
	const messagePriority = message.priority ?? 1;

	if (
		typeof messagePriority !== "number" ||
		!Number.isFinite(messagePriority) ||
		messagePriority < 1 ||
		messagePriority > 10
	) {
		return null;
	}

	const role = npc.data?.role;

	let decision = null;
	let reason = "";

	// CHECK WHETHER THE NPC IS ALREADY BUSY.
	if (brain?.goal) {

		const goalPriority = brain.goal.priority ?? 1;

		if (
			typeof goalPriority !== "number" ||
			!Number.isFinite(goalPriority) ||
			goalPriority < 1 ||
			goalPriority > 10
		) {
			return null;
		}

		if (messagePriority > goalPriority) {

			decision = "accept";
			reason = "This request is more important than my current task.";

		} else {

			decision = "postpone";
			reason = "I am already occupied with another task.";

		}
	}

	// EVALUATE A REQUEST FOR HELP.
	if (!decision && message.type === "request_help") {

		switch (interpretation.reaction) {

			case "protect_village":

				decision = "accept";
				reason = "Protecting the village is part of my duty.";

				break;

			case "seek_safety":

				decision = "accept";
				reason = "My safety is at risk.";

				break;

			case "consider_request":

				if (isReconsideration) {

					decision = "delegate";
					reason = "I should ask the village guard to handle this.";

				} else {

					decision = "postpone";
					reason = "I need to assess the situation first.";

				}

				break;

			default:

				decision = "ignore";
				reason = "This request is not relevant to me.";

		}
	}

	// EVALUATE A REPORTED SIGHTING.
	if (!decision && message.type === "report_sighting") {

		switch (interpretation.reaction) {

			case "consider_sighting":
				if (isReconsideration) {
					decision = "delegate";
					reason = "The village guard should investigate this sighting.";
				} else {
					decision = "postpone";
					reason = "I should consider the significance of this sighting.";
				}
				break;

			case "assess_sighting":

				decision = "accept";
				reason = "I must assess possible threats to the village.";

				break;

			case "remain_cautious":

				decision = "accept";
				reason = "I should take care around the reported location.";

				break;

			default:

				decision = "ignore";
				reason = "This sighting is not relevant to me.";

		}
	}

	if (!decision || !validDecisions.includes(decision)) {
		return null;
	}

	return {
		npcId: npc.id,
		npcName: npc.name,
		messageId: message.id ?? null,
		senderId: message.senderId ?? null,
		decision,
		reason
	};
}

// EVALUATE ONE NPC'S INTERPRETATION OF A WORLD EVENT.
function evaluateEvent(npc, event, interpretation, brain) {

    if (!npc || npc.type !== "npc") {
        return null;
    }

    if (!event || !interpretation) {
        return null;
    }

    const role = npc.data?.role;

    let decision = null;
    let reason = "";

    // CHECK WHETHER THE NPC IS ALREADY BUSY.
    if (brain?.goal) {

        const goalPriority = brain.goal.priority ?? 1;
        const eventPriority = event.priority ?? 10;

        if (
            typeof goalPriority !== "number" ||
            typeof eventPriority !== "number"
        ) {
            return null;
        }

        if (eventPriority <= goalPriority) {

            decision = "postpone";
            reason = "I am already occupied with another task.";

        }
    }

    // EVALUATE THE EVENT ACCORDING TO THE NPC'S ROLE.
    if (!decision) {

        switch (interpretation.reaction) {

            case "seek_help":

                if (role === "elder") {
                    decision = "delegate";
                    reason = "I should ask the village guard to defend the village.";
                }

                break;

            case "defend_village":

                if (role === "guard") {
                    decision = "accept";
                    reason = "The village must be defended.";
                }

                break;

            case "flee":

                if (role === "villager") {
                    decision = "accept";
                    reason = "I must find somewhere safe.";
                }

                break;
        }
    }

    if (!decision || !validDecisions.includes(decision)) {
        return null;
    }

    return {
        npcId: npc.id,
        npcName: npc.name,

        eventId: event.id ?? null,
        eventType: event.type,

        decision,
        reason
    };
}


// EVALUATE ONE NPC'S INTERPRETATION OF A SOUND.
function evaluateSound(npc, sound, interpretation, brain) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (!sound || !interpretation) {
		return null;
	}

	const role = npc.data?.role;

	let decision = null;
	let reason = "";

	// CHECK WHETHER THE NPC IS ALREADY BUSY.
	if (brain?.goal) {

		const goalPriority = brain.goal.priority ?? 1;
		const soundPriority = sound.priority ?? 5;

		if (
			typeof goalPriority !== "number" ||
			typeof soundPriority !== "number" ||
			!Number.isFinite(goalPriority) ||
			!Number.isFinite(soundPriority)
		) {
			return null;
		}

		if (soundPriority <= goalPriority) {

			decision = "postpone";
			reason = "I am already occupied with another task.";

		}
	}

	// EVALUATE THE SOUND ACCORDING TO THE NPC'S ROLE.
	if (!decision) {

		switch (interpretation.reaction) {

			case "investigate":

				if (role === "elder" || role === "guard") {
					decision = "accept";
					reason = "I should investigate the sound.";
				}

				break;

			case "remain_alert":

				if (role === "villager") {
					decision = "accept";
					reason = "I should remain alert.";
				}

				break;
		}
	}

	if (!decision || !validDecisions.includes(decision)) {
		return null;
	}

	return {
		npcId: npc.id,
		npcName: npc.name,

		soundId: sound.id ?? null,
		soundType: sound.type,

		decision,
		reason
	};
}

// EVALUATE ONE NPC'S INTERPRETATION OF AN INVESTIGATION.
function evaluateInvestigation(npc, outcome, interpretation, brain) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (!outcome || !interpretation) {
		return null;
	}

	const role = npc.data?.role;

	let decision = null;
	let reason = "";

	// CHECK WHETHER THE NPC IS ALREADY BUSY.
	if (brain?.goal) {

		decision = "postpone";
		reason = "I am already occupied with another task.";

	}

	// EVALUATE THE DISCOVERY ACCORDING TO THE NPC'S ROLE.
	if (!decision) {

		switch (interpretation.reaction) {

			case "offer_help":

				if (role === "elder") {
					decision = "accept";
					reason = "I should approach this visitor and offer help.";
				}

				break;

			case "inspect_visitor":

				if (role === "guard") {
					decision = "accept";
					reason = "I should inspect this unfamiliar visitor.";
				}

				break;

			case "remain_cautious":

				if (role === "villager") {
					decision = "accept";
					reason = "I should remain cautious around this visitor.";
				}

				break;
		}
	}

	if (!decision || !validDecisions.includes(decision)) {
		return null;
	}

	return {
		npcId: npc.id,
		npcName: npc.name,

		subjectId: interpretation.subjectId,
		subjectName: interpretation.subjectName,

		mapId: outcome.mapId,
		x: outcome.x,
		y: outcome.y,

		reaction: interpretation.reaction,

		decision,
		reason
	};
}

// ADD A POSTPONED DECISION TO AN NPC'S QUEUE.
function addPendingDecision(npc, message, interpretation, decision) {

    if (!npc || npc.type !== "npc") {
        return false;
    }

    if (!message || !message.id || !interpretation || !decision) {
        return false;
    }

    if (decision.decision !== "postpone") {
        return false;
    }

    let queue = pendingDecisions.get(npc.id);

    if (!queue) {
        queue = [];
        pendingDecisions.set(npc.id, queue);
    }

    // PREVENT DUPLICATE MESSAGES.
    if (queue.some(entry => entry.messageId === message.id)) {
        return false;
    }

    const entry = {
        messageId: message.id,
        senderId: message.senderId,
        message: { ...message },
        interpretation: { ...interpretation },
        priority: message.priority ?? 1,
        reason: decision.reason,
        queuedAt: Date.now()
    };

    queue.push(entry);

    return entry;
}

// GET AN NPC'S PENDING DECISIONS.
function getPendingDecisions(npcId) {

    if (typeof npcId !== "string" || !npcId.trim()) {
        return [];
    }

    const queue = pendingDecisions.get(npcId);

    return queue ? [...queue] : [];
}

// REMOVE ONE PENDING DECISION.
function removePendingDecision(npcId, messageId) {

    if (
        typeof npcId !== "string" ||
        typeof messageId !== "string"
    ) {
        return false;
    }

    const queue = pendingDecisions.get(npcId);

    if (!queue) {
        return false;
    }

    const index = queue.findIndex(
        entry => entry.messageId === messageId
    );

    if (index === -1) {
        return false;
    }

    queue.splice(index, 1);

    if (queue.length === 0) {
        pendingDecisions.delete(npcId);
    }

    return true;
}

// RECONSIDER AN NPC'S PENDING DECISIONS.
function reconsiderPendingDecisions(npc, brain) {

    if (!npc || npc.type !== "npc") {
        return [];
    }

    // DO NOT RECONSIDER REQUESTS WHILE A GOAL IS ACTIVE.
    if (brain?.goal) {
        return [];
    }

    const queue = getPendingDecisions(npc.id);

    // PROCESS HIGHEST PRIORITY REQUESTS FIRST.
    queue.sort((a, b) => b.priority - a.priority);

    const results = [];

    for (const entry of queue) {

        const decision = evaluateMessage(
			npc,
			entry.message,
			entry.interpretation,
			brain,
			true
		);

        if (!decision) {
            continue;
        }

        // Keep the original message so the NPC manager can act on the decision.
		results.push({
			...decision,
			originalMessage: entry.message
		});

		// Remove decisions that no longer need to remain pending.
		if (decision.decision !== "postpone") {
			removePendingDecision(npc.id, entry.messageId);
		}

		// Stop after handling one actionable request.
		if (
			decision.decision === "accept" ||
			decision.decision === "delegate"
		) {
			break;
		}
    }

    return results;
}

module.exports = {
	evaluateMessage,
	evaluateEvent,
	evaluateSound,
	evaluateInvestigation,
	addPendingDecision,
	getPendingDecisions,
	removePendingDecision,
	reconsiderPendingDecisions
};
