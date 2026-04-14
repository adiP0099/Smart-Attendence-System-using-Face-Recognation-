

from flask import Flask, request, jsonify
from flask_cors import CORS
from db import add_student_embedding, mark_student_attendance, get_attendance_by_date
from face_processing import (
    decode_image, 
    get_face_embeddings, 
    recognize_faces, 
    detect_and_crop_face,
    augment_image,
    load_recognition_model
)
import numpy as np
from datetime import datetime

app = Flask(__name__)
CORS(app) # Enable Cross-Origin Resource Sharing

@app.route('/receive-face', methods=['POST'])
def receive_face():
    """Receives a captured image, recognizes faces, and updates attendance."""
    data = request.json
    image_data_url = data.get('image')

    if not image_data_url:
        return jsonify({"status": "error", "message": "No image data provided"}), 400

    lecture_timestamp = datetime.utcnow()
    
    image = decode_image(image_data_url)
    
    # This list might have duplicates, e.g.:
    # [{"id": "1", "name": "Aditya"}, {"id": "2", "name": "Atharva"}, {"id": "1", "name": "Aditya"}]
    all_detections = recognize_faces(image)

    # --- START FIX: De-duplicate the list ---
    # We use a dictionary keyed by student_id to automatically handle duplicates.
    unique_students_map = {}
    for student in all_detections:
        # If "Aditya" (id "1") appears twice, this will just
        # overwrite the entry in the map, which is fine.
        unique_students_map[student['student_id']] = student
    
    # Now, we get the values (the student objects) from the map.
    # This list is now guaranteed to have only unique students.
    unique_recognized_students = list(unique_students_map.values())
    # --- END FIX ---


    # --- Print to console logic (NOW USES THE CLEAN LIST) ---
    if unique_recognized_students:
        student_names = [s['student_name'] for s in unique_recognized_students]
        print(f"[RECOGNITION]: Detected {len(student_names)} known face(s): {', '.join(student_names)}")
    else:
        print("[RECOGNITION]: No known faces were recognized in this image.")

    
    # --- Mark attendance (NOW USES THE CLEAN LIST) ---
    for student in unique_recognized_students:
        mark_student_attendance(
            student['student_id'], 
            student['student_name'], 
            lecture_timestamp
        )

    today_str = lecture_timestamp.strftime('%Y-%m-%d')
    updated_sheet = get_attendance_by_date(today_str)
    return jsonify(updated_sheet)

# --- (No other changes below this line) ---

@app.route('/add-face', methods=['POST'])
def add_face():
    """
    Receives 5 images, detects the face in each, augments each face,
    extracts embeddings from all augmented versions, and adds to DB.
    """
    data = request.json
    name = data.get('name')
    images_data_urls = data.get('images', [])

    if not name or len(images_data_urls) != 5:
        return jsonify({"status": "retry", "message": "Name and 5 images are required"}), 400

    all_embeddings = []
    faces_detected_count = 0
    
    for img_url in images_data_urls:
        image = decode_image(img_url)
        
        cropped_face = detect_and_crop_face(image)
        
        if cropped_face is not None and cropped_face.size > 0:
            faces_detected_count += 1
            augmented_faces = augment_image(cropped_face)
            
            for aug_face in augmented_faces:
                embedding = get_face_embeddings(aug_face)
                if embedding:
                    all_embeddings.append(embedding)
        else:
            print(f"ADD-FACE: Skipping one image for {name}, face not found or crop failed.")


    if faces_detected_count < 3:
        return jsonify({
            "status": "retry", 
            "message": f"Could only detect a face in {faces_detected_count}/5 images. Please recapture in better lighting."
        }), 400
        
    if len(all_embeddings) > 0:
        print(f"ADD-FACE: Storing {len(all_embeddings)} total embeddings for {name} from {faces_detected_count} base images.")
        
        add_student_embedding(name, all_embeddings)
        
        print("Reloading recognition model with new student...")
        load_recognition_model()
        
        return jsonify({"status": "ok"})
    else:
        return jsonify({
            "status": "retry", 
            "message": "Could not extract any face features. Please try again in better lighting."
        }), 400

@app.route('/attendance', methods=['GET'])
def get_attendance():
    """Returns the attendance sheet for the current day."""
    date_query = request.args.get('date') 
    sheet = get_attendance_by_date(date_query)
    return jsonify(sheet)

if __name__ == '__main__':
    print("Running....")
    app.run(debug=True, port=5000)