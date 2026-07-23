import { useState } from 'react';
import { SnackFitProvider, useSnackFit } from './hooks/useSnackFit';
import useDailyReminder from './hooks/useDailyReminder';
import Header from './components/Header';
import ProgressBar from './components/ProgressBar';
import WorkoutTabs from './components/WorkoutTabs';
import WorkoutSettings from './components/WorkoutSettings';
import AddExerciseForm from './components/AddExerciseForm';
import AdvanceButton from './components/AdvanceButton';
import ImportExportModal from './components/ImportExportModal';
import RestTimer from './components/RestTimer';
import Footer from './components/Footer';
import WorkoutView from './views/WorkoutView';
import TodayView from './views/TodayView';
import ChartsView from './views/ChartsView';
import './index.css';

function AppContent() {
  const { state } = useSnackFit();
  const [importModalOpen, setImportModalOpen] = useState(false);
  useDailyReminder();

  // Determine which view to show
  let view;
  if (state.activeWorkout === '__charts__') {
    view = <ChartsView />;
  } else if (state.activeWorkout === '__today__') {
    view = <TodayView />;
  } else {
    view = <WorkoutView />;
  }

  return (
    <div className="app-container">
      <Header onImportExport={() => setImportModalOpen(true)} />
      <ProgressBar />
      <WorkoutTabs />
      <WorkoutSettings />
      {view}
      <AddExerciseForm />
      <AdvanceButton />
      <Footer />
      <RestTimer />
      <ImportExportModal isOpen={importModalOpen} onClose={() => setImportModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <SnackFitProvider>
      <AppContent />
    </SnackFitProvider>
  );
}
