
const npcEventHandler = require("./entities/npcEventHandler");

// TEST NPCs
const elder = {
    id: "npc:elder",
    name: "Village Elder",
    type: "npc",
    data: { role: "elder" }
};

const guard = {
    id: "npc:guard",
    name: "Village Guard",
    type: "npc",
    data: { role: "guard" }
};

const villager = {
    id: "npc:villager",
    name: "Villager",
    type: "npc",
    data: { role: "villager" }
};

// TEST EVENT
const attackEvent = {
    id: "event:1",
    type: "village_under_attack"
};

// TEST EACH NPC'S INTERPRETATION
console.log("Elder:", npcEventHandler.handleEvent(elder, attackEvent));
console.log("Guard:", npcEventHandler.handleEvent(guard, attackEvent));
console.log("Villager:", npcEventHandler.handleEvent(villager, attackEvent));
