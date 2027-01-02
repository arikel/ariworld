

const npcStateMachine = require("./npcStateMachine");
const worldManager = require("../worldManager");
const npcRoutines = require("./npcRoutines");
const worldClock = require("../world/worldClock");
const npcGoalExecutor = require("./npcGoalExecutor");
const worldEventManager = require("../world/worldEventManager");
const npcEventHandler = require("./npcEventHandler");
const entityMessageManager = require("../world/entityMessageManager");
const npcMessageHandler = require("./npcMessageHandler");
const npcDecisionMaker = require("./npcDecisionMaker");
const pathfinding = require("../world/pathfinding");
const npcAwareness = require("./npcAwareness");
const npcSoundHandler = require("./npcSoundHandler");
const npcInvestigation = require("./npcInvestigation");
const npcInvestigationHandler = require("./npcInvestigationHandler");
const npcInteraction = require("./npcInteraction");
const npcCommunication = require("./npcCommunication");
const npcSightingMemory = require("./npcSightingMemory");
const npcEncounterMemory = require("./npcEncounterMemory");
const npcDialogue = require("./npcDialogue");

// NPC AI AND MOVEMENT TIMING

// AMBIENT NPC SPEECH TIMING
const NPC_SPEECH_MIN_INTERVAL = 15000;
const NPC_SPEECH_MAX_INTERVAL = 30000;

// NPC CONVERSATION PATIENCE, IN MILLISECONDS.
const NPC_CONVERSATION_PATIENCE = {
	elder: 60000,
	guard: 30000,
	villager: 45000
};

// EACH NPC HAS ITS OWN SPEECH COOLDOWN.
const npcSpeechCooldowns = new Map();

// CALLBACK FOR PUBLIC NPC AMBIENT SPEECH.
let onAmbientSpeechCallback = null;

// INTERVAL FOR HIGH-LEVEL AI PROCESSING.
const NPC_AI_INTERVAL = 1200;

// INTERVAL BETWEEN INDIVIDUAL MOVEMENT STEPS.
const NPC_STEP_INTERVAL = 300;

// EACH NPC HAS ITS OWN AI TIMER.
const npcTimers = new Map();

// EACH NPC HAS ITS OWN MOVEMENT TIMER.
const npcMovementTimers = new Map();

// STOP THE MOVEMENT TIMER FOR ONE NPC.
function stopNPCMovementTimer(npcId) {

	const timer = npcMovementTimers.get(npcId);

	if (timer) {
		clearTimeout(timer);
		npcMovementTimers.delete(npcId);
	}
}


// SCHEDULE THE NEXT MOVEMENT STEP FOR ONE NPC.
function scheduleNPCMovement(npcId, mapId, onUpdated, delay = NPC_STEP_INTERVAL) {

	// DO NOT CREATE A SECOND MOVEMENT TIMER.
	if (npcMovementTimers.has(npcId)) {
		return;
	}

	const timer = setTimeout(() => {

		npcMovementTimers.delete(npcId);

		const npc = worldManager.getEntity(npcId, mapId);
		const brain = npcBrains.get(npcId);

		if (!npc || !brain || npc.type !== "npc") {
			return;
		}

		// DO NOT MOVE AN NPC DURING A PLAYER CONVERSATION.
		const interactions = npcInteraction.getEntityInteractions(npcId);

		const talking = interactions.some(interaction =>
			interaction.npcId === npcId &&
			interaction.status === "active" &&
			interaction.conversation.started
		);

		if (talking) {
			return;
		}

		// FOLLOW AN ACTIVE GOAL'S PATH.
		if (brain.goal) {

			moveNPCAlongPath(npcId, mapId, onUpdated);

		}

		// CONTINUE WANDERING ALONG A STORED ROUTE.
				// CONTINUE PATROLLING OR WANDERING.
		else if (brain.state === "wandering") {

			const isPatrolling = brain.activity === "patrol";
			
			const routeData = isPatrolling
				? brain.patrol
				: brain.wander;
			
			if (npcId === "npc:4") {
				/*
				console.log("[PATROL DEBUG]", {
					state: brain.state,
					activity: brain.activity,
					patrolDataExists: !!brain.patrol,
					waypoints: brain.patrol?.waypoints,
					route: brain.patrol?.route,
					waypointIndex: brain.patrol?.waypointIndex
				});
				*/
			}

			// CHECK WHETHER THE NPC HAS REACHED ITS DESTINATION.
			if (
				routeData.route &&
				routeData.route.pathIndex >= routeData.route.path.length
			) {
				routeData.route = null;

				// STOP THE WALKING ANIMATION.
				const stopped = worldManager.updateEntity(
					npcId,
					mapId,
					{
						movement: {
							moving: false
						}
					}
				);

				if (stopped && onUpdated) {
					onUpdated(
						worldManager.getEntity(npcId, mapId)
					);
				}

				// PAUSE BEFORE MOVING TO THE NEXT DESTINATION.
				routeData.pauseUntil = Date.now() +
					1000 + Math.floor(Math.random() * 2001);

				// ADVANCE TO THE NEXT PATROL WAYPOINT.
				if (isPatrolling) {
					routeData.waypointIndex =
						(routeData.waypointIndex + 1) %
						routeData.waypoints.length;
				}
			}

			// WAIT UNTIL THE PAUSE HAS ENDED.
			if (
				routeData.pauseUntil &&
				Date.now() < routeData.pauseUntil
			) {
				// REMAIN STILL.
			}

			else {

				routeData.pauseUntil = null;

				// CREATE A ROUTE WHEN NECESSARY.
				if (!routeData.route) {

					if (isPatrolling) {
						createPatrolRoute(npc, brain);
					}
					else {
						createWanderingRoute(npc, brain);
					}
				}

				// FOLLOW THE STORED ROUTE.
				if (routeData.route) {
					moveNPCAlongRoute(
						npcId,
						mapId,
						onUpdated,
						isPatrolling ? "patrol" : "wander"
					);
				}
			}
		}

		// SCHEDULE ANOTHER STEP WHILE MOVEMENT IS APPROPRIATE.
		if (
			brain.goal ||
			brain.state === "wandering"
		) {
			scheduleNPCMovement(
				npcId,
				mapId,
				onUpdated,
				NPC_STEP_INTERVAL + Math.floor(Math.random() * 101)
			);
		}

	}, delay);

	npcMovementTimers.set(npcId, timer);
}


// Each NPC has its own private AI brain.
const npcBrains = new Map();

// CALLBACK FOR PUBLIC NPC STATE CHANGES.
let onStateChangedCallback = null;

// NPCs currently paused by player conversations.
const conversationPausedNPCs = new Set();

// EACH NPC HAS ITS OWN MESSAGE LISTENER.
const npcMessageListeners = new Map();

// Available movement directions.
const directions = [
    { name: "up",    dx: 0,  dy: -1 },
    { name: "down",  dx: 0,  dy: 1 },
    { name: "left",  dx: -1, dy: 0 },
    { name: "right", dx: 1,  dy: 0 }
];

// TRANSITION AN NPC AND ANNOUNCE PUBLIC STATE CHANGES.
function transitionNPC(npcId, event, notify = true) {

	const brain = npcBrains.get(npcId);

	if (!brain) {
		return false;
	}

	const previousState = brain.state;

	const transitioned = npcStateMachine.transition(
		brain,
		event
	);

	if (!transitioned) {
		return false;
	}

	if (notify && previousState !== brain.state && onStateChangedCallback) {

		for (const mapId of worldManager.getMapIds()) {

			const npc = worldManager.getEntity(npcId, mapId);

			if (npc) {

				onStateChangedCallback({
					id: npc.id,
					name: npc.name,
					mapId: npc.mapId,
					state: brain.state
				});

				break;
			}
		}
	}

	return true;
}

