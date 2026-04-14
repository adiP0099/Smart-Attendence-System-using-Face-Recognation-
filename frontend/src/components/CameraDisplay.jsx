
import React, { useRef, useEffect, useState, useContext, useCallback } from 'react';
import axios from 'axios';
import { SheetContext } from '../context/SheetContext';

const CameraDisplay = ({ captureIntervalInMinutes }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  const intervalInSeconds = captureIntervalInMinutes * 60;
  
  const [countdown, setCountdown] = useState(intervalInSeconds);
  // --- NEW STATE ---
  // State to track if the timer is running or paused. Defaults to running.
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const { setSheetData } = useContext(SheetContext);

  const sendImage = useCallback((image) => {
    axios.post('http://127.0.0.1:5000/receive-face', { image })
      .then(response => {
        setSheetData(response.data);
      })
      .catch(error => {
        console.error('Error sending image:', error);
      });
  }, [setSheetData]);

  // Effect to start camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing camera: ", err);
      }
    };
    startCamera();
  }, []);

  // --- MODIFIED Effect for the main countdown and capture logic ---
  useEffect(() => {
    // Only run the interval if the timer is active
    if (!isTimerRunning) {
      return; // Do nothing if paused
    }

    const intervalId = setInterval(() => {
      setCountdown(prevCountdown => {
        const nextValue = prevCountdown - 1;

        if (nextValue <= 0) {
          if (videoRef.current && canvasRef.current) {
            const context = canvasRef.current.getContext('2d');
            context.drawImage(videoRef.current, 0, 0, 640, 480);
            const image = canvasRef.current.toDataURL('image/jpeg');
            sendImage(image);
          }
          return intervalInSeconds; 
        }

        return nextValue;
      });
    }, 1000); 

    // Cleanup function to clear the interval when the component unmounts
    // or when the dependencies (isTimerRunning, intervalInSeconds) change.
    return () => clearInterval(intervalId);

  }, [isTimerRunning, intervalInSeconds, sendImage]); // isTimerRunning is now a dependency

  // --- NEW HANDLER ---
  // Toggles the timer state and resets the countdown when starting
  const handleToggleTimer = () => {
    if (isTimerRunning) {
      // If running, we just pause it.
      setIsTimerRunning(false);
    } else {
      // If paused, we reset the countdown and start it.
      setCountdown(intervalInSeconds);
      setIsTimerRunning(true);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="card camera-container">
      <h2>Camera Feed</h2>
      <div className="video-wrapper">
        <div className="timer-overlay">
          {isTimerRunning ? `Next Capture: ${formatTime(countdown)}` : 'Paused'}
        </div>
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          width="640" 
          height="480"
        ></video>
      </div>
      <canvas ref={canvasRef} width="640" height="480" style={{ display: 'none' }}></canvas>

      {/* --- NEW BUTTONS --- */}
      <div className="camera-controls">
        <button
          onClick={handleToggleTimer}
          className={isTimerRunning ? 'button danger' : 'button primary'}
        >
          {isTimerRunning ? 'Stop Capture' : 'Start & Reset Capture'}
        </button>
      </div>
    </div>
  );
};

export default CameraDisplay;