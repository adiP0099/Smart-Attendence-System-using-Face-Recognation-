// import React, { useRef, useState, useEffect } from 'react';
// import axios from 'axios';

// const AddFace = () => {
//   const videoRef = useRef(null);
//   const canvasRef = useRef(null);
//   const [name, setName] = useState('');
//   const [images, setImages] = useState([]);

//   useEffect(() => {
//     const startCamera = async () => {
//       try {
//         const stream = await navigator.mediaDevices.getUserMedia({ video: true });
//         if (videoRef.current) {
//           videoRef.current.srcObject = stream;
//         }
//       } catch (err) {
//         console.error("Error accessing camera: ", err);
//       }
//     };
//     startCamera();
//   }, []);

//   const captureImage = () => {
//     if (images.length < 5 && videoRef.current && canvasRef.current) {
//       const context = canvasRef.current.getContext('2d');
//       context.drawImage(videoRef.current, 0, 0, 640, 480);
//       const image = canvasRef.current.toDataURL('image/jpeg');
//       setImages(prevImages => [...prevImages, image]);
//     }
//   };

//   const handleSubmit = async () => {
//     if (images.length === 5 && name.trim()) {
//       try {
//         const response = await axios.post('http://127.0.0.1:5000/add-face', { name, images });
//         if (response.data.status === 'ok') {
//           alert('Face added successfully!');
//           setName('');
//           setImages([]);
//         } else {
//           alert(`Failed to add face: ${response.data.message}`);
//         }
//       } catch (error) {
//         console.error('Error adding face:', error);
//         alert('An error occurred while adding the face.');
//       }
//     } else {
//       alert('Please enter a name and capture 5 images.');
//     }
//   };

//   return (
//     <div>
//       <h2>Add New Student</h2>
//       <video ref={videoRef} autoPlay playsInline muted style={{ width: '640px', height: '480px', border: '1px solid black' }}></video>
//       <canvas ref={canvasRef} width="640" height="480" style={{ display: 'none' }}></canvas>
//       <div>
//         <input
//           type="text"
//           placeholder="Enter Student Name"
//           value={name}
//           onChange={(e) => setName(e.target.value)}
//         />
//         <button onClick={captureImage} disabled={images.length >= 5}>
//           Capture Image ({images.length}/5)
//         </button>
//         <button onClick={handleSubmit}>Add Student</button>
//       </div>
//       <div>
//         {images.map((image, index) => (
//           <img key={index} src={image} alt={`capture-${index}`} width="128" />
//         ))}
//       </div>
//     </div>
//   );
// };

// export default AddFace;


import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';

const AddFace = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [name, setName] = useState('');
  const [images, setImages] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing camera: ", err);
        setMessage("Error accessing camera. Please check permissions.");
      }
    };
    startCamera();
  }, []);

  const captureImage = () => {
    if (images.length < 5 && videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      context.drawImage(videoRef.current, 0, 0, 640, 480);
      const image = canvasRef.current.toDataURL('image/jpeg');
      setImages(prevImages => [...prevImages, image]);
      setMessage('');
    }
  };

  const handleSubmit = async () => {
    if (images.length === 5 && name.trim()) {
      setMessage('Processing... please wait.');
      try {
        const response = await axios.post('http://127.0.0.1:5000/add-face', { name, images });
        
        if (response.data.status === 'ok') {
          setMessage('Student added successfully!');
          setName('');
          setImages([]);
        } else {
          setMessage(`Failed to add face: ${response.data.message}. Please try again.`);
        }
      } catch (error) {
        console.error('Error adding face:', error);
        setMessage('An error occurred. Please check the console and try again.');
      }
    } else {
      setMessage('Please enter a name and capture all 5 images.');
    }
  };

  return (
    <div className="card add-face-container">
      <h2>Add New Student</h2>
      <div className="video-wrapper2">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          width="40" 
          height="80"
        ></video>
      </div>
      <canvas ref={canvasRef} width="640" height="480" style={{ display: 'none' }}></canvas>
      
      <div className="capture-gallery">
        {images.map((image, index) => (
          <img key={index} src={image} alt={`capture-${index}`} />
        ))}
        {/* Placeholders */}
        {Array(5 - images.length).fill(0).map((_, index) => (
          <div key={index} style={{ width: '128px', height: '96px', border: '2px dashed #ccc', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ccc', borderRadius: '8px' }}>
            {images.length + index + 1}
          </div>
        ))}
      </div>

      <div className="form-group" style={{ width: '100%', maxWidth: '640px' }}>
        <label htmlFor="student-name">Student Name</label>
        <input
          id="student-name"
          type="text"
          placeholder="Enter Student Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <button onClick={captureImage} disabled={images.length >= 5} className="primary">
          Capture Image ({images.length}/5)
        </button>
        <button onClick={handleSubmit} disabled={images.length !== 5 || !name.trim()}>
          Add Student
        </button>
      </div>
      
      {message && <p>{message}</p>}
    </div>
  );
};

export default AddFace;