// FIND A RANDOM DISTANT WANDERING DESTINATION.
function chooseWanderingDestination(npc) {

	const map = worldManager.getMap(npc.mapId);

	if (!map) {
		return null;
	}

	const possibleDestinations = [];

	// SEARCH FOR WALKABLE TILES AT A REASONABLE DISTANCE.
	for (let y = 0; y < map.height; y++) {
		for (let x = 0; x < map.width; x++) {

			const distance =
				Math.abs(x - npc.x) +
				Math.abs(y - npc.y);

			if (distance < 3 || distance > 7) {
				continue;
			}

			const tileId = map.tiles[y][x];
			const tileType = map.tileTypes[String(tileId)];

			if (!tileType || !tileType.walkable) {
				continue;
			}

			possibleDestinations.push({ x, y });
		}
	}

	if (possibleDestinations.length === 0) {
		return null;
	}

	// RETURN ONE RANDOM CANDIDATE.
	return possibleDestinations[
		Math.floor(Math.random() * possibleDestinations.length)
	];
}

// CREATE A NEW WANDERING ROUTE FOR ONE NPC.
function createWanderingRoute(npc, brain) {

	const destination = chooseWanderingDestination(npc);

	if (!destination) {
		return false;
	}

	const map = worldManager.getMap(npc.mapId);

	const path = pathfinding.findPath(
		map,
		npc.x,
		npc.y,
		destination.x,
		destination.y
	);

	if (!path || path.length === 0) {
		return false;
	}

	// STORE THE DESTINATION AND ITS COMPLETE PATH.
	brain.wander.route = {
		target: destination,
		path,
		pathIndex: 0
	};

	return true;
}

// CREATE A NEW PATROL ROUTE FOR ONE GUARD.
function createPatrolRoute(npc, brain) {

	const patrol = brain.patrol;

	if (!patrol || !patrol.waypoints.length) {
		return false;
	}

	const destination = patrol.waypoints[patrol.waypointIndex];

	const map = worldManager.getMap(npc.mapId);

	const path = pathfinding.findPath(
		map,
		npc.x,
		npc.y,
		destination.x,
		destination.y
	);

	if (!path || path.length === 0) {
		return false;
	}

	// STORE THE DESTINATION AND ITS COMPLETE PATH.
	patrol.route = {
		target: destination,
		path,
		pathIndex: 0
	};

	return true;
}

// ASSIGN A GOAL TO ONE NPC
function assignGoal(npcId, goal) {

	const brain = npcBrains.get(npcId);

	if (!brain || !npcGoalExecutor.validateGoal(goal)) {
		return false;
	}

	// ASSIGN THE GOAL, RESPECTING ITS PRIORITY.
	const assigned = npcStateMachine.setGoal(brain, goal);

	if (!assigned) return false;

	// DISCARD ANY EXISTING WANDERING ROUTE.
	brain.wander.route = null;
	brain.wander.pauseUntil = null;
	
	// DISCARD ANY EXISTING PATROL ROUTE.
	if (brain.patrol) {
		brain.patrol.route = null;
		brain.patrol.pauseUntil = null;
	}

	// CANCEL ANY PENDING WANDERING MOVEMENT.
	stopNPCMovementTimer(npcId);

	// BEGIN TRAVELLING IF NOT ALREADY TRAVELLING.
	if (brain.state !== "travelling") {

		const started = transitionNPC(
			npcId,
			"start_travelling"
		);

		if (!started) return false;
	}

	return true;
}

// EXECUTE ONE NPC INVESTIGATION DECISION.
function executeInvestigationDecision(npc, decision) {

	if (!npc || npc.type !== "npc") {
		return false;
	}

	if (!decision || decision.decision !== "accept") {
		return false;
	}
// CHECK WHETHER THIS NPC SHOULD APPROACH THE VISITOR.
const shouldApproach =
	(
		npc.data?.role === "elder" &&
		decision.reaction === "offer_help"
	) ||
	(
		npc.data?.role === "guard" &&
		decision.reaction === "inspect_visitor"
	);

if (!shouldApproach) {
	return false;
}

// FIND A REACHABLE TILE ADJACENT TO THE VISITOR.
const map = worldManager.getMap(decision.mapId);

if (!map) return false;

const adjacentTiles = [
	{ x: decision.x, y: decision.y - 1 },
	{ x: decision.x + 1, y: decision.y },
	{ x: decision.x, y: decision.y + 1 },
	{ x: decision.x - 1, y: decision.y }
];

let bestTarget = null;
let shortestPath = null;

for (const tile of adjacentTiles) {

	if (!pathfinding.isWalkable(map, tile.x, tile.y)) {
		continue;
	}

	const path = pathfinding.findPath(
		map,
		npc.x,
		npc.y,
		tile.x,
		tile.y
	);

	if (!path) continue;

	if (!shortestPath || path.length < shortestPath.length) {
		bestTarget = tile;
		shortestPath = path;
	}
	
}

	if (!bestTarget) {
		return false;
	}

	// ASSIGN THE APPROACH GOAL.
	return assignGoal(npc.id, {
		type: "go_to_location",
		target: {
			mapId: decision.mapId,
			x: bestTarget.x,
			y: bestTarget.y
		},
		targetEntityId: decision.subjectId,
		priority: 5
	});

	// THE VILLAGE GUARD APPROACHES AN UNFAMILIAR VISITOR.
	if (
		npc.data?.role === "guard" &&
		decision.reaction === "inspect_visitor"
	) {

		return assignGoal(npc.id, {
			type: "go_to_location",
			target: {
				mapId: decision.mapId,
				x: decision.x,
				y: decision.y
			},
			targetEntityId: decision.subjectId,
			priority: 5
		});
	}

	return false;
}

// CANCEL A GOAL FOR ONE NPC
function cancelGoal(npcId, mapId, goalId) {

    const brain = npcBrains.get(npcId);
    const npc = worldManager.getEntity(npcId, mapId);

    if (!brain || !npc) return false;

    // Cancel the requested goal.
    const cancelled = npcStateMachine.cancelGoal(brain, goalId);

    if (!cancelled) return false;

    // If another goal was resumed, the NPC remains travelling.
    if (brain.goal) {

        console.log(
            `NPC ${npcId} resumed goal after cancellation:`,
            brain.goal.type
        );

        return true;
    }
	// Reconsider pending decisions now that the NPC is available.
	reconsiderNPCDecisions(npc);
    // No remaining goals: return to the NPC's normal routine.
    const role = npc.data.role;

    if (role) {

        const currentTime = worldClock.getTime();

        applyScheduledState(
            npcId,
            role,
            currentTime.hour
        );

    } else {

        transitionNPC(npcId, "arrived");
    }

    console.log(`NPC ${npcId} has no remaining goals.`);

    return true;
}

// DELEGATE A REQUEST TO ANOTHER NPC.
function delegateRequest(npc, message) {

	if (!npc || !message) {
		return false;
	}

	// FIND A GUARD ON THE SAME MAP.
	const entities = worldManager.getMapEntities(npc.mapId);

	const guard = entities.find(entity =>
		entity.type === "npc" &&
		entity.data?.role === "guard" &&
		entity.id !== npc.id
	);

	if (!guard) {
		console.log(`NPC ${npc.name} could not find a village guard.`);
		return false;
	}

	let delegatedType;
	let delegatedData;

	// DELEGATE A REQUEST FOR HELP.
	if (message.type === "request_help") {

		delegatedType = "request_help";

		delegatedData = {
			message: `Delegated request from ${npc.name}: ${message.data?.message ?? "The village needs help."}`,
			urgency: message.data?.urgency ?? "normal"
		};

	}

	// DELEGATE A REPORTED SIGHTING.
	else if (message.type === "report_sighting") {

		delegatedType = "report_sighting";

		delegatedData = {
			...message.data,
			reportedBy: npc.name
		};

	} else {
		return false;
	}

	// SEND THE DELEGATED MESSAGE.
	const delegatedMessage = npcCommunication.sendNPCMessage(
		npc,
		guard,
		delegatedType,
		delegatedData,
		message.priority ?? 1
	);

	if (!delegatedMessage) {
		console.log(`NPC ${npc.name} could not send the delegated message.`);
		return false;
	}

	console.log(
		`NPC ${npc.name} delegated ${message.type} to ${guard.name}.`
	);

	return true;
}


