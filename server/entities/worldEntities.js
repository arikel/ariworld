// STATIC ARIWORLD ENTITY DEFINITIONS

const worldEntities = [

    {
        id: "npc:1",
        type: "npc",
		name: "Village Elder",
		spriteId: "village_elder",
        mapId: "start",
        x: 5,
        y: 4,

        data: {
            role: "elder",

            meetingPoint: {
                mapId: "start",
                x: 7,
                y: 6
            },
			
			workplace: {
				mapId: "start",
				x: 9,
				y: 4
			},
			
            awarenessRadius: 20,

            senses: {
                sight: 8,
                hearing: 10
            }
        }
    },

    {
        id: "npc:2",
        type: "npc",
        name: "Village Guard",
		spriteId: "village_guard",
        mapId: "start",
        x: 9,
        y: 5,

        data: {
            role: "guard",

            meetingPoint: {
                mapId: "start",
                x: 7,
                y: 6
            },
            
            patrol: {
				waypoints: [
					{ x: 5, y: 4 },
					{ x: 10, y: 4 },
					{ x: 10, y: 7 },
					{ x: 5, y: 7 }
				],
				waypointIndex: 0
			},

            awarenessRadius: 10,

            senses: {
                sight: 8,
                hearing: 10
            }
        }
    },
{
	id: "npc:3",
	type: "npc",
	name: "Village Villager",
	spriteId: "villager",
	mapId: "start",
	x: 4,
	y: 8,

	data: {
		role: "villager",

		safeLocation: {
			mapId: "start",
			x: 7,
			y: 6
		},

		awarenessRadius: 5,

		senses: {
			sight: 5,
			hearing: 5
		}
	}
},

{
	id: "npc:4",
	type: "npc",
	name: "Village Guard (Night Shift)",
	spriteId: "village_guard",
	mapId: "start",
	x: 10,
	y: 4,

	data: {
		role: "guard",

		meetingPoint: {
			mapId: "start",
			x: 7,
			y: 6
		},
		
		patrol: {
			waypoints: [
				{ x: 5, y: 4 },
				{ x: 10, y: 4 },
				{ x: 10, y: 7 },
				{ x: 5, y: 7 }
			],
			waypointIndex: 2
		},
		
		awarenessRadius: 10,

		senses: {
			sight: 8,
			hearing: 10
		}
	}
}

];

module.exports = worldEntities;
