// ARIWORLD NPC PENDING DECISIONS TEST

const npcDecisionMaker = require("./entities/npcDecisionMaker");

// TEST NPCS.
const elder = {
    id: "npc:elder",
    name: "Village Elder",
    type: "npc"
};

const guard = {
    id: "npc:guard",
    name: "Village Guard",
    type: "npc"
};

// TEST MESSAGES.
const message1 = {
    id: "message:1",
    senderId: "npc:guard",
    type: "request_help",
    priority: 5,
    data: { message: "Please help the village." }
};

const message2 = {
    id: "message:2",
    senderId: "npc:villager",
    type: "request_help",
    priority: 8,
    data: { message: "The village is in danger!" }
};

const interpretation = {
    reaction: "consider_request"
};

const decision = {
    decision: "postpone",
    reason: "I need to assess the situation first."
};

// ADD PENDING REQUESTS.
console.log("\nAdding pending requests...");

console.log(
    "Elder:",
    npcDecisionMaker.addPendingDecision(
        elder, message1, interpretation, decision
    )
);

console.log(
    "Guard:",
    npcDecisionMaker.addPendingDecision(
        guard, message2, interpretation, decision
    )
);

// TEST DUPLICATE PREVENTION.
console.log("\nAttempting duplicate request:");

console.log(
    npcDecisionMaker.addPendingDecision(
        elder, message1, interpretation, decision
    )
);

// CHECK QUEUE ISOLATION.
console.log("\nElder queue:");
console.log(npcDecisionMaker.getPendingDecisions(elder.id));

console.log("\nGuard queue:");
console.log(npcDecisionMaker.getPendingDecisions(guard.id));

// REMOVE ONE REQUEST.
console.log("\nRemoving Elder's pending request:");

console.log(
    npcDecisionMaker.removePendingDecision(
        elder.id,
        message1.id
    )
);

// CHECK QUEUES AGAIN.
console.log("\nElder queue after removal:");
console.log(npcDecisionMaker.getPendingDecisions(elder.id));

console.log("\nGuard queue after removal:");
console.log(npcDecisionMaker.getPendingDecisions(guard.id));