// UPDATE ONE NPC'S CURRENT GOAL
function updateNPCGoal(npcId, mapId, onUpdated) {

    const npc = worldManager.getEntity(npcId, mapId);
    const brain = npcBrains.get(npcId);

    if (!npc || !brain) return "invalid";
	
	// Handle a goal whose route has become unreachable.
    if (brain.goal && brain.goal.status === "unreachable") {

        const goalId = brain.goal.id;

        // Stop the NPC's movement.
        const stopped = worldManager.updateEntity(
            npcId,
            mapId,
            {
                movement: {
                    moving: false
                }
            }
        );

        if (stopped && onUpdated) {
            const updatedNPC = worldManager.getEntity(npcId, mapId);

            if (updatedNPC) {
                onUpdated(updatedNPC);
            }
        }

        // Cancel the unreachable goal and resume any suspended goal.
        const cancelled = cancelGoal(npcId, mapId, goalId);

        if (!cancelled) return "invalid";

        return brain.goal ? "resumed" : "unreachable";
    }
    
    // PRESERVE THE ACTIVE GOAL BEFORE THE EXECUTOR COMPLETES IT.
	const completedGoal = brain.goal;

	const result = npcGoalExecutor.updateNPCGoal(npc, brain);

    if (result === "arrived") {
		// BEGIN INVESTIGATING A SOUND'S LAST KNOWN LOCATION.
		if (completedGoal && completedGoal.sourceSoundId) {

			// Start the investigation activity.
			const started = transitionNPC(
				npcId,
				"start_working"
			);

			if (started) {

				brain.investigation = {
					soundId: completedGoal.sourceSoundId,
					mapId: completedGoal.target.mapId,
					x: completedGoal.target.x,
					y: completedGoal.target.y,
					startedAt: Date.now(),
					duration: 5000
				};

				// Stop the NPC's movement.
				const stopped = worldManager.updateEntity(
					npcId,
					mapId,
					{
						movement: {
							moving: false
						}
					}
				);

				if (stopped && onUpdated) {
					const updatedNPC = worldManager.getEntity(npcId, mapId);

					if (updatedNPC) {
						onUpdated(updatedNPC);
					}
				}

				console.log(`NPC ${npcId} started investigating a sound.`);

				return "investigating";
			}
		}
		
		// BEGIN INVESTIGATING A REPORTED SIGHTING.
		if (
			completedGoal &&
			completedGoal.target?.sightingId
		) {
			const started = transitionNPC(
				npcId,
				"start_working"
			);

			if (started) {

				brain.investigation = {
					sightingId: completedGoal.target.sightingId,
					mapId: completedGoal.target.mapId,
					x: completedGoal.target.x,
					y: completedGoal.target.y,
					startedAt: Date.now(),
					duration: 5000
				};

				const stopped = worldManager.updateEntity(
					npcId,
					mapId,
					{
						movement: {
							moving: false
						}
					}
				);

				if (stopped && onUpdated) {
					const updatedNPC = worldManager.getEntity(npcId, mapId);

					if (updatedNPC) {
						onUpdated(updatedNPC);
					}
				}

				console.log(`NPC ${npcId} started investigating a reported sighting.`);

				return "investigating";
			}
		}
		
		// CHECK WHETHER THE INTENDED VISITOR IS STILL NEARBY.
		if (
			completedGoal &&
			completedGoal.targetEntityId &&
			["elder", "guard"].includes(npc.data?.role) &&
			completedGoal.type === "go_to_location"
		) {
			const target = npcInteraction.findNearbyTarget(
				npc,
				completedGoal.targetEntityId,
				1
			);
	
			if (target) {
				const interaction = npcInteraction.initiateInteraction(
					npc,
					target
				);
	
				if (interaction) {
					if (!brain.awareness.interactions) {
						brain.awareness.interactions = [];
					}
	
					brain.awareness.interactions.push(interaction);

					console.log(
						`NPC ${npcId} initiated an interaction with ${target.name}.`
					);

					transitionNPC(npcId, "arrived");

					
					return "interacting";
				}
			}
		}
		
        // Resume an interrupted goal if one exists.
        if (npcStateMachine.resumeGoal(brain)) {

            console.log(
                `NPC ${npcId} resumed goal:`,
                brain.goal.type
            );

            return "resumed";
        }

        // Reconsider pending decisions now that the NPC is available.
        reconsiderNPCDecisions(npc);

        // Return to the daily routine.
        const role = npc.data.role;

        if (role) {

            const currentTime = worldClock.getTime();

            applyScheduledState(
                npcId,
                role,
                currentTime.hour
            );

        } else {

            transitionNPC(npcId, "arrived");
        }
        
        // PREVENT AN NPC FROM REMAINING IN TRAVELLING WITHOUT A GOAL.
		if (!brain.goal && brain.state === "travelling") {
			transitionNPC(npcId, "arrived");
		}

        // Stop walking only if no new goal was assigned.
        if (!brain.goal) {

            const stopped = worldManager.updateEntity(
                npcId,
                mapId,
                {
                    movement: {
                        moving: false
                    }
                }
            );

            if (stopped && onUpdated) {

                const updatedNPC = worldManager.getEntity(npcId, mapId);

                if (updatedNPC) {
                    onUpdated(updatedNPC);
                }
            }
        }
    }

    return result;
}

// MOVE ONE NPC ONE STEP ALONG ITS STORED PATH
function moveNPCAlongPath(npcId, mapId, onUpdated) {

    const npc = worldManager.getEntity(npcId, mapId);
    const brain = npcBrains.get(npcId);

    if (!npc || !brain || !brain.goal) return false;

    const goal = brain.goal;

    // Get the next coordinate in the route.
    if (!goal.path || goal.pathIndex >= goal.path.length) {
        return false;
    }

    const nextPosition = goal.path[goal.pathIndex];

    // Determine the movement direction.
    const dx = nextPosition.x - npc.x;
    const dy = nextPosition.y - npc.y;

    const direction = {
        "0,-1": "up",
        "0,1": "down",
        "-1,0": "left",
        "1,0": "right"
    }[`${dx},${dy}`];

    if (!direction) return false;

    // Ask the world manager to perform the movement.
    const updated = worldManager.updateEntity(npcId, mapId, {
        x: nextPosition.x,
        y: nextPosition.y,
        movement: {
            moving: true,
            direction
        }
    });

    if (!updated) {

        // The stored route may have become blocked.
        // Recalculate it from the NPC's current position.
        const map = worldManager.getMap(mapId);

        goal.path = pathfinding.findPath(
            map,
            npc.x,
            npc.y,
            goal.target.x,
            goal.target.y
        );

        // Reset route progress after recalculation.
        goal.pathIndex = 0;

        // Mark the goal if no alternative route exists.
        if (!goal.path) {
            goal.status = "unreachable";
        }

        return false;
    }

    // Advance the route only after successful movement.
    goal.pathIndex++;

	// CHECK WHETHER THE NPC HAS MOVED AWAY FROM ACTIVE INTERACTIONS.
	const interactions = npcInteraction.getEntityInteractions(npcId);

	for (const interaction of interactions) {
		if (interaction.status === "active") {
			npcInteraction.validateInteraction(interaction.id);
		}
	}

    const updatedNPC = worldManager.getEntity(npcId, mapId);

    if (updatedNPC && onUpdated) {
        onUpdated(updatedNPC);
    }

    return true;
}


// MOVE ONE NPC ONE STEP ALONG A STORED ROUTE.
function moveNPCAlongRoute(npcId, mapId, onUpdated, routeType) {

	const npc = worldManager.getEntity(npcId, mapId);
	const brain = npcBrains.get(npcId);

	if (!npc || !brain) {
		return false;
	}

	const routeData = brain[routeType];

	if (!routeData?.route) {
		return false;
	}

	const route = routeData.route;

	if (!route.path || route.pathIndex >= route.path.length) {
		return false;
	}

	const nextPosition = route.path[route.pathIndex];

	const dx = nextPosition.x - npc.x;
	const dy = nextPosition.y - npc.y;

	const direction = {
		"0,-1": "up",
		"0,1": "down",
		"-1,0": "left",
		"1,0": "right"
	}[`${dx},${dy}`];

	if (!direction) {
		return false;
	}

	const updated = worldManager.updateEntity(npcId, mapId, {
		x: nextPosition.x,
		y: nextPosition.y,
		movement: {
			moving: true,
			direction
		}
	});

	if (!updated) {
		// DISCARD THE BLOCKED ROUTE.
		routeData.route = null;
		return false;
	}

	route.pathIndex++;

	// VALIDATE ANY ACTIVE INTERACTIONS.
	const interactions = npcInteraction.getEntityInteractions(npcId);

	for (const interaction of interactions) {
		if (interaction.status === "active") {
			npcInteraction.validateInteraction(interaction.id);
		}
	}

	const updatedNPC = worldManager.getEntity(npcId, mapId);

	if (updatedNPC && onUpdated) {
		onUpdated(updatedNPC);
	}

	return true;
}

