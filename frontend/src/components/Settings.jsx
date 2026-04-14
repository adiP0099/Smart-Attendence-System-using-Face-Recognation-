// import React from 'react';

// const Settings = ({ silentWindow, setSilentWindow, captureTime, setCaptureTime }) => {
//   return (
//     <div>
//       <h2>Settings</h2>
//       <div>
//         <label>
//           Silent Window (seconds):
//           <input
//             type="number"
//             value={silentWindow}
//             onChange={(e) => setSilentWindow(Number(e.target.value))}
//           />
//         </label>
//         <p>The system will initiate a capture cycle every {silentWindow} seconds.</p>
//       </div>
//       <div>
//         <label>
//           Capture Time Slot (seconds):
//           <input
//             type="number"
//             value={captureTime}
//             onChange={(e) => setCaptureTime(Number(e.target.value))}
//           />
//         </label>
//         <p>An image will be captured at the {captureTime}-second mark of each cycle.</p>
//       </div>
//     </div>
//   );
// };

// export default Settings;

import React from 'react';

const Settings = ({ captureIntervalInMinutes, setCaptureIntervalInMinutes }) => {
  return (
    <div className="card">
      <h2>Settings</h2>
      <div className="form-group">
        <label htmlFor="capture-interval">
          Capture Interval (in minutes)
        </label>
        <input
          id="capture-interval"
          type="number"
          min="1"
          step="1"
          value={captureIntervalInMinutes}
          onChange={(e) => setCaptureIntervalInMinutes(Math.max(1, Number(e.target.value)))}
        />
        <p>
          The system will capture an image and mark attendance every 
          <strong> {captureIntervalInMinutes} minute(s)</strong>.
        </p>
      </div>
    </div>
  );
};

export default Settings;