import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Minus,
  Check,
  Lock,
  Bell,
  Phone,
  AlertTriangle,
  Plus,
  LogOut,
  Wrench,
} from 'lucide-react';
import { useLift } from '../context/LiftContext';
import {
  KEYPAD_ROWS,
  MAX_PERSONS,
  MAX_WEIGHT_KG,
  getLanding,
} from '../data/liftConfig';
import {
  BrailleDots,
  LiftDoorsEmblem,
  DoorOpenGlyph,
  DoorCloseGlyph,
  VoiceWaveGlyph,
} from '../components/AtriumIcons';

export default function CarPanel() {
  const {
    currentFloor,
    liftDirection,
    doorStatus,
    liftPhase,
    selectedFloors,
    orderedStops,
    autoDepartCountdown,
    passengerCount,
    loadPercentage,
    isOverloaded,
    voiceEnabled,
    setVoiceEnabled,
    alarmActive,
    emergencyState,
    emergencySeconds,
    outOfService,
    statusFeedback,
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
  } = useLift();

  // 2-second hold progress for Emergency Call
  const [holdProgress, setHoldProgress] = useState(0);
  const holdIntervalRef = useRef(null);

  const startEmergencyHold = () => {
    if (emergencyState !== 'idle') return;
    if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
    const start = Date.now();
    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / 2000) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
        setHoldProgress(0);
        triggerEmergencyCall();
      }
    }, 40);
  };

  const cancelEmergencyHold = () => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
    };
  }, []);

  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (holdProgress / 100) * ringCircumference;

  let bannerTitle = 'Ready to ride';
  let bannerSub = 'Tap each floor you want to stop at.';
  let bannerRightTop = null;
  let bannerRightBottom = null;
  let bannerDanger = false;

  if (outOfService) {
    bannerTitle = 'Lift out of service';
    bannerSub = 'Temporarily paused for maintenance check.';
    bannerDanger = true;
  } else if (emergencyState === 'connecting') {
    bannerTitle = 'Connecting emergency call...';
    bannerSub = 'Contacting Building Security Desk.';
    bannerDanger = true;
  } else if (emergencyState === 'connected') {
    const mins = String(Math.floor(emergencySeconds / 60)).padStart(2, '0');
    const secs = String(emergencySeconds % 60).padStart(2, '0');
    bannerTitle = 'Emergency Desk Connected';
    bannerSub = 'Two-way intercom active. Help is on the way.';
    bannerRightTop = 'LIVE CALL';
    bannerRightBottom = `${mins}:${secs}`;
    bannerDanger = true;
  } else if (alarmActive) {
    bannerTitle = 'Local alarm sounding';
    bannerSub = 'Tap Alarm below to silence once safe.';
    bannerDanger = true;
  } else if (isOverloaded) {
    bannerTitle = 'Lift overloaded - please reduce load';
    bannerSub = 'Doors stay open. The lift cannot move at 100% or above.';
    bannerDanger = true;
  } else if (statusFeedback) {
    bannerTitle = statusFeedback;
    bannerSub = 'Safety & floor validation active.';
  } else if (liftPhase === 'Moving') {
    bannerTitle = `Moving ${liftDirection === 'UP' ? 'up' : 'down'} · Next: Floor ${orderedStops[0] || currentFloor}`;
    bannerSub =
      orderedStops.length > 1
        ? `Sequential stops: ${orderedStops.join(' → ')}`
        : `Proceeding directly to Floor ${orderedStops[0] || currentFloor}`;
    bannerRightTop = 'ACTIVE TRIP';
    bannerRightBottom = `${orderedStops.length} stop${orderedStops.length === 1 ? '' : 's'}`;
  } else if (liftPhase === 'Arrived') {
    bannerTitle = `Arrived at Floor ${currentFloor}`;
    bannerSub =
      orderedStops.length > 0
        ? `Doors opening · Next stop: ${orderedStops.join(' → ')}`
        : 'Doors opening. Have a pleasant day.';
  } else if (orderedStops.length > 0) {
    bannerTitle = `Stops queued: ${orderedStops.join(' → ')}`;
    bannerSub = 'Tap more floors to queue, or Door Close to depart now.';
    bannerRightTop = 'DEPARTURE';
    bannerRightBottom = autoDepartCountdown > 0 ? `Auto (${autoDepartCountdown}s)` : 'Automatic';
  }

  return (
    <div className="w-full max-w-[540px] min-h-screen sm:min-h-0 sm:rounded-[28px] sm:border sm:border-[#CBD5E1] bg-[#F8FAFC] p-3.5 sm:p-7 text-[#0B1D3A] shadow-[0_24px_60px_rgba(11,29,58,0.14)] flex flex-col gap-4 sm:gap-5">
      {/* Top Identity Row */}
      <header className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#0B1D3A] text-[#38BDF8] shadow-sm">
            <LiftDoorsEmblem className="h-5 w-5 sm:h-[22px] sm:w-[22px]" />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] sm:text-[16px] font-bold leading-5 sm:leading-6 tracking-[2px] sm:tracking-[3px] text-[#0B1D3A]">
              ATRIUM
            </div>
            <div className="text-[10px] sm:text-[12px] font-semibold leading-4 tracking-[1px] sm:tracking-[1.4px] text-[#64748B]">
              INSIDE LIFT
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block text-right">
            <div className="text-[11px] font-semibold leading-4 tracking-[1.2px] text-[#64748B]">
              PASSENGER LIFT
            </div>
            <div className="text-[15px] font-semibold leading-5 text-[#0B1D3A]">Lift 01</div>
          </div>

          {isOverloaded ? (
            <button
              type="button"
              onClick={reduceOverload}
              className="flex items-center gap-1.5 rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-1.5 text-left transition hover:bg-[#FEE2E2]"
            >
              <Bell className="h-3.5 w-3.5 text-[#DC2626] shrink-0" />
              <div>
                <div className="text-[11px] sm:text-[13px] font-semibold text-[#991B1B] leading-tight">
                  Reduce load
                </div>
                <div className="text-[10px] text-[#B91C1C] leading-tight hidden sm:block">
                  Simulate exiting
                </div>
              </div>
            </button>
          ) : (
            doorStatus === 'Open' &&
            liftPhase !== 'Moving' && (
              <button
                type="button"
                onClick={stepOutToHall}
                title="Exit lift onto current floor landing"
                className="flex items-center gap-1 rounded-[12px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] sm:text-[12px] font-semibold text-[#0284C7] hover:border-[#0284C7] shadow-xs transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Exit Hall</span>
              </button>
            )
          )}
        </div>
      </header>

      {/* Car Status Card */}
      <section className="rounded-[22px] sm:rounded-[24px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_8px_22px_rgba(11,29,58,0.06)] flex flex-col gap-3 sm:gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[12px] font-semibold tracking-[1.2px] sm:tracking-[1.4px] text-[#64748B]">
              CURRENT FLOOR
            </div>
            <div className="text-[64px] sm:text-[104px] font-bold leading-none tracking-[-3px] sm:tracking-[-5px] text-[#0B1D3A] mt-1">
              {currentFloor}
            </div>
          </div>

          <div className="flex flex-col gap-2 flex-1 max-w-[165px] sm:max-w-[210px] min-w-0">
            <div className="flex items-center gap-2 sm:gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 sm:px-3 py-2">
              {liftDirection === 'UP' ? (
                <ArrowUp className="h-4 w-4 sm:h-5 sm:w-5 text-[#0284C7] shrink-0" />
              ) : liftDirection === 'DOWN' ? (
                <ArrowDown className="h-4 w-4 sm:h-5 sm:w-5 text-[#0284C7] shrink-0" />
              ) : (
                <Minus className="h-4 w-4 sm:h-5 sm:w-5 text-[#64748B] shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] font-semibold tracking-[1px] sm:tracking-[1.4px] text-[#64748B]">
                  DIRECTION
                </div>
                <div className="text-[13px] sm:text-[15px] font-semibold text-[#0B1D3A] truncate">
                  {liftDirection === 'UP'
                    ? 'Going up'
                    : liftDirection === 'DOWN'
                      ? 'Going down'
                      : 'Stopped'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 sm:px-3 py-2">
              {doorStatus === 'Closed' || doorStatus === 'Closing' ? (
                <DoorCloseGlyph className="h-4 w-4 sm:h-5 sm:w-5 text-[#0284C7] shrink-0" />
              ) : (
                <DoorOpenGlyph className="h-4 w-4 sm:h-5 sm:w-5 text-[#059669] shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] font-semibold tracking-[1px] sm:tracking-[1.4px] text-[#64748B]">
                  DOORS
                </div>
                <div className="text-[13px] sm:text-[15px] font-semibold text-[#0B1D3A] truncate">{doorStatus}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="h-px w-full bg-[#E2E8F0]" />

        {/* Dynamic Status Message Banner */}
        <div
          className={`flex items-center justify-between gap-2.5 rounded-[12px] border px-3 py-2.5 ${
            bannerDanger
              ? 'border-[#FCA5A5] bg-[#FEF2F2]'
              : 'border-[#BAE6FD] bg-[#E0F2FE]/70'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {bannerDanger ? (
              <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#DC2626]" />
            ) : orderedStops.length > 0 ? (
              <Check className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#0284C7]" />
            ) : (
              <DoorOpenGlyph className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#0284C7]" />
            )}
            <div className="min-w-0">
              <div
                className={`text-[13px] sm:text-[16px] font-semibold leading-snug ${
                  bannerDanger ? 'text-[#991B1B]' : 'text-[#0B1D3A]'
                }`}
              >
                {bannerTitle}
              </div>
              <div
                className={`text-[11px] sm:text-[13px] leading-snug ${
                  bannerDanger ? 'text-[#B91C1C]' : 'text-[#475569]'
                }`}
              >
                {bannerSub}
              </div>
            </div>
          </div>

          {bannerRightTop && (
            <div className="text-right shrink-0">
              <div
                className={`text-[9px] sm:text-[10px] font-bold tracking-[1.2px] ${
                  bannerDanger ? 'text-[#DC2626]' : 'text-[#0369A1]'
                }`}
              >
                {bannerRightTop}
              </div>
              <div className="text-[12px] sm:text-[14px] font-bold text-[#0B1D3A]">{bannerRightBottom}</div>
            </div>
          )}
        </div>

        {/* Capacity Load Meter */}
        <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 sm:px-3 py-2 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-[12px]">
            <span className="font-semibold tracking-[1px] text-[#64748B]">
              LOAD · {MAX_PERSONS}/{MAX_WEIGHT_KG}KG
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustPassengers(-1)}
                disabled={passengerCount <= 1}
                aria-label="Remove one passenger"
                className="flex h-5 w-5 items-center justify-center rounded bg-white border border-[#CBD5E1] text-[#0B1D3A] hover:border-[#0284C7] disabled:opacity-35"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span
                className={`text-[12px] sm:text-[13px] font-semibold ${
                  isOverloaded ? 'text-[#DC2626]' : 'text-[#0B1D3A]'
                }`}
              >
                {passengerCount} pax · {loadPercentage}%
              </span>
              <button
                type="button"
                onClick={() => adjustPassengers(1)}
                disabled={passengerCount >= 10}
                aria-label="Add one passenger"
                className="flex h-5 w-5 items-center justify-center rounded bg-white border border-[#CBD5E1] text-[#0B1D3A] hover:border-[#0284C7] disabled:opacity-35"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <span
              className={`font-bold tracking-[1px] ${
                isOverloaded ? 'text-[#DC2626]' : 'text-[#059669]'
              }`}
            >
              {isOverloaded ? 'BUZZER' : 'NORMAL'}
            </span>
          </div>

          <div className="h-[6px] w-full overflow-hidden rounded-[3px] bg-[#CBD5E1]">
            <div
              style={{ width: `${Math.min(100, loadPercentage)}%` }}
              className={`h-full rounded-[3px] transition-all duration-300 ${
                isOverloaded ? 'bg-[#DC2626]' : 'bg-[#0284C7]'
              }`}
            />
          </div>
        </div>
      </section>

      {/* Floor Selector (3 x 4 Grid) */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] sm:text-[22px] font-bold tracking-[-0.4px] text-[#0B1D3A]">
            Select a floor
          </h2>
          <span
            className={`text-[10px] sm:text-[12px] font-bold tracking-[1.2px] sm:tracking-[1.4px] ${
              isOverloaded ? 'text-[#DC2626]' : 'text-[#0284C7]'
            }`}
          >
            {isOverloaded ? 'KEYPAD PAUSED' : outOfService ? 'LOCKED' : '12 LANDINGS'}
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:gap-2.5">
          {KEYPAD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="grid grid-cols-4 gap-2 sm:gap-3">
              {row.map((code) => {
                const landing = getLanding(code);
                const isCurrent = code === currentFloor;
                const isQueued = selectedFloors.includes(code);
                const queueOrder = orderedStops.indexOf(code);
                const disabled = isOverloaded || outOfService;

                return (
                  <button
                    key={code}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleFloor(code)}
                    aria-pressed={isQueued}
                    aria-label={`Floor ${code}${isCurrent ? ' (Current floor)' : ''}${isQueued ? ' (Selected)' : ''}`}
                    className={`flex min-h-[64px] sm:min-h-[82px] items-center justify-between rounded-[14px] sm:rounded-[16px] border px-2 sm:px-3.5 py-2 text-left shadow-[0_6px_14px_rgba(11,29,58,0.06)] transition active:scale-[0.97] ${
                      disabled
                        ? 'border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed'
                        : isQueued
                          ? 'border-[#0284C7] bg-[#0B1D3A] text-white shadow-[0_8px_18px_rgba(11,29,58,0.22)]'
                          : isCurrent
                            ? 'border-[#38BDF8] bg-[#E0F2FE] text-[#0369A1]'
                            : 'border-[#E2E8F0] bg-white text-[#0B1D3A] hover:border-[#0284C7]'
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <span className="text-[22px] sm:text-[34px] font-bold leading-none tracking-[-1px]">
                        {code}
                      </span>
                      <BrailleDots pattern={landing.braille} active={isQueued} />
                    </div>

                    <div className="flex flex-col items-end justify-center shrink-0">
                      {disabled ? (
                        <Lock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#94A3B8]" />
                      ) : isQueued ? (
                        <div className="flex flex-col items-center">
                          <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#38BDF8]" strokeWidth={2.8} />
                          {queueOrder >= 0 && (
                            <span className="text-[9px] sm:text-[10px] font-bold text-[#7DD3FC]">
                              #{queueOrder + 1}
                            </span>
                          )}
                        </div>
                      ) : isCurrent ? (
                        <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#0284C7]" title="Current floor" />
                      ) : (
                        <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#94A3B8]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <p className="text-[11px] sm:text-[13px] font-medium text-[#64748B]">
          {isOverloaded
            ? 'Floor selection resumes when the load is safe.'
            : selectedFloors.length > 0
              ? 'Checkmark = queued (#stop order) · Tap selected floor to cancel'
              : 'B1 Basement · G Lobby'}
        </p>
      </section>

      {/* Door Controls */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] sm:text-[22px] font-bold tracking-[-0.4px] text-[#0B1D3A]">
            Door controls
          </h2>
          <span className="text-[10px] sm:text-[12px] font-semibold tracking-[1.2px] sm:tracking-[1.4px] text-[#64748B]">
            OPEN / CLOSE
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={openDoor}
            className={`flex min-h-[68px] sm:min-h-[76px] items-center gap-2 sm:gap-3 rounded-[14px] sm:rounded-[16px] border px-2.5 sm:px-4 py-2.5 text-left shadow-[0_6px_14px_rgba(11,29,58,0.06)] transition active:scale-[0.98] ${
              doorStatus === 'Open'
                ? 'border-[#0284C7] bg-[#E0F2FE]/60'
                : 'border-[#E2E8F0] bg-white hover:border-[#0284C7]'
            }`}
          >
            <DoorOpenGlyph className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-[#0284C7]" />
            <div className="min-w-0">
              <div className="text-[13px] sm:text-[17px] font-semibold text-[#0B1D3A] leading-tight">
                Door Open
              </div>
              <div className="text-[11px] sm:text-[13px] text-[#64748B] leading-tight mt-0.5">
                {isOverloaded ? 'Held open' : 'Keep open'}
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={isOverloaded || liftPhase === 'Moving'}
            onClick={closeDoor}
            className={`flex min-h-[68px] sm:min-h-[76px] items-center gap-2 sm:gap-3 rounded-[14px] sm:rounded-[16px] border px-2.5 sm:px-4 py-2.5 text-left shadow-[0_6px_14px_rgba(11,29,58,0.06)] transition active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed ${
              isOverloaded
                ? 'border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8]'
                : 'border-[#E2E8F0] bg-white text-[#0B1D3A] hover:border-[#0284C7]'
            }`}
          >
            <DoorCloseGlyph className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-[#0B1D3A]" />
            <div className="min-w-0">
              <div className="text-[13px] sm:text-[17px] font-semibold leading-tight">Door Close</div>
              <div className="text-[11px] sm:text-[13px] text-[#64748B] leading-tight mt-0.5">
                {isOverloaded ? 'Unavailable' : 'Close & go'}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Safety & Assistance */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] sm:text-[22px] font-bold tracking-[-0.4px] text-[#0B1D3A]">
            Safety &amp; assistance
          </h2>
          <span className="text-[10px] sm:text-[12px] font-bold tracking-[1.1px] sm:tracking-[1.4px] text-[#0284C7]">
            PRIORITY
          </span>
        </div>

        <div className="h-px w-full bg-[#E2E8F0]" />

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={toggleAlarm}
            className={`flex min-h-[72px] sm:min-h-[82px] items-center gap-2 sm:gap-3 rounded-[14px] sm:rounded-[16px] border px-2.5 sm:px-4 py-2.5 text-left shadow-[0_6px_14px_rgba(11,29,58,0.06)] transition active:scale-[0.98] ${
              alarmActive
                ? 'border-[#EF4444] bg-[#FEF2F2]'
                : 'border-[#E2E8F0] bg-white hover:border-[#EF4444]'
            }`}
          >
            <Bell className={`h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-[#DC2626] ${alarmActive ? 'animate-bounce' : ''}`} />
            <div className="min-w-0">
              <div className="text-[13px] sm:text-[17px] font-semibold text-[#0B1D3A] leading-tight">
                {alarmActive ? 'Silence' : 'Alarm'}
              </div>
              <div className="text-[11px] sm:text-[13px] text-[#64748B] leading-tight mt-0.5">
                {alarmActive ? 'Sounding' : 'Local alarm'}
              </div>
            </div>
          </button>

          {emergencyState === 'idle' ? (
            <button
              type="button"
              onMouseDown={startEmergencyHold}
              onMouseUp={cancelEmergencyHold}
              onMouseLeave={cancelEmergencyHold}
              onTouchStart={startEmergencyHold}
              onTouchEnd={cancelEmergencyHold}
              className="flex min-h-[72px] sm:min-h-[82px] items-center gap-2 sm:gap-3 rounded-[14px] sm:rounded-[16px] border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 sm:px-4 py-2.5 text-left shadow-[0_6px_14px_rgba(220,38,38,0.08)] transition hover:bg-[#FEE2E2] select-none"
            >
              <div className="relative flex h-9 w-9 sm:h-12 sm:w-12 shrink-0 items-center justify-center">
                <svg className="h-9 w-9 sm:h-12 sm:w-12 -rotate-90" viewBox="0 0 50 50">
                  <circle
                    cx="25"
                    cy="25"
                    r={ringRadius}
                    fill="none"
                    stroke="#FECACA"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="25"
                    cy="25"
                    r={ringRadius}
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <Phone className="absolute h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#DC2626]" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] sm:text-[17px] font-semibold text-[#991B1B] leading-tight">
                  SOS Call
                </div>
                <div className="text-[10px] sm:text-[13px] text-[#B91C1C] mt-0.5 leading-tight">
                  {holdProgress > 0 ? 'Holding...' : 'Hold 2s'}
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={endEmergencyCall}
              className="flex min-h-[72px] sm:min-h-[82px] items-center gap-2 sm:gap-3 rounded-[14px] sm:rounded-[16px] border border-[#DC2626] bg-[#DC2626] px-2.5 sm:px-4 py-2.5 text-left shadow-[0_8px_16px_rgba(220,38,38,0.25)] transition"
            >
              <Phone className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-white animate-pulse" />
              <div className="min-w-0">
                <div className="text-[13px] sm:text-[15px] font-semibold text-white leading-tight">
                  {emergencyState === 'connecting' ? 'Connecting...' : 'End Call'}
                </div>
                <div className="text-[10px] sm:text-[12px] text-red-100 leading-tight mt-0.5">
                  {emergencyState === 'connected' ? 'Security Live' : 'Wait...'}
                </div>
              </div>
            </button>
          )}
        </div>
      </section>

      {/* Access Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setVoiceEnabled((v) => !v)}
          className="flex items-center gap-1.5 sm:gap-2 text-[12px] sm:text-[14px] font-medium text-[#475569] hover:text-[#0B1D3A] transition"
        >
          <VoiceWaveGlyph
            className={`h-4 w-4 sm:h-5 sm:w-5 shrink-0 ${voiceEnabled ? 'text-[#0284C7]' : 'text-[#94A3B8]'}`}
          />
          <span>{voiceEnabled ? 'Voice on' : 'Voice off'}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleOutOfService}
            title="Toggle Out of Service / Maintenance simulation"
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] sm:text-[11px] font-semibold border transition ${
              outOfService
                ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#DC2626]'
                : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0B1D3A]'
            }`}
          >
            <Wrench className="h-3 w-3" />
            <span>{outOfService ? 'Resume' : 'Service'}</span>
          </button>
          <span className="text-[10px] sm:text-[12px] font-semibold tracking-[1px] sm:tracking-[1.4px] text-[#64748B]">
            B1–10 / ATRIUM
          </span>
        </div>
      </footer>
    </div>
  );
}