// RECONSIDER PENDING DECISIONS WHEN AN NPC IS AVAILABLE.
function reconsiderNPCDecisions(npc) {

    if (!npc || npc.type !== "npc") {
        return [];
    }

    const brain = npcBrains.get(npc.id);

    if (!brain || brain.goal) {
        return [];
    }

    // Do not reconsider while another goal is suspended.
    if (brain.suspendedGoals?.length > 0) {
        return [];
    }

    const decisions =
        npcDecisionMaker.reconsiderPendingDecisions(npc, brain);

    for (const decision of decisions) {

        if (
            decision.decision === "delegate" &&
            decision.originalMessage
        ) {
            delegateRequest(npc, decision.originalMessage);
        }
    }

    return decisions;
}


// CONSIDER MAKING AN AMBIENT REMARK ABOUT A VISIBLE ENTITY.
function tryAmbientSpeech(npc) {

	if (!npc || npc.type !== "npc") {
		return false;
	}

	const brain = npcBrains.get(npc.id);

	if (!brain || !brain.awareness) {
		return false;
	}

	if (!onAmbientSpeechCallback) {
		return false;
	}

	const now = Date.now();

	// RESPECT THIS NPC'S INDIVIDUAL SPEECH COOLDOWN.
	const nextSpeechAt = npcSpeechCooldowns.get(npc.id) || 0;

	if (now < nextSpeechAt) {
		return false;
	}

	const awareness = brain.awareness;
	const knownEntities = awareness.knownEntities;
	const spokenAbout = awareness.spokenAboutEntities;

	// ALLOW NEW REMARKS IF AN ENTITY RETURNS TO SIGHT.
	for (const entityId of spokenAbout) {

		const memory = knownEntities.get(entityId);

		if (!memory || !memory.visible) {
			spokenAbout.delete(entityId);
		}
	}

	// FIND ENTITIES THAT HAVE NOT YET PROMPTED A REMARK.
	const candidates = [];

	for (const [entityId, memory] of knownEntities) {

		if (
			memory.visible &&
			!spokenAbout.has(entityId)
		) {
			candidates.push(memory);
		}
	}

	if (candidates.length === 0) {
		return false;
	}

	// CHOOSE ONE OBSERVATION.
	const observed = candidates[
		Math.floor(Math.random() * candidates.length)
	];

	const dialogue = {
		villager: {
			player: [
				"Oh, we have a visitor! brings them here. brings them here. brings them here. brings them here.",
				"Someone's come to see us. brings them here. brings them here. brings them here. brings them here.",
				"I wonder what brings them here. brings them here. brings them here. brings them here. brings them here.",
				"The village has been unusually quiet lately, and I wonder what might be happening beyond the woods."
			],
			npc: [
				`There's ${observed.name} again.`,
				`${observed.name} is nearby.`,
				"Nice to see some familiar faces."
			]
		},

		guard: {
			player: [
				"We have a visitor. I'll keep watch.",
				"Someone's entered the area.",
				"Another visitor. I'll stay alert."
			],
			npc: [
				`${observed.name} is nearby.`,
				"Everything looks calm for now.",
				"I'll keep an eye on things."
			]
		},

		elder: {
			player: [
				"Ah, a visitor. How welcome.",
				"Someone has come to Greenhaven.",
				"It is always good to see new faces."
			],
			npc: [
				`${observed.name} is here too.`,
				"Life in the village goes on.",
				"It is good to see everyone about."
			]
		}
	};

	const roleDialogue = dialogue[npc.data.role];
	const availableLines = roleDialogue?.[observed.type];

	const message = availableLines
		? availableLines[
			Math.floor(Math.random() * availableLines.length)
		]
		: observed.type === "player"
			? "Someone's come by."
			: `${observed.name} is nearby.`;

	// ANNOUNCE THE REMARK.
	const announced = onAmbientSpeechCallback(npc, message);

	if (!announced) {
		return false;
	}

	spokenAbout.add(observed.id);

	// SCHEDULE THIS NPC'S NEXT POSSIBLE REMARK.
	const cooldown = NPC_SPEECH_MIN_INTERVAL +
		Math.random() * (
			NPC_SPEECH_MAX_INTERVAL - NPC_SPEECH_MIN_INTERVAL
		);

	npcSpeechCooldowns.set(
		npc.id,
		now + cooldown
	);

	return true;
}


