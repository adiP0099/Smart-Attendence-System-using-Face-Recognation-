
import React, { useContext, useState, useEffect } from 'react';
import { SheetContext } from '../context/SheetContext';

// Helper to get today's date in YYYY-MM-DD format
const getTodayString = () => {
  return new Date().toISOString().split('T')[0];
};

const SheetsRecord = () => {
  const { sheetData, fetchSheetData } = useContext(SheetContext);
  const { lecture_times = [], attendance_sheet = [] } = sheetData || {};
  
  // State to hold the selected date
  const [selectedDate, setSelectedDate] = useState(getTodayString());

  // Function to handle date change
  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setSelectedDate(newDate);
    fetchSheetData(newDate); // Fetch data for the new date
  };

  // ✅ Function to convert data to CSV and download
  const handleDownloadCSV = () => {
    if (attendance_sheet.length === 0) {
      alert(`No attendance data to download for ${selectedDate}.`);
      return;
    }

    // Build CSV header
    const header = ['Student Name', ...lecture_times];
    
    // Build CSV rows
    const rows = attendance_sheet.map(student => {
      const statuses = student.statuses.map(record => record.status);
      return [student.name, ...statuses];
    });

    // Combine header + rows
    const csvContent = [header, ...rows]
      .map(row => row.join(','))
      .join('\n');

    // Create Blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `attendance_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="card">
      <h2>Attendance Sheet</h2>
      
      <div className="sheet-controls">
        <label htmlFor="attendance-date">Select Date: </label>
        <input
          type="date"
          id="attendance-date"
          value={selectedDate}
          onChange={handleDateChange}
        />
        {/* ✅ Download Button */}
        <button onClick={handleDownloadCSV} style={{ marginLeft: '10px' }}>
          Download CSV
        </button>
      </div>

      {attendance_sheet.length === 0 ? (
        <p>No attendance records found for {selectedDate}.</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Student Name</th>
                {/* Dynamically create a column for each lecture time */}
                {lecture_times.map((time) => (
                  <th key={time} style={{ textAlign: 'center' }}>{time}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {attendance_sheet.map((student) => (
                <tr key={student.name}>
                  <td>{student.name}</td>
                  {/* Map student's status for each time slot */}
                  {student.statuses.map((record) => (
                    <td key={record.time} className="status-cell">
                      <span className={record.status === 'Present' ? 'status-present' : 'status-absent'}>
                        {record.status === 'Present' ? '✔' : '✖'}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SheetsRecord;
