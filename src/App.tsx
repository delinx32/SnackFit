import { useState } from 'react';
import { SnackFitProvider, useSnackFit } from './hooks/useSnackFit';
import { AuthProvider, useAuth } from './hooks/useAuth';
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
import TaskListView from './views/TaskListView';
import WaterSettingsView from './components/WaterSettingsView';
import './index.css';

function AppContent() {
  const { state, loading: snackLoading } = useSnackFit();
  const { user, loading: authLoading } = useAuth();
  const [importModalOpen, setImportModalOpen] = useState(false);
  useDailyReminder();

  const loading = snackLoading || authLoading;

  if (loading) {
    return (
      <div className="app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh' }}>
        <div style={{ textAlign: 'center', opacity: 0.7 }}>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🍎</div>
          <p>Loading SnackFit…</p>
        </div>
      </div>
    );
  }

  const isSignedIn = !!user;
  const userInitial = user?.user_metadata?.full_name
    ? user.user_metadata.full_name[0].toUpperCase()
    : user?.email
      ? user.email[0].toUpperCase()
      : undefined;
  const userAvatarUrl = user?.user_metadata?.avatar_url;

  // Determine which view to show
  let view;
  if (state.activeWorkout === '__charts__') {
    view = <ChartsView />;
  } else if (state.activeWorkout === '__today__') {
    view = <TodayView />;
  } else if (state.activeWorkout === '__water__') {
    view = <WaterSettingsView />;
  } else if (state.activeWorkout === '__tasks__') {
    view = <TaskListView />;
  } else {
    view = <WorkoutView />;
  }

  const isWaterView = state.activeWorkout === '__water__';
  const isTasksView = state.activeWorkout === '__tasks__';
  const isSpecialView = isWaterView || isTasksView;

  return (
    <div className="app-container">
      <Header
        onImportExport={() => setImportModalOpen(true)}
        isSignedIn={isSignedIn}
        userInitial={userInitial}
        userAvatarUrl={userAvatarUrl}
      />
      <ProgressBar />
      <WorkoutTabs />
      {!isSpecialView && <WorkoutSettings />}
      {view}
      {!isSpecialView && <AddExerciseForm />}
      {!isSpecialView && <AdvanceButton />}
      <Footer />
      <RestTimer />
      <ImportExportModal isOpen={importModalOpen} onClose={() => setImportModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SnackFitProvider>
        <AppContent />
      </SnackFitProvider>
    </AuthProvider>
  );
}
