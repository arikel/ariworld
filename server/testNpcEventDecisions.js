// ARIWORLD NPC EVENT DECISION TEST

const worldManager = require("./worldManager");
const npcDecisionMaker = require("./entities/npcDecisionMaker");
const npcEventHandler = require("./entities/npcEventHandler");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");

if (!elder || !guard || !villager) {
    throw new Error("Could not find all three village NPCs.");
}

// CREATE A VILLAGE ATTACK EVENT.
const event = {
    id: "event:test",
    type: "village_under_attack",
    mapId: "start",
    x: 7,
    y: 6,
    priority: 10,
    perception: {
        sight: 20,
        hearing: 20
    }
};

// TEST EACH NPC.
const npcs = [elder, guard, villager];

const expectedDecisions = {
    elder: "delegate",
    guard: "accept",
    villager: "accept"
};

for (const npc of npcs) {

    const interpretation = npcEventHandler.handleEvent(
        npc,
        event
    );

    const decision = npcDecisionMaker.evaluateEvent(
        npc,
        event,
        interpretation,
        null
    );

    console.log(`\n${npc.name}:`);
    console.log("Interpretation:", interpretation?.reaction);
    console.log("Decision:", decision);

    const expected = expectedDecisions[npc.data.role];

    if (!decision || decision.decision !== expected) {
        throw new Error(
            `${npc.name} expected ${expected}, received ${decision?.decision}`
        );
    }
}

console.log("\nTEST PASSED: All three NPCs made the expected decisions.");
