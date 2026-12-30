import React from 'react';
import { ArrowUp, ArrowDown, Minus, DoorOpen } from 'lucide-react';
import { useLift } from '../context/LiftContext';
import { LANDINGS_ASCENDING, getLanding } from '../data/liftConfig';
import { LiftDoorsEmblem, VoiceWaveGlyph } from '../components/AtriumIcons';

export default function HallPanel() {
  const {
    userLanding,
    setUserLanding,
    currentFloor,
    liftDirection,
    doorStatus,
    liftPhase,
    hallCallDir,
    etaSeconds,
    outOfService,
    voiceEnabled,
    setVoiceEnabled,
    callLiftFromHall,
    setViewMode,
  } = useLift();

  const landingObj = getLanding(userLanding);
  const isCalled = liftPhase === 'Called';
  const isHere = liftPhase === 'Here' || (currentFloor === userLanding && doorStatus === 'Open');

  return (
    <div className="w-full max-w-[440px] rounded-[28px] border border-[#CBD5E1] bg-[#F8FAFC] p-6 sm:p-7 text-[#0B1D3A] shadow-[0_24px_60px_rgba(11,29,58,0.14)] flex flex-col gap-6">
      {/* Identity Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#0B1D3A] text-[#38BDF8] shadow-sm">
            <LiftDoorsEmblem className="h-[22px] w-[22px]" />
          </div>
          <div>
            <div className="text-[16px] font-bold leading-6 tracking-[3px] text-[#0B1D3A]">
              ATRIUM
            </div>
            <div className="text-[12px] font-semibold leading-4 tracking-[1.4px] text-[#64748B]">
              HALL PANEL
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] font-semibold leading-4 tracking-[1.4px] text-[#64748B]">
            YOUR LANDING
          </div>
          <label htmlFor="hall-landing-select" className="sr-only">
            Select your current landing floor
          </label>
          <select
            id="hall-landing-select"
            value={userLanding}
            disabled={isCalled}
            onChange={(e) => setUserLanding(e.target.value)}
            className="mt-0.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[14px] font-semibold text-[#0B1D3A] shadow-xs focus:border-[#0284C7] focus:outline-none disabled:opacity-60"
          >
            {[...LANDINGS_ASCENDING].reverse().map((l) => (
              <option key={l.code} value={l.code}>
                {l.code} · {l.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Lift Status Card */}
      <section className="rounded-[24px] border border-[#E2E8F0] bg-white p-6 shadow-[0_8px_22px_rgba(11,29,58,0.06)] flex flex-col gap-4">
        <div className="flex items-center justify-between text-[12px] font-semibold tracking-[1.4px]">
          <span className="text-[#64748B]">CURRENT FLOOR</span>
          <span className="rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[#0369A1]">LIFT 01</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-[96px] sm:text-[112px] font-bold leading-none tracking-[-5px] text-[#0B1D3A]">
            {currentFloor}
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0284C7]">
              {liftDirection === 'UP' ? (
                <ArrowUp className="h-7 w-7 animate-bounce" strokeWidth={2.2} />
              ) : liftDirection === 'DOWN' ? (
                <ArrowDown className="h-7 w-7 animate-bounce" strokeWidth={2.2} />
              ) : (
                <Minus className="h-7 w-7 text-[#64748B]" strokeWidth={2.2} />
              )}
            </div>
            <span className="text-[14px] font-semibold text-[#0B1D3A]">
              {outOfService
                ? 'Out of service'
                : liftDirection === 'UP'
                  ? 'Going up'
                  : liftDirection === 'DOWN'
                    ? 'Going down'
                    : isHere
                      ? 'Lift arrived'
                      : 'Standing by'}
            </span>
          </div>
        </div>

        <div className="h-px w-full bg-[#E2E8F0]" />

        <div className="flex items-center justify-between">
          <div>
            <div className="text-[12px] font-semibold tracking-[1.4px] text-[#64748B]">DOORS</div>
            <div className="mt-1 text-[16px] font-semibold text-[#0B1D3A]">{doorStatus}</div>
          </div>

          <div className="text-right">
            <div className="text-[12px] font-semibold tracking-[1.4px] text-[#64748B]">
              EST. ARRIVAL
            </div>
            <div className="mt-1 text-[16px] font-bold text-[#0284C7]">
              {outOfService
                ? 'Unavailable'
                : isHere
                  ? 'Here now'
                  : isCalled
                    ? etaSeconds > 0
                      ? `~${etaSeconds} sec`
                      : 'Arriving...'
                    : currentFloor === landingObj.code
                      ? 'At floor'
                      : `~${Math.max(1, Math.abs(getLanding(currentFloor).index - landingObj.index))} sec`}
            </div>
          </div>
        </div>
      </section>

      {/* Call Lift Section */}
      <section className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold tracking-[-0.4px] text-[#0B1D3A]">
            {isHere ? 'Lift is here' : isCalled ? 'Lift called' : 'Call lift'}
          </h2>
          <span className="text-[12px] font-semibold tracking-[1.4px] text-[#64748B]">
            {isHere ? 'BOARDING' : 'CHOOSE DIRECTION'}
          </span>
        </div>

        {isHere ? (
          <button
            type="button"
            onClick={() => setViewMode('car')}
            className="flex h-[128px] w-full flex-col items-center justify-center gap-2 rounded-[16px] border border-[#0284C7] bg-[#0B1D3A] px-4 shadow-[0_10px_20px_rgba(11,29,58,0.18)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <DoorOpen className="h-9 w-9 text-[#38BDF8]" />
            <span className="text-[18px] font-semibold text-white">
              Doors Open · Step Inside
            </span>
            <span className="text-[13px] text-[#7DD3FC]">
              Tap to select destination floors
            </span>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              disabled={outOfService || userLanding === '10'}
              onClick={() => callLiftFromHall('UP')}
              className={`flex h-[128px] flex-col items-center justify-center gap-2 rounded-[16px] border px-4 shadow-[0_6px_14px_rgba(11,29,58,0.06)] transition active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed ${
                hallCallDir === 'UP'
                  ? 'border-[#0284C7] bg-[#0B1D3A] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#0B1D3A] hover:border-[#0284C7]'
              }`}
            >
              <ArrowUp
                className={`h-9 w-9 ${hallCallDir === 'UP' ? 'text-[#38BDF8]' : 'text-[#0284C7]'}`}
                strokeWidth={2.2}
              />
              <span className="text-[18px] font-semibold leading-6">Up</span>
              <span
                className={`text-[14px] font-medium leading-5 ${
                  hallCallDir === 'UP' ? 'text-[#BAE6FD]' : 'text-[#64748B]'
                }`}
              >
                {hallCallDir === 'UP' ? 'Requested' : 'Call lift'}
              </span>
            </button>

            <button
              type="button"
              disabled={outOfService || userLanding === 'B1'}
              onClick={() => callLiftFromHall('DOWN')}
              className={`flex h-[128px] flex-col items-center justify-center gap-2 rounded-[16px] border px-4 shadow-[0_6px_14px_rgba(11,29,58,0.06)] transition active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed ${
                hallCallDir === 'DOWN'
                  ? 'border-[#0284C7] bg-[#0B1D3A] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#0B1D3A] hover:border-[#0284C7]'
              }`}
            >
              <ArrowDown
                className={`h-9 w-9 ${hallCallDir === 'DOWN' ? 'text-[#38BDF8]' : 'text-[#0284C7]'}`}
                strokeWidth={2.2}
              />
              <span className="text-[18px] font-semibold leading-6">Down</span>
              <span
                className={`text-[14px] font-medium leading-5 ${
                  hallCallDir === 'DOWN' ? 'text-[#BAE6FD]' : 'text-[#64748B]'
                }`}
              >
                {hallCallDir === 'DOWN' ? 'Requested' : 'Call lift'}
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Access Footer */}
      <footer className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => setVoiceEnabled((v) => !v)}
          className="flex items-center gap-2 text-[14px] font-medium text-[#475569] hover:text-[#0B1D3A] transition"
        >
          <VoiceWaveGlyph
            className={`h-5 w-5 ${voiceEnabled ? 'text-[#0284C7]' : 'text-[#94A3B8]'}`}
          />
          <span>{voiceEnabled ? 'Voice announcements on' : 'Voice announcements off'}</span>
        </button>

        <span className="text-[12px] font-semibold tracking-[1.4px] text-[#64748B]">
          B1–10 / ATRIUM
        </span>
      </footer>
    </div>
  );
}