// SCHEDULE THE NEXT MOVEMENT FOR ONE NPC
function scheduleNPC(npcId, mapId, onUpdated, delay) {
	// REPLACE ANY EXISTING TIMER FOR THIS NPC.
	const existingTimer = npcTimers.get(npcId);

	if (existingTimer) {
		clearTimeout(existingTimer);
		npcTimers.delete(npcId);
	}
    const timer = setTimeout(() => {
		//console.log("NPC TIMER FIRED:", npcId, mapId);
        npcTimers.delete(npcId);

        const npc = worldManager.getEntity(npcId, mapId);

        if (!npc || npc.type !== "npc") {
            return;
        }
		
		// UPDATE THIS NPC'S AWARENESS OF NEARBY ENTITIES.
		npcAwareness.updateAwareness(npcId, mapId);
		
		// CHECK FOR AN ACTIVE PLAYER CONVERSATION.
		const interactions = npcInteraction.getEntityInteractions(npcId);

		const talking = interactions.find(interaction =>
			interaction.npcId === npcId &&
			interaction.status === "active"
		);
		
		if (talking) {
			// REMEMBER THAT THIS NPC IS PAUSED BY A CONVERSATION.
			conversationPausedNPCs.add(npcId);
			
			// CHECK WHETHER THE PLAYER IS STILL WITHIN INTERACTION RANGE.
			const player = worldManager.getEntity(
				talking.targetId,
				talking.mapId
			);
			
			// ALLOW NORMAL NPC BEHAVIOUR TO RESUME IF THE CONVERSATION ENDED.
			if (talking.status !== "active") {
				// DO NOT KEEP THE NPC PAUSED.
				conversationPausedNPCs.delete(npcId);
			} else {
				
			const distance = player
				? Math.abs(npc.x - player.x) + Math.abs(npc.y - player.y)
				: Infinity;

			if (
				!player ||
				player.mapId !== npc.mapId ||
				distance > 1
			) {
				// END THE CONVERSATION WHEN THE PLAYER WALKS AWAY.
				if (npcInteraction.completeInteraction(talking.id)) {

					const brain = npcBrains.get(npcId);

					console.log("NPC CONVERSATION END CHECK:", {
						npcId,
						stateBefore: brain?.state,
						endResult: endNPCConversation(npcId),
						stateAfter: brain?.state
					});

					// NOTIFY THE PLAYER.
					const connection = player?.data?.connection;

					if (connection && connection.readyState === 1) {
						connection.send(JSON.stringify({
							type: "conversation_ended",
							interactionId: talking.id,
							npcId: talking.npcId,
							npcName: talking.npcName,
							reason: "out_of_range",
							message: "You've wandered too far away."
						}));
					}
				}
			}
			
			// CHECK FOR 30 SECONDS OF PLAYER INACTIVITY.
			// CHECK WHETHER THIS NPC HAS RUN OUT OF PATIENCE.
			const lastMessageAt = talking.conversation.lastMessageAt;
			const role = npc.data.role;
			const patience = NPC_CONVERSATION_PATIENCE[role] ?? 30000;

			if (
				player &&
				player.mapId === npc.mapId &&
				distance <= 1 &&
				lastMessageAt &&
				Date.now() - lastMessageAt >= patience
			) {
				// FIND THE PLAYER WHO WAS TALKING TO THIS NPC.
				const player = worldManager.getEntity(
					talking.targetId,
					talking.mapId
				);

				// GENERATE A ROLE-APPROPRIATE FAREWELL.
				const farewell = npcDialogue.generateResponse(
					npc,
					player,
					"goodbye"
				);

				// RECORD THE NPC'S FAREWELL IN THE CONVERSATION.
				if (farewell) {
					npcInteraction.addConversationMessage(
						talking.id,
						npc.id,
						npc.name,
						farewell.text
					);
				}

				// COMPLETE THE CONVERSATION.
				if (npcInteraction.completeInteraction(talking.id)) {
					endNPCConversation(npcId);
					const connection = player?.data?.connection;

					// NOTIFY THE PLAYER THAT THE NPC HAS ENDED THE CONVERSATION.
					if (connection && connection.readyState === 1) {
						connection.send(JSON.stringify({
							type: "conversation_ended",
							interactionId: talking.id,
							npcId: talking.npcId,
							npcName: talking.npcName,
							reason: "patience",
							message: farewell?.text || "I must be going now."
						}));
					}
				}

			// ALLOW NORMAL NPC BEHAVIOUR TO RESUME BELOW.

			
				
				// CANCEL ANY PENDING MOVEMENT STEP.
				stopNPCMovementTimer(npcId);
				
				// STOP THE NPC'S WALKING ANIMATION.
				if (npc.movement?.moving) {

					const stopped = worldManager.updateEntity(
						npcId,
						mapId,
						{
							movement: {
								moving: false
							}
						}
					);

					if (stopped && onUpdated) {
						onUpdated(npc);
					}
				}

				// KEEP THE NPC'S BRAIN ACTIVE WITHOUT MOVING.
				scheduleNPC(
					npcId,
					mapId,
					onUpdated,
					NPC_AI_INTERVAL
				);

				return;
			}
		}
	}
		// RESTORE THE NPC'S DAILY ROUTINE AFTER A CONVERSATION.
		if (
			conversationPausedNPCs.has(npcId) &&
			(!talking || talking.status !== "active")
		) {
			conversationPausedNPCs.delete(npcId);

			const brain = npcBrains.get(npcId);

			// Do not interrupt an existing goal or investigation.
			if (brain && !brain.goal && !brain.investigation) {
				const role = npc.data.role;

				if (role) {
					const currentTime = worldClock.getTime();

					applyScheduledState(
						npcId,
						role,
						currentTime.hour
					);
					
					
				}
			}
			
			// RESTART MOVEMENT AFTER RESTORING THE DAILY ACTIVITY.
			const restoredBrain = npcBrains.get(npcId);

			if (
				restoredBrain &&
				(
					restoredBrain.goal ||
					restoredBrain.state === "wandering"
				)
			) {
				scheduleNPCMovement(npcId, mapId, onUpdated);
			}
		}
		
		// REACT TO NEWLY NOTICED ENTITIES.
		if (processNPCSightings(npcId, mapId)) {

			// START MOVEMENT TOWARDS THE NEW INVESTIGATION GOAL.
			scheduleNPCMovement(npcId, mapId, onUpdated);

			scheduleNPC(npcId, mapId, onUpdated, NPC_AI_INTERVAL);
			return;
		}
		
		// CONSIDER MAKING AN AMBIENT REMARK.
		tryAmbientSpeech(npc);


        // UPDATE ANY ACTIVE SOUND INVESTIGATION.
		if (updateNPCInvestigation(npcId)) {
			scheduleNPC(npcId, mapId, onUpdated, NPC_AI_INTERVAL);
			return;
		}
        // Evaluate this NPC's current goal.
		const goalResult = updateNPCGoal(npcId, mapId, onUpdated);
		
		const brain = npcBrains.get(npcId);

		// Reconsider pending decisions whenever the NPC is available.
		if (goalResult === "no_goal") {

			reconsiderNPCDecisions(npc);

		}
		
		/*
		console.log(
			`NPC ${npcId} goal execution result:`,
			goalResult
		);
		*/
		
		// START MOVEMENT INDEPENDENTLY OF THE AI UPDATE.
		if (
			goalResult === "in_progress" ||
			goalResult === "resumed" ||
			goalResult === "no_goal" ||
			goalResult === "unreachable"
		) {
			scheduleNPCMovement(npcId, mapId, onUpdated);
		}
		
		// TEMPORARY NPC LIFECYCLE DIAGNOSTICS.
		
        // Schedule this NPC's next movement independently.
        scheduleNPC(
            npcId,
            mapId,
            onUpdated,
            NPC_AI_INTERVAL
        );

    }, delay);

    npcTimers.set(npcId, timer);
}

// RECEIVE AND INTERPRET A MESSAGE FOR ONE NPC.
function handleNPCMessage(npcId, mapId, message) {

    const npc = worldManager.getEntity(npcId, mapId);

    if (!npc || npc.type !== "npc") {
        return false;
    }

    // Let this NPC interpret the incoming message.
    const interpretation = npcMessageHandler.handleMessage(
        npc,
        message
    );
	// Retrieve this NPC's private AI brain.
	const brain = npcBrains.get(npc.id);
    
    // REMEMBER REPORTED SIGHTINGS.
	if (message.type === "report_sighting") {
		const remembered = npcSightingMemory.rememberSighting(
			npc,
			message
		);

		if (!remembered) {
			return false;
		}
	}
	
    if (!interpretation) {
        return false;
    }
    
	// Let the NPC decide how to respond.
    const decision = npcDecisionMaker.evaluateMessage(
        npc,
        message,
        interpretation,
        brain
    );

    if (!decision) {
        return false;
    }
    
    // STORE POSTPONED DECISIONS.
    if (decision.decision === "postpone") {

        npcDecisionMaker.addPendingDecision(
            npc,
            message,
            interpretation,
            decision
        );

    }
    
    // EXECUTE ACCEPTED REQUESTS.
    if (decision.decision === "accept") {

        let destination = null;

        if (interpretation.reaction === "protect_village") {
            destination = npc.data.meetingPoint;
        }

        if (interpretation.reaction === "seek_safety") {
            destination = npc.data.safeLocation;
        }
        
		// INVESTIGATE A REPORTED SIGHTING.
		if (interpretation.reaction === "assess_sighting") {

			const sighting = message.data;

			if (
				sighting &&
				typeof sighting.mapId === "string" &&
				Number.isInteger(sighting.x) &&
				Number.isInteger(sighting.y)
			) {
				destination = {
					mapId: sighting.mapId,
					x: sighting.x,
					y: sighting.y
				};
			}
		}
		
		// PRESERVE THE REPORTED SIGHTING'S ID FOR THE INVESTIGATION.
		if (
			interpretation.reaction === "assess_sighting" &&
			message.data
		) {
			destination.sightingId =
				message.data.entityId ?? message.data.entityName;
		}
		
        if (destination) {

            const assigned = assignGoal(npc.id, {
                type: "go_to_location",
                target: destination,
                priority: decision.priority ?? 10
            });

            console.log(
                assigned
                    ? `${npc.name} accepted the request and is moving to the destination.`
                    : `${npc.name} accepted the request but could not receive the goal.`
            );

        } else {

            console.log(
                `${npc.name} accepted the request, but has no destination configured.`
            );

        }

    }
    console.log(`\nNPC ${npc.name} received a message:`);
    console.log("From:", interpretation.senderId);
    console.log("Type:", interpretation.messageType);
    console.log("Reaction:", interpretation.reaction);
    console.log(interpretation.message);

    console.log("Decision:", decision.decision);
    console.log("Reason:", decision.reason);

    return {
        interpretation,
        decision
    };
}

// SUBSCRIBE ONE NPC TO ITS INCOMING MESSAGES.
function subscribeNPCToMessages(npc) {

    if (!npc || npc.type !== "npc") {
        return false;
    }

    // Avoid duplicate subscriptions.
    if (npcMessageListeners.has(npc.id)) {
        return false;
    }

    const listener = (message) => {
        handleNPCMessage(npc.id, npc.mapId, message);
    };

    const subscribed = entityMessageManager.subscribe(
        npc.id,
        listener
    );

    if (!subscribed) {
        return false;
    }

    npcMessageListeners.set(npc.id, listener);

    return true;
}

