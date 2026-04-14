import cv2
import numpy as np
from ultralytics import YOLO
from deepface import DeepFace
from scipy.spatial.distance import cosine
import base64
# --- NEW IMPORTS ---
from db import get_all_student_training_data
from sklearn.neighbors import KNeighborsClassifier
# from scipy.stats import mode # <-- NO LONGER NEEDED

# --- Load Models (YOLO, etc.) ---
try:
    yolo_model = YOLO('yolov8n-face.pt') 
except Exception as e:
    print(f"Error loading YOLO model: {e}")

# --- KNN Model (Global Variables) ---
knn_model = None
student_id_to_name = {}

def load_recognition_model():
    """
    Loads all student embeddings from the DB and trains the KNN model.
    This function is called on startup and every time a new student is added.
    """
    global knn_model, student_id_to_name
    
    X_train, y_train, id_map = get_all_student_training_data()
    
    if not X_train:
        print("Warning: No students found in database. KNN model is not trained.")
        knn_model = None
        student_id_to_name = {}
        return

    # Update the global id-to-name map
    student_id_to_name = id_map
    
    # Initialize and train the KNN classifier
    # n_neighbors=5: This means predict() will use 5 neighbors for its vote.
    # metric='cosine': We use cosine distance, as it's best for embeddings.
    knn_model = KNeighborsClassifier(n_neighbors=5, metric='cosine')
    knn_model.fit(X_train, y_train)
    
    print("KNN recognition model trained successfully (k=5, alignment=on).")


# --- Image Functions (No changes here) ---

def decode_image(image_data_url):
    """Decodes a base64 image data URL into an OpenCV image."""
    encoded_data = image_data_url.split(',')[1]
    nparr = np.frombuffer(base64.b64decode(encoded_data), np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    return img

def detect_and_crop_face(image):
    """
    Detects the largest face in an image using YOLO and returns the cropped face.
    Adds padding to ensure the whole face is captured.
    Returns None if no face is detected.
    """
    results = yolo_model(image, verbose=False)
    boxes = results[0].boxes
    
    if len(boxes) == 0:
        print("ADD-FACE (Warning): No face detected in image.")
        return None

    largest_box = None
    max_area = 0
    for box in boxes:
        x1, y1, x2, y2 = map(int, box.xyxy[0])
        area = (x2 - x1) * (y2 - y1)
        if area > max_area:
            max_area = area
            largest_box = (x1, y1, x2, y2)
    
    if largest_box:
        x1, y1, x2, y2 = largest_box
        padding = 30
        h, w, _ = image.shape
        x1_pad = max(0, x1 - padding)
        y1_pad = max(0, y1 - padding)
        x2_pad = min(w, x2 + padding)
        y2_pad = min(h, y2 + padding)
        
        cropped_face = image[y1_pad:y2_pad, x1_pad:x2_pad]
        return cropped_face
    
    return None

def augment_image(cropped_face):
    """
    Applies several augmentations to a single cropped face image
    and returns a list of augmented images.
    """
    augmented_images = []
    augmented_images.append(cropped_face) # 1. Original
    try:
        gray = cv2.cvtColor(cropped_face, cv2.COLOR_BGR2GRAY)
        gray_3c = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
        augmented_images.append(gray_3c) # 2. Grayscale
    except cv2.error as e:
        print(f"Warning: Grayscale conversion failed. Skipping. Error: {e}")
    augmented_images.append(cv2.flip(cropped_face, 1)) # 3. Flipped
    augmented_images.append(cv2.convertScaleAbs(cropped_face, alpha=1.0, beta=40.0)) # 4. Brighter
    augmented_images.append(cv2.convertScaleAbs(cropped_face, alpha=1.0, beta=-40.0)) # 5. Darker
    augmented_images.append(cv2.GaussianBlur(cropped_face, (5, 5), 0)) # 6. Blur
    
    return augmented_images

def get_face_embeddings(image):
    """
    Extracts face embeddings from a single (ideally cropped) face image.
    Uses RetinaFace for alignment.
    """
    try:
        # We pass the pre-cropped image, but let retinaface
        # find and align the face *within* that crop.
        embeddings = DeepFace.represent(
            img_path=image, 
            model_name='ArcFace', 
            enforce_detection=True,
            detector_backend='retinaface'
        )
        if isinstance(embeddings, list) and len(embeddings) > 0:
            return embeddings[0]['embedding']
        else:
            return embeddings['embedding']
    except Exception as e:
        # This will fire if retinaface can't find a face
        print(f"DeepFace (retinaface) could not align face: {e}")
        return None

# --- HEAVILY MODIFIED RECOGNITION FUNCTION ---
def recognize_faces(image):
    """
    Detects faces, extracts embeddings, and uses the KNN model
    to recognize them against all stored embeddings.
    """
    global knn_model, student_id_to_name
    
    # If no students are in the DB, the model won't be loaded
    if knn_model is None:
        print("Recognition skipped: KNN model is not trained.")
        return []

    # Apply confidence thresholding at the source
    detected_faces = yolo_model(image, verbose=False, conf=0.6)
    recognized_students = []
    
    h, w, _ = image.shape
    padding = 30 # Use the same padding as registration

    for result in detected_faces:
        for box in result.boxes:
            # 1. Get padded crop (consistent with registration)
            x1, y1, x2, y2 = map(int, box.xyxy[0])
            x1_pad = max(0, x1 - padding)
            y1_pad = max(0, y1 - padding)
            x2_pad = min(w, x2 + padding)
            y2_pad = min(h, y2 + padding)
            
            cropped_face = image[y1_pad:y2_pad, x1_pad:x2_pad]
            if cropped_face.size == 0:
                continue
            
            # 2. Get ALIGNED embedding for the live face
            live_embedding = get_face_embeddings(cropped_face)
            if live_embedding is None:
                continue

            # --- START FIX (SIMPLIFIED LOGIC) ---
            try:
                # 1. Get the distances of the 5 closest neighbors
                distances, indices = knn_model.kneighbors([live_embedding])
                
                # 2. Get the distance of the *single closest* neighbor
                closest_distance = distances[0][0]

                # 3. Check if this closest neighbor is within our threshold
                if closest_distance < 0.4:
                    
                    # 4. If it is, let the model PREDICT the winner of the k=5 vote.
                    # predict() automatically does the voting based on n_neighbors=5.
                    matched_student_id = knn_model.predict([live_embedding])[0]
                    
                    # 5. Get the name from our global map
                    matched_student_name = student_id_to_name.get(matched_student_id)
                    
                    if matched_student_name:
                        recognized_students.append({
                            "student_id": matched_student_id,
                            "student_name": matched_student_name
                        })
                        
            except Exception as e:
                print(f"Error during KNN prediction: {e}")
            # --- END FIX ---

    return recognized_students


# --- LOAD MODEL ON STARTUP ---
# This runs once when the file is imported by app.py
load_recognition_model()