
import React, { createContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export const SheetContext = createContext();

// Helper to get today's date in YYYY-MM-DD format
const getTodayString = () => {
  return new Date().toISOString().split('T')[0];
};

export const SheetProvider = ({ children }) => {
  // Default state matches the new API response structure
  const [sheetData, setSheetData] = useState({ lecture_times: [], attendance_sheet: [] });

  const fetchSheetData = useCallback(async (dateStr) => {
    try {
      const response = await axios.get('http://127.0.0.1:5000/attendance', {
        params: { date: dateStr }
      });
      setSheetData(response.data);
    } catch (error) {
      console.error('Error fetching sheet data:', error);
      // On error, reset to empty state
      setSheetData({ lecture_times: [], attendance_sheet: [] });
    }
  }, []);

  // Fetch today's data on initial load
  useEffect(() => {
    fetchSheetData(getTodayString());
  }, [fetchSheetData]);

  return (
    <SheetContext.Provider value={{ sheetData, setSheetData, fetchSheetData }}>
      {children}
    </SheetContext.Provider>
  );
};