// HANDLE A SOUND FOR ONE NPC.
function handleNPCSound(npc, sound) {

	if (!npc || npc.type !== "npc" || !sound) {
		return false;
	}

	const brain = npcBrains.get(npc.id);

	if (!brain) {
		return false;
	}

	// Let this NPC interpret the sound.
	const interpretation = npcSoundHandler.interpretSound(
		npc,
		sound
	);

	if (!interpretation) {
		return false;
	}

	// Let this NPC decide how to react.
	const decision = npcDecisionMaker.evaluateSound(
		npc,
		sound,
		interpretation,
		brain
	);

	if (!decision) {
		return false;
	}

	console.log(
		`NPC ${npc.id} sound decision:`,
		decision.decision
	);

	console.log("Reason:", decision.reason);

	// ONLY EXECUTE ACCEPTED DECISIONS.
	if (decision.decision !== "accept") {
		return false;
	}

	// INVESTIGATE THE SOUND.
	if (interpretation.reaction === "investigate") {

		return assignGoal(npc.id, {
			type: "go_to_location",
			target: {
				mapId: sound.mapId,
				x: sound.x,
				y: sound.y
			},
			priority: sound.priority ?? 5,
			sourceSoundId: sound.id
		});
	}

	// REMAIN ALERT WITHOUT MOVING.
	if (interpretation.reaction === "remain_alert") {
		return true;
	}

	return false;
}

// RECEIVE AND DISTRIBUTE WORLD EVENTS
function handleWorldEvent(event) {

    console.log("\nNPC MANAGER RECEIVED WORLD EVENT:");
    console.log("Event:", event.id);
    console.log("Type:", event.type);
    console.log("Map:", event.mapId || "Global");

    // Find NPCs that could be concerned by this event.
    for (const mapId of worldManager.getMapIds()) {

        // Ignore NPCs on other maps for now.
        if (event.mapId && event.mapId !== mapId) {
            continue;
        }

        const entities = worldManager.getMapEntities(mapId);

        for (const entity of entities) {

            if (entity.type !== "npc") {
                continue;
            }

            const brain = npcBrains.get(entity.id);

            if (!brain) {
                continue;
            }

            // Let this individual NPC interpret the event.
			const interpretation = npcEventHandler.handleEvent(
				entity,
				event
			);

			if (!interpretation) {
				continue;
			}

			console.log(
				`NPC ${interpretation.npcName} interpreted event:`,
				interpretation.reaction
			);
			console.log("Detected by:", interpretation.detectedBy);
			console.log(interpretation.message);
			
			// THE ELDER SEEKS HELP WHEN THE VILLAGE IS ATTACKED.
			if (interpretation.reaction === "seek_help") {

				const meetingPoint = entity.data.meetingPoint;

				if (!meetingPoint) {
					console.log(`NPC ${entity.id} has no meeting point.`);
					continue;
				}

				const assigned = assignGoal(entity.id, {
					type: "seek_help",
					target: meetingPoint,
					priority: 10,

					// Remember which world event created this goal.
					sourceEventId: event.id
				});

				if (assigned) {
					console.log(
						`NPC ${entity.id} is seeking help at:`,
						meetingPoint
					);
				} else {
					console.log(
						`NPC ${entity.id} could not accept the seek_help goal.`
					);
				}
			}
        }
    }
}

// HANDLE THE END OF A VILLAGE EMERGENCY
function handleVillageSafe(event) {

    console.log("\nNPC MANAGER RECEIVED WORLD EVENT:");
    console.log("Event:", event.id);
    console.log("Type:", event.type);
    console.log("Map:", event.mapId || "Global");

    // Find NPCs whose goals originated from this attack.
    for (const mapId of worldManager.getMapIds()) {

        if (event.mapId && event.mapId !== mapId) {
            continue;
        }

        const entities = worldManager.getMapEntities(mapId);

        for (const entity of entities) {

            if (entity.type !== "npc") {
                continue;
            }

            const brain = npcBrains.get(entity.id);

            if (!brain || !brain.goal) {
                continue;
            }

            // Only cancel goals linked to the resolved attack.
            if (brain.goal.sourceEventId !== event.sourceEventId) {
                continue;
            }

            console.log(
                `NPC ${entity.id} is responding to the resolved emergency.`
            );

            cancelGoal(
                entity.id,
                mapId,
                brain.goal.id
            );
        }
    }
}

// INITIALIZE ONE NPC'S BRAIN.
function initializeNPCBrain(npc) {

	if (!npc || npc.type !== "npc") {
		return false;
	}

	if (npcBrains.has(npc.id)) {
		return false;
	}

	const brain = npcStateMachine.createBrain("wandering");

	// INITIALIZE PATROL DATA FOR GUARDS.
	if (npc.data?.role === "guard" && npc.data.patrol) {
		brain.patrol = {
			waypoints: npc.data.patrol.waypoints,
			waypointIndex: npc.data.patrol.waypointIndex,
			route: null,
			pauseUntil: null
		};
	}

	npcBrains.set(npc.id, brain);

	return true;
}

// START AUTONOMOUS NPC MOVEMENT
function start(onUpdated, onStateChanged, onAmbientSpeech) {
	onStateChangedCallback = onStateChanged || null;
	onAmbientSpeechCallback = onAmbientSpeech || null;
	stop();
    
    // Subscribe the NPC manager to world events.
	worldEventManager.subscribe("village_under_attack", handleWorldEvent);
	worldEventManager.subscribe("village_safe", handleVillageSafe);
    
    // First, create every NPC's individual brain.
    for (const mapId of worldManager.getMapIds()) {

        const entities = worldManager.getMapEntities(mapId);

        for (const entity of entities) {

            if (entity.type !== "npc") {
                continue;
            }
			initializeNPCBrain(entity);
			
			// Subscribe this NPC to incoming messages.
			subscribeNPCToMessages(entity);
        }
    }

    // Now that all brains exist, activate the world schedules.
    worldClock.onHourChanged(updateRoutines);
    updateRoutines(worldClock.getTime());

    // Finally, start each NPC's independent AI timer.
    for (const mapId of worldManager.getMapIds()) {

        const entities = worldManager.getMapEntities(mapId);

        for (const entity of entities) {

            if (entity.type !== "npc") {
                continue;
            }

            const initialDelay = Math.floor(
                Math.random() * NPC_AI_INTERVAL
            );

            scheduleNPC(
                entity.id,
                mapId,
                onUpdated,
                initialDelay
            );
        }
    }
}

// SEND AN EVENT TO AN NPC'S INDIVIDUAL STATE MACHINE.
function sendEvent(npcId, event) {

	return transitionNPC(npcId, event);
}

// PROCESS NEWLY NOTICED ENTITIES.
function processNPCSightings(npcId, mapId) {

	const brain = npcBrains.get(npcId);
	const npc = worldManager.getEntity(npcId, mapId);
	/*
	console.log(
		"[NPC SIGHTINGS]",
		npcId,
		"brain:", !!brain,
		"npc:", !!npc,
		"investigation:", !!brain?.investigation,
		"goal:", brain?.goal?.type || "none"
	);
	*/
	if (
		!brain ||
		!npc ||
		npc.type !== "npc" ||
		brain.investigation
	) {
		return false;
	}

	const visibleEntities = [];

	for (const [entityId, memory] of brain.awareness.pendingSightings) {

		const entity = worldManager.getEntity(entityId, memory.mapId);

		if (entity && entity.type === "player") {
			visibleEntities.push(entity);
		}
	}

	for (const entity of npcAwareness.getUnreactedVisibleEntities(npcId)) {

		if (!visibleEntities.some(existing => existing.id === entity.id)) {
			visibleEntities.push(entity);
		}
	}
	
	// KEEP SIGHTINGS PENDING WHILE THE NPC HAS AN ACTIVE GOAL.
	
	if (brain.goal) {
		/*
		console.log("[SIGHTING BLOCKED]", {
			npcId: npcId,
			activity: brain.activity,
			state: brain.state,
			goal: brain.goal,
			investigation: brain.investigation
		});
		*/
		return false;
	}
	
	for (const entity of visibleEntities) {

		// IGNORE NPCs AND OTHER ENTITY TYPES FOR NOW.
		if (entity.type !== "player") {
			continue;
		}

		const outcome = {
			npcId: npc.id,
			npcName: npc.name,
			mapId: entity.mapId,
			x: entity.x,
			y: entity.y,
			discoveredEntities: [entity]
		};

		const interpretation =
			npcInvestigationHandler.interpretInvestigation(
				npc,
				outcome
			);

		if (!interpretation) {
			continue;
		}
		
		let decisionPostponed = false;
		
		for (const entry of interpretation.interpretations) {

			const decision = npcDecisionMaker.evaluateInvestigation(
				npc,
				outcome,
				entry,
				brain
			);

			if (!decision) {
				continue;
			}
			
			if (decision.decision === "postpone") {

				decisionPostponed = true;

				brain.awareness.pendingSightings.set(entity.id, {
					entityId: entity.id,
					entityName: entity.name,
					mapId: entity.mapId,
					x: entity.x,
					y: entity.y,
					reaction: entry.reaction,
					message: entry.message
				});
			}
			
			if (!brain.awareness.investigationDecisions) {
				brain.awareness.investigationDecisions = [];
			}

			brain.awareness.investigationDecisions.push(decision);

			if (
				decision.decision === "accept" &&
				executeInvestigationDecision(npc, decision)
			) {
				brain.awareness.pendingSightings.delete(entity.id);

				brain.awareness.reactedEntities.add(entity.id);

				console.log(
					`NPC ${npcId} reacted to newly noticed visitor ${entity.name}:`,
					decision.reaction
				);

				return true;
			}
		}

		// REMEMBER THE ENTITY ONLY IF ITS REACTION WAS NOT POSTPONED.
		if (!decisionPostponed) {
			brain.awareness.reactedEntities.add(entity.id);
			brain.awareness.pendingSightings.delete(entity.id);
		}
	}

	return false;
}

