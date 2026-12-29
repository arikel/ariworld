// ARIWORLD NPC DECISION MAKER TEST

const npcMessageHandler = require("./entities/npcMessageHandler");
const npcDecisionMaker = require("./entities/npcDecisionMaker");

// TEST NPCS.
const npcs = [
    {
        id: "npc:elder",
        name: "Village Elder",
        type: "npc",
        data: { role: "elder" }
    },
    {
        id: "npc:guard",
        name: "Village Guard",
        type: "npc",
        data: { role: "guard" }
    },
    {
        id: "npc:villager",
        name: "Village Villager",
        type: "npc",
        data: { role: "villager" }
    }
];

// INCOMING MESSAGE.
const message = {
    id: "message:1",
    senderId: "npc:guard",
    type: "request_help",
    priority: 10,
    data: {
        message: "The village is under attack!",
        urgency: "high"
    }
};

// TEST EACH NPC'S DECISION.
for (const npc of npcs) {

    console.log(`\n${npc.name} evaluates the request:`);

    const interpretation = npcMessageHandler.handleMessage(
        npc,
        message
    );

       const brain = npc.id === "npc:guard"
        ? {
            state: "travelling",
            goal: {
                type: "protect_village",
                priority: 1,
                status: "active"
            }
        }
        : null;

    const decision = npcDecisionMaker.evaluateMessage(
        npc,
        message,
        interpretation,
        brain
    );

    console.log(decision);
}


// TEST INVALID MESSAGE PRIORITIES.
const invalidPriorities = [
    "urgent",
    -50,
    11,
    NaN,
    Infinity
];

const testNPC = npcs[1];

const interpretation = npcMessageHandler.handleMessage(
    testNPC,
    message
);

console.log("\nTesting invalid message priorities:");

for (const priority of invalidPriorities) {

    const invalidMessage = {
        ...message,
        priority
    };

    const result = npcDecisionMaker.evaluateMessage(
        testNPC,
        invalidMessage,
        interpretation,
        null
    );

    console.log(`Priority ${priority}:`, result);
}


// TEST INVALID ACTIVE GOAL PRIORITIES.
const invalidGoalPriorities = [
    "high",
    -10,
    11,
    NaN,
    Infinity
];

console.log("\nTesting invalid active goal priorities:");

for (const priority of invalidGoalPriorities) {

    const testBrain = {
        state: "travelling",
        goal: {
            type: "protect_village",
            priority,
            status: "active"
        }
    };

    const result = npcDecisionMaker.evaluateMessage(
        testNPC,
        message,
        interpretation,
        testBrain
    );

    console.log(`Goal priority ${priority}:`, result);
}
