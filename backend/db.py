

from pymongo import MongoClient
from bson.objectid import ObjectId
from datetime import datetime
import numpy as np
from urllib.parse import quote_plus

# --- Database Connection (No changes here) ---
username = quote_plus("aditya")
password = quote_plus("pass@123")
uri = f"mongodb+srv://{username}:{password}@cluster0.pi6vwtu.mongodb.net/?appName=Cluster0"

try:
    client = MongoClient(uri)
    db = client['face_attendance_system']
    students_collection = db['students']
    attendance_collection = db['daily_attendance'] 
    print("MongoDB connected successfully!")
except Exception as e:
    print(f"Error connecting to MongoDB: {e}")

# --- Student Data Operations ---
def add_student_embedding(name, embeddings):
    """Adds a new student with their face embeddings to the database."""
    avg_embedding = np.mean(embeddings, axis=0).tolist()
    student_data = {
        "name": name,
        "embeddings": embeddings, 
        "avg_embedding": avg_embedding,
        "created_at": datetime.utcnow()
    }
    result = students_collection.insert_one(student_data)
    return result.inserted_id

def get_all_student_embeddings():
    """Retrieves the name and average embedding of all students."""
    # This function is NO LONGER USED for recognition, 
    # but we'll leave it in case it's useful for other things.
    students = students_collection.find({}, {"name": 1, "avg_embedding": 1})
    return list(students)

# --- NEW FUNCTION ---
def get_all_student_training_data():
    """
    Fetches all individual embeddings and their labels (student_id)
    to be used for training the KNN model.
    """
    X_train = [] # List of all embeddings
    y_train = [] # List of corresponding student_ids
    id_to_name_map = {} # Utility map to get names
    
    # Get all students, but only fetch the fields we need
    students = students_collection.find(
        {}, 
        {"name": 1, "embeddings": 1}
    )
    
    for student in students:
        student_id_str = str(student["_id"])
        student_name = student["name"]
        id_to_name_map[student_id_str] = student_name
        
        for embedding in student.get("embeddings", []):
            X_train.append(embedding)
            y_train.append(student_id_str)
            
    print(f"Loaded {len(X_train)} total embeddings for {len(id_to_name_map)} students.")
    return X_train, y_train, id_to_name_map

# --- Attendance Operations (No changes in this section) ---

def mark_student_attendance(student_id, student_name, lecture_timestamp):
    today_str = lecture_timestamp.strftime('%Y-%m-%d')
    lecture_time_str = lecture_timestamp.strftime('%H:%M') 

    query = {
        "student_id": ObjectId(student_id),
        "date": today_str
    }
    
    update = {
        "$setOnInsert": {
            "student_id": ObjectId(student_id),
            "student_name": student_name,
            "date": today_str
        },
        "$addToSet": {
            "lectures_present": lecture_time_str 
        }
    }
    attendance_collection.find_one_and_update(query, update, upsert=True)


def get_attendance_by_date(date_str=None):
    if date_str:
        try:
            target_date = datetime.strptime(date_str, '%Y-%m-%d')
        except ValueError:
            target_date = datetime.utcnow()
    else:
        target_date = datetime.utcnow()
        
    target_date_str = target_date.strftime('%Y-%m-%d')

    all_students = list(students_collection.find({}, {"_id": 1, "name": 1}))
    query = {"date": target_date_str}
    present_records_list = list(attendance_collection.find(query))
    
    present_map = {}
    for record in present_records_list:
        student_id_str = str(record['student_id'])
        present_map[student_id_str] = set(record.get('lectures_present', []))

    distinct_times = attendance_collection.distinct("lectures_present", query)
    all_lecture_times = sorted(list(distinct_times))

    attendance_sheet = []
    for student in all_students:
        student_id_str = str(student['_id'])
        student_record = {
            "name": student["name"],
            "statuses": []
        }
        
        student_present_times = present_map.get(student_id_str, set())

        for time_slot in all_lecture_times:
            status = "Present" if time_slot in student_present_times else "Absent"
            student_record["statuses"].append({
                "time": time_slot,
                "status": status
            })
            
        attendance_sheet.append(student_record)
        
    return {
        "lecture_times": all_lecture_times,
        "attendance_sheet": attendance_sheet
    }