// UPDATE ONE NPC'S INVESTIGATION
function updateNPCInvestigation(npcId) {

	const brain = npcBrains.get(npcId);

	if (!brain || !brain.investigation) {
		return false;
	}

	const investigation = brain.investigation;

	// Wait until the investigation duration has elapsed.
	if (Date.now() - investigation.startedAt < investigation.duration) {
		return false;
	}

	// EXAMINE THE INVESTIGATION LOCATION.
	const npc = worldManager.getEntity(
		npcId,
		investigation.mapId
	);

	const outcome = npcInvestigation.examineLocation(
		npc,
		investigation
	);
	
	// MARK A REPORTED SIGHTING AS INVESTIGATED.
	if (outcome && investigation.sightingId) {

		const memory = npcSightingMemory.markSightingInvestigated(
			npc,
			investigation.sightingId
		);

		if (memory) {
			console.log(
				`NPC ${npcId} marked sighting ${investigation.sightingId} as investigated.`
			);
		}
	}
	
	// INTERPRET THE INVESTIGATION OUTCOME.
	const interpretation = outcome
		? npcInvestigationHandler.interpretInvestigation(npc, outcome)
		: null;
	
	// EVALUATE THE INVESTIGATION INTERPRETATION.
	const decisions = [];

	if (interpretation) {

		for (const entry of interpretation.interpretations) {

			const decision = npcDecisionMaker.evaluateInvestigation(
				npc,
				outcome,
				entry,
				brain
			);

			if (decision) {
				decisions.push(decision);
			}
		}
	}
	
	// STORE THE INVESTIGATION OUTCOME IN PRIVATE NPC MEMORY.
	if (outcome) {
		if (!brain.awareness.investigationResults) {
			brain.awareness.investigationResults = [];
		}

		brain.awareness.investigationResults.push(outcome);
	}
	// STORE THE INTERPRETATION IN PRIVATE NPC MEMORY.
	if (interpretation) {
		if (!brain.awareness.investigationInterpretations) {
			brain.awareness.investigationInterpretations = [];
		}
		brain.awareness.investigationInterpretations.push(interpretation);
	}
	
	// STORE INVESTIGATION DECISIONS IN PRIVATE NPC MEMORY.
	if (decisions.length > 0) {

		if (!brain.awareness.investigationDecisions) {
			brain.awareness.investigationDecisions = [];
		}

		brain.awareness.investigationDecisions.push(...decisions);
	}
	
	// Clear the completed investigation.
	brain.investigation = null;
	
	// EXECUTE AN ACCEPTED INVESTIGATION DECISION.
	for (const decision of decisions) {

		if (decision.decision !== "accept") {
			continue;
		}

		const executed = executeInvestigationDecision(npc, decision);

		if (executed) {
			console.log(
				`NPC ${npcId} is executing investigation decision:`,
				decision.reaction
			);

			return true;
		}
	}
	console.log(`NPC ${npcId} finished investigating.`);
	console.log("Investigation outcome:", outcome);

	// Resume an interrupted goal if one exists.
	if (npcStateMachine.resumeGoal(brain)) {
		// Resume travelling toward the interrupted goal.
		transitionNPC(npcId, "start_travelling");

		console.log(
			`NPC ${npcId} resumed goal:`,
			brain.goal.type
		);

		return true;
	}

	// Otherwise, return to the NPC's daily routine.
	//const npc = worldManager.getEntity(npcId, investigation.mapId);

	if (npc && npc.data.role) {

		const currentTime = worldClock.getTime();

		applyScheduledState(
			npcId,
			npc.data.role,
			currentTime.hour
		);

	} else {

		transitionNPC(npcId, "finish_working");
	}

	return true;
}


// APPLY A SCHEDULED ACTIVITY TO ONE NPC
function applyScheduledState(npcId, role, hour) {

	const brain = npcBrains.get(npcId);

	if (!brain) {
		return false;
	}

	// Do not interrupt an active sound investigation.
	if (brain.investigation) {
		return false;
	}

	const activity = npcRoutines.getScheduledActivity(role, hour, npcId);
	
	if (!activity) {
		return false;
	}

	// Find the NPC in the world.
	let npc = null;

	for (const mapId of worldManager.getMapIds()) {

		npc = worldManager.getEntity(npcId, mapId);

		if (npc) break;
	}

	if (!npc) {
		return false;
	}

	// Do not interrupt unrelated goals.
	if (brain.goal && !brain.goal.routineActivity) {
		return false;
	}

	// The current activity is already underway.
	if (brain.activity === activity) {

		// Restore wandering after an interruption.
		if (activity === "wander" && brain.state === "idle") {
			return transitionNPC(npcId, "start_wandering");
		}

		// Restore resting after an interruption.
		if (activity === "rest" && brain.state === "idle") {
			return transitionNPC(npcId, "start_resting");
		}

		// RESTORE WORK AFTER AN INTERRUPTION.
		if (activity === "work" && brain.state === "idle") {

			const workplace = npc.data.workplace;

			if (!workplace) {
				return false;
			}

			// CHECK WHETHER THE NPC IS ALREADY AT WORK.
			if (
				npc.mapId === workplace.mapId &&
				npc.x === workplace.x &&
				npc.y === workplace.y
			) {
				return transitionNPC(npcId, "start_working");
			}

			// TRAVEL TO THE WORKPLACE AGAIN.
			return assignGoal(npcId, {
				type: "go_to_location",
				target: {
					mapId: workplace.mapId,
					x: workplace.x,
					y: workplace.y
				},
				routineActivity: "work",
				priority: 1
			});
		}

		// THE NPC HAS COMPLETED ITS JOURNEY TO WORK.
		if (
			activity === "work" &&
			brain.state === "travelling" &&
			!brain.goal
		) {
			return transitionNPC(npcId, "start_working");
		}
		
		// RESTORE PATROLLING AFTER AN INTERRUPTION.
		if (
			activity === "patrol" &&
			(brain.state === "idle" || brain.state === "resting")
		) {

			// WAKE UP FIRST IF THE GUARD IS STILL RESTING.
			if (brain.state === "resting") {
				transitionNPC(npcId, "wake_up");
			}

			return transitionNPC(npcId, "start_wandering");
		}
		
		return false;
	}
	
	// CANCEL ANY PENDING MOVEMENT.
	stopNPCMovementTimer(npcId);

	// CLEAR OLD WANDERING DATA.
	brain.wander.route = null;
	brain.wander.pauseUntil = null;

	// CLEAR ANY PREVIOUS PATROL ROUTE.
	if (brain.patrol) {
		brain.patrol.route = null;
		brain.patrol.pauseUntil = null;
	}
	

	// Clear an existing routine goal without resuming
	// any suspended goals.
	if (brain.goal && brain.goal.routineActivity) {

		npcStateMachine.clearGoal(brain);

		worldManager.updateEntity(
			npcId,
			npc.mapId,
			{
				movement: {
					moving: false
				}
			}
		);
	}

	// Return to idle before starting another activity.
	if (brain.state === "wandering") {
		transitionNPC(npcId, "stop", false);
	}
	else if (brain.state === "working") {
		transitionNPC(npcId, "finish_working", false);
	}
	else if (brain.state === "resting") {
		transitionNPC(npcId, "wake_up", false);
	}
	else if (brain.state === "travelling") {
		transitionNPC(npcId, "arrived", false);
	}

	// WANDERING
	if (activity === "wander") {

		const started = transitionNPC(
			npcId,
			"start_wandering"
		);

		if (started) {
			brain.activity = activity;
		}

		return started;
	}

	// PATROLLING
	if (activity === "patrol") {

		const started = transitionNPC(
			npcId,
			"start_wandering"
		);

		if (started) {
			brain.activity = activity;
		}

		return started;
	}

	// RESTING
	if (activity === "rest") {

		const started = transitionNPC(
			npcId,
			"start_resting"
		);

		if (started) {
			brain.activity = activity;
		}

		return started;
	}

	// WORKING
	if (activity === "work") {

		const workplace = npc.data.workplace;

		if (!workplace) {
			return false;
		}

		// Already at the workplace.
		if (
			npc.mapId === workplace.mapId &&
			npc.x === workplace.x &&
			npc.y === workplace.y
		) {

			const started = transitionNPC(
				npcId,
				"start_working"
			);

			if (started) {
				brain.activity = activity;
			}

			return started;
		}

		// Travel to the workplace.
		const assigned = assignGoal(npcId, {
			type: "go_to_location",
			target: {
				mapId: workplace.mapId,
				x: workplace.x,
				y: workplace.y
			},
			routineActivity: activity,
			priority: 1
		});

		if (assigned) {
			brain.activity = activity;
		}

		return assigned;
	}

	return false;
}

