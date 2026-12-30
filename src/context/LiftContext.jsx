import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import {
  LANDINGS_ASCENDING,
  MAX_PERSONS,
  MAX_WEIGHT_KG,
  AVG_PERSON_WEIGHT_KG,
  getLanding,
  getLandingDistance,
  computeSequentialStops,
} from '../data/liftConfig';
import { playChime, speakAnnouncement } from '../utils/audioFeedback';

const LiftContext = createContext(null);

export function LiftProvider({ children }) {
  // 'hall' (outside lift) | 'car' (inside lift)
  const [viewMode, setViewMode] = useState('hall');

  // Where the passenger is standing when in Hall Panel
  const [userLanding, setUserLanding] = useState('G');

  // Elevator physical telemetry
  const [currentFloor, setCurrentFloor] = useState('4');
  const [liftDirection, setLiftDirection] = useState('IDLE'); // 'UP' | 'DOWN' | 'IDLE'
  const [preferredDirection, setPreferredDirection] = useState('IDLE'); // 'UP' | 'DOWN' | 'IDLE'
  const [doorStatus, setDoorStatus] = useState('Closed'); // 'Closed' | 'Opening' | 'Open' | 'Closing'
  const [liftPhase, setLiftPhase] = useState('Ready'); // 'Ready' | 'Called' | 'Here' | 'Idle' | 'Queued' | 'Moving' | 'Arrived' | 'OutOfService'

  // Hall call active state
  const [hallCallDir, setHallCallDir] = useState(null); // null | 'UP' | 'DOWN'
  const [etaSeconds, setEtaSeconds] = useState(0);

  // In-car floor queue (stored in raw selection, ordered dynamically via computeSequentialStops)
  const [selectedFloors, setSelectedFloors] = useState([]);
  const [autoDepartCountdown, setAutoDepartCountdown] = useState(0);

  // Load & capacity
  const [passengerCount, setPassengerCount] = useState(4);
  const currentWeight = Math.round(passengerCount * AVG_PERSON_WEIGHT_KG);
  const loadPercentage = Math.round((passengerCount / MAX_PERSONS) * 100);
  const isOverloaded = passengerCount > MAX_PERSONS || currentWeight > MAX_WEIGHT_KG;

  // Safety & Accessibility
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alarmActive, setAlarmActive] = useState(false);
  const [emergencyState, setEmergencyState] = useState('idle'); // 'idle' | 'connecting' | 'connected'
  const [emergencySeconds, setEmergencySeconds] = useState(0);
  const [outOfService, setOutOfService] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState(null);

  // Refs for clean timers
  const motionRef = useRef(null);
  const doorRef = useRef(null);
  const departRef = useRef(null);
  const emergencyRef = useRef(null);
  const stateRef = useRef({});

  // Ordered sequential stops using collective SCAN
  const orderedStops = computeSequentialStops(currentFloor, preferredDirection, selectedFloors);

  stateRef.current = {
    currentFloor,
    userLanding,
    doorStatus,
    liftPhase,
    preferredDirection,
    selectedFloors,
    orderedStops,
    isOverloaded,
    voiceEnabled,
    soundEnabled,
    outOfService,
    viewMode,
  };

  const clearAllMotion = useCallback(() => {
    if (motionRef.current) {
      clearInterval(motionRef.current);
      clearTimeout(motionRef.current);
      motionRef.current = null;
    }
  }, []);

  const clearDoorTimer = useCallback(() => {
    if (doorRef.current) {
      clearTimeout(doorRef.current);
      doorRef.current = null;
    }
  }, []);

  const clearDepartTimer = useCallback(() => {
    if (departRef.current) {
      clearInterval(departRef.current);
      clearTimeout(departRef.current);
      departRef.current = null;
    }
    setAutoDepartCountdown(0);
  }, []);

  const announce = useCallback((text) => {
    if (stateRef.current.voiceEnabled) {
      speakAnnouncement(text, true, 'en');
    }
  }, []);

  // Begin moving sequentially through orderedStops (Collective SCAN!)
  const startCarJourney = useCallback(() => {
    clearDepartTimer();
    clearAllMotion();
    clearDoorTimer();

    if (stateRef.current.isOverloaded) {
      playChime('warning', stateRef.current.soundEnabled);
      setDoorStatus('Open');
      announce('Lift overloaded. Please reduce load.');
      return;
    }

    if (stateRef.current.outOfService) {
      playChime('warning', stateRef.current.soundEnabled);
      return;
    }

    const stopsAtStart = computeSequentialStops(
      stateRef.current.currentFloor,
      stateRef.current.preferredDirection,
      stateRef.current.selectedFloors
    );

    if (stopsAtStart.length === 0) {
      setLiftDirection('IDLE');
      setLiftPhase('Idle');
      return;
    }

    const beginSteps = () => {
      setDoorStatus('Closed');
      setLiftPhase('Moving');

      let pauseTicks = 0;

      motionRef.current = setInterval(() => {
        if (stateRef.current.outOfService || stateRef.current.isOverloaded) {
          clearAllMotion();
          setLiftDirection('IDLE');
          return;
        }

        if (pauseTicks > 0) {
          pauseTicks -= 1;
          if (pauseTicks === 1) {
            setDoorStatus('Closing');
            playChime('door', stateRef.current.soundEnabled);
          } else if (pauseTicks === 0) {
            setDoorStatus('Closed');
            // Check remaining stops
            const nextQueue = computeSequentialStops(
              stateRef.current.currentFloor,
              stateRef.current.preferredDirection,
              stateRef.current.selectedFloors
            );
            if (nextQueue.length === 0) {
              clearAllMotion();
              setLiftDirection('IDLE');
              setLiftPhase('Arrived');
              // Open doors at final destination for exit
              setDoorStatus('Opening');
              doorRef.current = setTimeout(() => {
                setDoorStatus('Open');
                setLiftPhase('Idle');
              }, 500);
            } else {
              setLiftPhase('Moving');
            }
          }
          return;
        }

        const currFloorCode = stateRef.current.currentFloor;
        const currIdx = getLanding(currFloorCode).index;
        const activeQueue = computeSequentialStops(
          currFloorCode,
          stateRef.current.preferredDirection,
          stateRef.current.selectedFloors
        );

        if (activeQueue.length === 0) {
          clearAllMotion();
          setLiftDirection('IDLE');
          setLiftPhase('Idle');
          return;
        }

        const nextTargetCode = activeQueue[0];
        const nextTargetIdx = getLanding(nextTargetCode).index;
        const stepDir = nextTargetIdx > currIdx ? 1 : -1;
        const dirLabel = stepDir > 0 ? 'UP' : 'DOWN';

        setLiftDirection(dirLabel);
        setPreferredDirection(dirLabel);

        const nextLanding = LANDINGS_ASCENDING[currIdx + stepDir];
        if (!nextLanding) {
          clearAllMotion();
          return;
        }

        setCurrentFloor(nextLanding.code);

        // Did we arrive at a queued floor?
        if (stateRef.current.selectedFloors.includes(nextLanding.code)) {
          playChime('arrive', stateRef.current.soundEnabled);
          const remainingAfterThis = stateRef.current.selectedFloors.filter(
            (f) => f !== nextLanding.code
          );
          setSelectedFloors(remainingAfterThis);
          setLiftPhase('Arrived');
          setDoorStatus('Opening');
          announce(`Arrived at floor ${nextLanding.code}. Doors opening.`);

          doorRef.current = setTimeout(() => {
            setDoorStatus('Open');
          }, 400);

          if (remainingAfterThis.length === 0) {
            // Final destination reached!
            clearAllMotion();
            setLiftDirection('IDLE');
            setPreferredDirection('IDLE');
          } else {
            // Pause briefly for passengers to exit/enter at intermediate stop, then continue
            pauseTicks = 4;
          }
        }
      }, 950);
    };

    if (stateRef.current.doorStatus !== 'Closed') {
      setDoorStatus('Closing');
      setLiftPhase('Closing');
      playChime('door', stateRef.current.soundEnabled);
      doorRef.current = setTimeout(() => {
        beginSteps();
      }, 750);
    } else {
      beginSteps();
    }
  }, [clearDepartTimer, clearAllMotion, clearDoorTimer, announce]);

  // Schedule automatic departure 5s after last floor tap so users can comfortably select multiple floors
  const scheduleAutoDepart = useCallback(
    (floorsList) => {
      clearDepartTimer();
      if (!floorsList || floorsList.length === 0) return;
      if (motionRef.current || stateRef.current.liftPhase === 'Moving' || stateRef.current.isOverloaded) return;

      let sec = 5;
      setAutoDepartCountdown(sec);
      departRef.current = setInterval(() => {
        sec -= 1;
        setAutoDepartCountdown(Math.max(0, sec));
        if (sec <= 0) {
          clearDepartTimer();
          startCarJourney();
        }
      }, 1000);
    },
    [clearDepartTimer, startCarJourney]
  );

  // HALL PANEL: User presses UP or DOWN outside the lift
  const callLiftFromHall = useCallback(
    (direction) => {
      if (outOfService) {
        playChime('warning', soundEnabled);
        return;
      }
      clearAllMotion();
      clearDoorTimer();
      clearDepartTimer();

      setHallCallDir(direction);
      setPreferredDirection(direction);
      setLiftPhase('Called');
      playChime('confirm', soundEnabled);

      const targetFloor = userLanding;
      const dist = getLandingDistance(currentFloor, targetFloor);

      if (dist === 0) {
        // Lift is already at the user's landing! Open doors right away & enter car
        setEtaSeconds(0);
        setLiftDirection('IDLE');
        setLiftPhase('Here');
        setDoorStatus('Opening');
        playChime('arrive', soundEnabled);
        announce(`Lift is here at floor ${targetFloor}. Doors opening.`);
        doorRef.current = setTimeout(() => {
          setDoorStatus('Open');
          setTimeout(() => {
            setHallCallDir(null);
            setLiftPhase('Idle');
            setViewMode('car');
          }, 850);
        }, 500);
        return;
      }

      // Close doors if open, then travel to user's landing floor
      setDoorStatus('Closed');
      setEtaSeconds(Math.max(1, dist));
      announce(`Lift called going ${direction.toLowerCase()}. Arriving in ${dist} seconds.`);

      let simIdx = getLanding(currentFloor).index;
      const targetIdx = getLanding(targetFloor).index;
      const moveDir = targetIdx > simIdx ? 'UP' : 'DOWN';
      setLiftDirection(moveDir);

      motionRef.current = setInterval(() => {
        simIdx += targetIdx > simIdx ? 1 : -1;
        const nextFloor = LANDINGS_ASCENDING[simIdx];
        if (!nextFloor) {
          clearAllMotion();
          return;
        }
        setCurrentFloor(nextFloor.code);
        const rem = Math.abs(targetIdx - simIdx);
        setEtaSeconds(rem);

        if (nextFloor.code === targetFloor) {
          clearAllMotion();
          setLiftDirection('IDLE');
          setLiftPhase('Here');
          setDoorStatus('Opening');
          playChime('arrive', stateRef.current.soundEnabled);
          announce(`Lift arrived at floor ${targetFloor}. Doors opening. Please step inside.`);

          doorRef.current = setTimeout(() => {
            setDoorStatus('Open');
            setTimeout(() => {
              setHallCallDir(null);
              setLiftPhase('Idle');
              setViewMode('car');
            }, 900);
          }, 550);
        }
      }, 700);
    },
    [
      outOfService,
      soundEnabled,
      clearAllMotion,
      clearDoorTimer,
      clearDepartTimer,
      userLanding,
      currentFloor,
      announce,
    ]
  );

  // IN-CAR PANEL: Toggle floor button (multi-floor selection)
  const toggleFloor = useCallback(
    (code) => {
      if (isOverloaded || outOfService) {
        playChime('warning', soundEnabled);
        return;
      }
      if (code === currentFloor) {
        playChime('warning', soundEnabled);
        setStatusFeedback(`Already on Floor ${code}`);
        setTimeout(() => setStatusFeedback(null), 1800);
        return;
      }

      playChime('select', soundEnabled);

      const prev = stateRef.current.selectedFloors;
      const exists = prev.includes(code);
      const next = exists ? prev.filter((f) => f !== code) : [...prev, code];
      setSelectedFloors(next);

      // If doors were in the middle of closing before departure, reopen & reset timer
      if (stateRef.current.liftPhase === 'Closing' && !motionRef.current) {
        clearDoorTimer();
        setDoorStatus('Open');
      }

      // Only schedule auto-departure if not already running a motion cycle
      if (!motionRef.current && stateRef.current.liftPhase !== 'Moving') {
        if (next.length > 0) {
          setLiftPhase('Queued');
          scheduleAutoDepart(next);
        } else {
          clearDepartTimer();
          setLiftPhase('Idle');
        }
      }
    },
    [isOverloaded, outOfService, soundEnabled, currentFloor, clearDoorTimer, scheduleAutoDepart, clearDepartTimer]
  );

  // Door controls
  const openDoor = useCallback(() => {
    if (liftPhase === 'Moving') {
      playChime('warning', soundEnabled);
      setStatusFeedback('Safety Lock: Doors cannot open while moving');
      setTimeout(() => setStatusFeedback(null), 2200);
      return;
    }
    // If paused at an intermediate stop, hold the trip so doors stay open until timer/Door Close
    if (motionRef.current) {
      clearAllMotion();
      setLiftDirection('IDLE');
    }
    clearDepartTimer();
    clearDoorTimer();
    playChime('door', soundEnabled);
    setDoorStatus('Opening');
    doorRef.current = setTimeout(() => {
      setDoorStatus('Open');
      announce('Doors open.');
      if (stateRef.current.selectedFloors.length > 0 && !stateRef.current.isOverloaded) {
        scheduleAutoDepart(stateRef.current.selectedFloors);
      }
    }, 450);
  }, [liftPhase, soundEnabled, clearAllMotion, clearDepartTimer, clearDoorTimer, announce, scheduleAutoDepart]);

  const closeDoor = useCallback(() => {
    if (isOverloaded) {
      playChime('warning', soundEnabled);
      announce('Cannot close doors. Lift overloaded.');
      return;
    }
    if (liftPhase === 'Moving' || doorStatus === 'Closed') return;

    clearAllMotion();
    clearDepartTimer();
    clearDoorTimer();
    playChime('door', soundEnabled);
    setDoorStatus('Closing');
    doorRef.current = setTimeout(() => {
      setDoorStatus('Closed');
      if (stateRef.current.selectedFloors.length > 0) {
        startCarJourney();
      }
    }, 450);
  }, [isOverloaded, liftPhase, doorStatus, soundEnabled, clearAllMotion, clearDepartTimer, clearDoorTimer, announce, startCarJourney]);

  // Passenger Load controls (simulate boarding / exiting)
  const adjustPassengers = useCallback(
    (delta) => {
      const prev = passengerCount;
      const next = Math.max(1, Math.min(10, prev + delta));
      if (next === prev) return;
      setPassengerCount(next);

      const overloaded = next > MAX_PERSONS;
      if (overloaded) {
        clearDepartTimer();
        clearAllMotion();
        setLiftDirection('IDLE');
        setDoorStatus('Open');
        playChime('warning', soundEnabled);
        announce('Lift overloaded. Please reduce load.');
      } else if (prev > MAX_PERSONS && next <= MAX_PERSONS) {
        playChime('confirm', soundEnabled);
        announce('Load safe. Ready to depart.');
        if (stateRef.current.selectedFloors.length > 0) {
          scheduleAutoDepart(stateRef.current.selectedFloors);
        }
      } else {
        playChime('select', soundEnabled);
      }
    },
    [passengerCount, clearDepartTimer, clearAllMotion, soundEnabled, announce, scheduleAutoDepart]
  );

  const reduceOverload = useCallback(() => {
    setPassengerCount(7);
    playChime('confirm', soundEnabled);
    announce('Load reduced to safe capacity.');
    if (stateRef.current.selectedFloors.length > 0) {
      scheduleAutoDepart(stateRef.current.selectedFloors);
    }
  }, [soundEnabled, announce, scheduleAutoDepart]);

  // Step out of car back to Hall Panel at the current floor!
  const stepOutToHall = useCallback(() => {
    if (doorStatus !== 'Open') {
      setStatusFeedback('Open doors first to exit to landing');
      setTimeout(() => setStatusFeedback(null), 2000);
      return;
    }
    clearDepartTimer();
    setUserLanding(currentFloor);
    setViewMode('hall');
    setLiftPhase('Ready');
    setHallCallDir(null);
  }, [doorStatus, clearDepartTimer, currentFloor]);

  // Alarm & Emergency Call (Hold 2s)
  const toggleAlarm = useCallback(() => {
    setAlarmActive((prev) => {
      const next = !prev;
      if (next) {
        playChime('emergency', soundEnabled);
        announce('Local lift alarm activated.');
      } else {
        playChime('select', soundEnabled);
      }
      return next;
    });
  }, [soundEnabled, announce]);

  const triggerEmergencyCall = useCallback(() => {
    if (emergencyState !== 'idle') return;
    clearAllMotion();
    clearDepartTimer();
    setLiftDirection('IDLE');
    setEmergencyState('connecting');
    setEmergencySeconds(0);
    playChime('emergency', soundEnabled);
    announce('Connecting to building emergency desk.');

    setTimeout(() => {
      setEmergencyState('connected');
      announce('Connected to building security. Assistance is on the way.');
      emergencyRef.current = setInterval(() => {
        setEmergencySeconds((s) => s + 1);
      }, 1000);
    }, 1600);
  }, [emergencyState, clearAllMotion, clearDepartTimer, soundEnabled, announce]);

  const endEmergencyCall = useCallback(() => {
    if (emergencyRef.current) {
      clearInterval(emergencyRef.current);
      emergencyRef.current = null;
    }
    setEmergencyState('idle');
    setEmergencySeconds(0);
    playChime('confirm', soundEnabled);
  }, [soundEnabled]);

  const toggleOutOfService = useCallback(() => {
    clearAllMotion();
    clearDepartTimer();
    setOutOfService((prev) => {
      const next = !prev;
      if (next) {
        setLiftDirection('IDLE');
        setSelectedFloors([]);
        setLiftPhase('OutOfService');
        announce('Lift out of service.');
      } else {
        setLiftPhase('Idle');
        announce('Lift back in service.');
      }
      return next;
    });
  }, [clearAllMotion, clearDepartTimer, announce]);

  useEffect(() => {
    return () => {
      clearAllMotion();
      clearDoorTimer();
      clearDepartTimer();
      if (emergencyRef.current) clearInterval(emergencyRef.current);
    };
  }, [clearAllMotion, clearDoorTimer, clearDepartTimer]);

  return (
    <LiftContext.Provider
      value={{
        viewMode,
        setViewMode,
        userLanding,
        setUserLanding,
        currentFloor,
        liftDirection,
        preferredDirection,
        doorStatus,
        liftPhase,
        hallCallDir,
        etaSeconds,
        selectedFloors,
        orderedStops,
        autoDepartCountdown,
        passengerCount,
        currentWeight,
        loadPercentage,
        isOverloaded,
        voiceEnabled,
        setVoiceEnabled,
        soundEnabled,
        setSoundEnabled,
        alarmActive,
        emergencyState,
        emergencySeconds,
        outOfService,
        statusFeedback,
        callLiftFromHall,
        toggleFloor,
        openDoor,
        closeDoor,
        adjustPassengers,
        reduceOverload,
        stepOutToHall,
        toggleAlarm,
        triggerEmergencyCall,
        endEmergencyCall,
        toggleOutOfService,
      }}
    >
      {children}
    </LiftContext.Provider>
  );
}

export function useLift() {
  const ctx = useContext(LiftContext);
  if (!ctx) throw new Error('useLift must be used within LiftProvider');
  return ctx;
}
