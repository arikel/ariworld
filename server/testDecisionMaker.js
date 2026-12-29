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

    const decision = npcDecisionMaker.evaluateMessage(
        npc,
        message,
        interpretation,
        null
    );

    console.log(decision);
}