// UPDATE NPC ROUTINES WHEN THE WORLD HOUR CHANGES
function updateRoutines(time) {

    for (const mapId of worldManager.getMapIds()) {

        const entities = worldManager.getMapEntities(mapId);

        for (const entity of entities) {

            if (entity.type !== "npc") {
                continue;
            }

            const role = entity.data.role;

            if (!role) {
                continue;
            }

            // DO NOT CHANGE THE ROUTINE DURING A CONVERSATION.
            const interactions = npcInteraction.getEntityInteractions(entity.id);

           
			const talking = interactions.some(interaction =>
				interaction.npcId === entity.id &&
				interaction.status === "active"
			);


            if (talking) {
                continue;
            }

            applyScheduledState(
                entity.id,
                role,
                time.hour
            );
        }
    }
}


// STOP ALL NPC TIMERS
function stop() {
    // Unsubscribe every NPC from incoming messages.
	for (const [npcId, listener] of npcMessageListeners) {

		entityMessageManager.unsubscribe(npcId, listener);

	}

	npcMessageListeners.clear();
    
    // Unsubscribe from world events.
    worldEventManager.unsubscribe(
        "village_under_attack",
        handleWorldEvent
    );
    worldEventManager.unsubscribe(
		"village_safe",
		handleVillageSafe
	);

    // Stop all NPC movement timers.
    for (const timer of npcTimers.values()) {
        clearTimeout(timer);
    }

    npcTimers.clear();
    
    // CLEAR ALL NPC MOVEMENT TIMERS.
	for (const timer of npcMovementTimers.values()) {
		clearTimeout(timer);
	}

	npcMovementTimers.clear();
	
	// CLEAR AMBIENT SPEECH COOLDOWNS.
	npcSpeechCooldowns.clear();
}

// RESET NPC REACTION STATE FOR A DISCONNECTED ENTITY.
function forgetEntity(entityId) {

	for (const brain of npcBrains.values()) {

		if (!brain.awareness) {
			continue;
		}

		brain.awareness.reactedEntities?.delete(entityId);
		brain.awareness.pendingSightings?.delete(entityId);
	}
}

// REMOVE ONE NPC AND CLEAN UP ITS RESOURCES.
function removeNPC(npcId, mapId) {

	const npc = worldManager.getEntity(npcId, mapId);

	// VALIDATE THE NPC.
	if (!npc || npc.type !== "npc") {
		return false;
	}

	// REMOVE THE NPC FROM THE WORLD.
	const removed = worldManager.removeEntity(npcId, mapId);

	if (!removed) {
		return false;
	}

	// CANCEL THE NPC'S MOVEMENT TIMER.
	const timer = npcTimers.get(npcId);

	if (timer) {
		clearTimeout(timer);
		npcTimers.delete(npcId);
	}

	// STOP THIS NPC'S MOVEMENT TIMER.
	stopNPCMovementTimer(npcId);


	// UNSUBSCRIBE THE NPC FROM INCOMING MESSAGES.
	const listener = npcMessageListeners.get(npcId);

	if (listener) {
		entityMessageManager.unsubscribe(npcId, listener);
		npcMessageListeners.delete(npcId);
	}

	// CANCEL ALL ACTIVE INTERACTIONS INVOLVING THIS NPC.
	cancelEntityInteractions(npcId);

	// REMOVE THE NPC'S PRIVATE AI BRAIN.
	npcBrains.delete(npcId);
	
	// REMOVE THIS NPC'S SPEECH COOLDOWN.
	npcSpeechCooldowns.delete(npcId);
	
	console.log(`NPC ${npcId} was removed from the world.`);

	return true;
}


function getBrain(npcId) {
    return npcBrains.get(npcId) || null;
}

// GET THE PUBLIC AI STATE OF ONE NPC.
function getPublicState(npcId) {

	const brain = npcBrains.get(npcId);

	if (!brain) return null;

	// REPORT PATROLLING INSTEAD OF WANDERING FOR GUARDS.
	if (
		brain.activity === "patrol" &&
		brain.state === "wandering"
	) {
		return "patrolling";
	}

	return brain.state;
}

// COMPLETE ONE NPC INTERACTION.
function completeNPCInteraction(interactionId) {

	const interaction = npcInteraction.getInteraction(interactionId);

	if (!interaction || interaction.status !== "active") {
		return false;
	}

	return npcInteraction.completeInteraction(interactionId);
}

// CANCEL ONE NPC INTERACTION.
function cancelNPCInteraction(interactionId) {

	const interaction = npcInteraction.getInteraction(interactionId);

	if (!interaction || interaction.status !== "active") {
		return false;
	}

	const cancelled = npcInteraction.cancelInteraction(interactionId);

	if (cancelled) {
		endNPCConversation(interaction.npcId);
	}

	return cancelled;
}

// CANCEL ALL INTERACTIONS INVOLVING ONE ENTITY.
function cancelEntityInteractions(entityId) {

	return npcInteraction.cancelEntityInteractions(entityId);
}


// START AN NPC CONVERSATION.
function startNPCConversation(npcId) {

	const brain = npcBrains.get(npcId);

	if (!brain || brain.state === "talking") {
		return false;
	}

	brain.previousState = brain.state;

	return transitionNPC(npcId, "start_talking");
}

// END AN NPC CONVERSATION.
function endNPCConversation(npcId) {

	const brain = npcBrains.get(npcId);

	if (!brain || brain.state !== "talking") {
		return false;
	}

	// DISCARD THE PREVIOUS STATE.
	brain.previousState = null;

	// RETURN TO IDLE.
	return transitionNPC(npcId, "stop_talking");
}


module.exports = {
	start,
	stop,
    sendEvent,
    applyScheduledState,
    assignGoal,
    updateNPCGoal,
    cancelGoal,
    getBrain,
    getPublicState,
    moveNPCAlongPath,
    scheduleNPC,
    handleNPCSound,
    initializeNPCBrain,
    updateNPCInvestigation,
    executeInvestigationDecision,
    completeNPCInteraction,
	cancelNPCInteraction,
	cancelEntityInteractions,
	removeNPC,
	forgetEntity,
	startNPCConversation,
	endNPCConversation
};
