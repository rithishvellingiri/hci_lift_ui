import React from 'react';
import { LiftProvider, useLift } from './context/LiftContext';
import HallPanel from './screens/HallPanel';
import CarPanel from './screens/CarPanel';

function AtriumElevatorShell() {
  const { viewMode } = useLift();

  return (
    <main className="min-h-screen w-full px-3 py-6 sm:px-6 flex items-center justify-center">
      {viewMode === 'hall' ? <HallPanel /> : <CarPanel />}
    </main>
  );
}

export default function App() {
  return (
    <LiftProvider>
      <AtriumElevatorShell />
    </LiftProvider>
  );
}
