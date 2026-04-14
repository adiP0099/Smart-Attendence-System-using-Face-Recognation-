
import React, { useState } from 'react';
import CameraDisplay from './components/CameraDisplay';
import SheetsRecord from './components/SheetsRecord';
import Settings from './components/Settings';
import AddFace from './components/AddFace';
import { SheetProvider } from './context/SheetContext';
import './App.css'; // Your new stylesheet

function App() {
  // State remains the same
  const [activeTab, setActiveTab] = useState('camera');
  const [captureIntervalInMinutes, setCaptureIntervalInMinutes] = useState(1);

  // This render function remains the same
  const renderTab = () => {
    switch (activeTab) {
      case 'camera':
        return <CameraDisplay captureIntervalInMinutes={captureIntervalInMinutes} />;
      case 'sheets':
        return <SheetsRecord />;
      case 'settings':
        return (
          <Settings
            captureIntervalInMinutes={captureIntervalInMinutes}
            setCaptureIntervalInMinutes={setCaptureIntervalInMinutes}
          />
        );
      case 'addFace':
        return <AddFace />;
      default:
        return <CameraDisplay captureIntervalInMinutes={captureIntervalInMinutes} />;
    }
  };

  return (
    <SheetProvider>
      <div className="App">
        {/* The header is now just for the title */}
        <header className="app-header">
          <h1>Smart Attendance</h1>
        </header>

        {/* This is the new main body container */}
        <div className="app-body">
          
          {/* This is the new 30% width navigation grid */}
          <nav className="app-nav-grid">
            <button
              className={`nav-card camera ${activeTab === 'camera' ? 'active' : ''}`}
              onClick={() => setActiveTab('camera')}
            >
              <span className="nav-card-icon">📸</span>
              Camera
            </button>

            <button
              className={`nav-card sheets ${activeTab === 'sheets' ? 'active' : ''}`}
              onClick={() => setActiveTab('sheets')}
            >
              <span className="nav-card-icon">📋</span>
              Sheets
            </button>

            <button
              className={`nav-card add-face ${activeTab === 'addFace' ? 'active' : ''}`}
              onClick={() => setActiveTab('addFace')}
            >
              <span className="nav-card-icon">👤</span>
              Add Student
            </button>

            <button
              className={`nav-card settings ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <span className="nav-card-icon">⚙️</span>
              Settings
            </button>
          </nav>
          
          {/* This is the new 70% width main content area */}
          <main className="app-main-content">
            {renderTab()}
          </main>

        </div>
      </div>
    </SheetProvider>
  );
}

export default App;