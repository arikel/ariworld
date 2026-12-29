// ARIWORLD NPC RECONSIDERATION TEST

const npcDecisionMaker = require("./entities/npcDecisionMaker");

const guard = {
    id: "npc:guard",
    name: "Village Guard",
    type: "npc",
    data: { role: "guard" }
};

const message = {
    id: "message:1",
    senderId: "npc:elder",
    type: "request_help",
    priority: 5
};

const interpretation = {
    reaction: "protect_village"
};

// THE GUARD IS ALREADY BUSY.
const brain = {
    state: "travelling",
    goal: {
        type: "protect_village",
        priority: 8,
        status: "active"
    }
};

const decision = npcDecisionMaker.evaluateMessage(
    guard, message, interpretation, brain
);

console.log("\nInitial decision:", decision.decision);

npcDecisionMaker.addPendingDecision(
    guard, message, interpretation, decision
);

// RECONSIDER WHILE STILL BUSY.
console.log("\nReconsidering while busy:");

console.log(
    npcDecisionMaker.reconsiderPendingDecisions(guard, brain)
);

console.log(
    "Pending requests:",
    npcDecisionMaker.getPendingDecisions(guard.id).length
);

// THE GUARD FINISHES HIS CURRENT GOAL.
brain.state = "idle";
brain.goal = null;

console.log("\nReconsidering after finishing the goal:");

console.log(
    npcDecisionMaker.reconsiderPendingDecisions(guard, brain)
);

console.log(
    "Pending requests:",
    npcDecisionMaker.getPendingDecisions(guard.id).length
);

// TEST PRIORITY ORDER.
const lowPriority = {
    ...message,
    id: "message:2",
    priority: 2
};

const highPriority = {
    ...message,
    id: "message:3",
    priority: 9
};

// Add the lower-priority request first.
for (const request of [lowPriority, highPriority]) {

    const postponed = npcDecisionMaker.evaluateMessage(
        guard, request, interpretation, {
            state: "travelling",
            goal: { type: "protect_village", priority: 10 }
        }
    );

    npcDecisionMaker.addPendingDecision(
        guard, request, interpretation, postponed
    );
}

console.log("\nReconsidering by priority:");

const results = npcDecisionMaker.reconsiderPendingDecisions(
    guard, brain
);

console.log("Decision order:", results.map(r => r.messageId));
console.log("Pending requests:", npcDecisionMaker.getPendingDecisions(guard.id).length);


// TEST A MIX OF ACCEPTED AND POSTPONED REQUESTS.
for (const request of [lowPriority, highPriority]) {

    const postponed = npcDecisionMaker.evaluateMessage(
        guard, request, interpretation, {
            state: "travelling",
            goal: { type: "protect_village", priority: 10 }
        }
    );

    npcDecisionMaker.addPendingDecision(
        guard, request, interpretation, postponed
    );
}

// The Guard is still busy with a priority 5 goal.
const busyBrain = {
    state: "travelling",
    goal: { type: "protect_village", priority: 5 }
};

console.log("\nReconsidering with an active goal:");

const mixedResults = npcDecisionMaker.reconsiderPendingDecisions(
    guard, busyBrain
);

console.log(
    "Decisions:",
    mixedResults.map(r => [r.messageId, r.decision])
);

console.log(
    "Still pending:",
    npcDecisionMaker.getPendingDecisions(guard.id)
        .map(entry => entry.messageId)
);
