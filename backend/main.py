from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json
import os

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

PATIENTS_FILE = "data/patients.json"
EVENTS_FILE = "data/events.json"

# --- DATABASE HELPERS ---
def read_json(path):
    try:
        with open(path, 'r') as f:
            return json.load(f)
    except: return []

def write_json(path, data):
    with open(path, 'w') as f:
        json.dump(data, f, indent=4)

# --- API ENDPOINTS ---
@app.get("/patients")
def get_patients():
    return read_json(PATIENTS_FILE)

@app.post("/patients/add")
def add_patient(patient: dict):
    data = read_json(PATIENTS_FILE)
    data.append(patient)
    write_json(PATIENTS_FILE, data)
    return {"status": "success"}

@app.get("/events")
def get_events():
    return read_json(EVENTS_FILE)

@app.post("/events/log")
def log_event(event: dict):
    data = read_json(EVENTS_FILE)
    data.append(event)
    write_json(EVENTS_FILE, data)
    return {"status": "success"}

@app.delete("/events/clear")
def clear_events():
    write_json(EVENTS_FILE, []) # This actually clears the alerts
    return {"status": "cleared"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

    # Add this to your existing backend/main.py
@app.delete("/patients/{patient_id}")
def delete_patient(patient_id: str):
    data = read_json(PATIENTS_FILE)
    # Keep everyone EXCEPT the person we want to delete
    updated_data = [p for p in data if p['id'] != patient_id]
    write_json(PATIENTS_FILE, updated_data)
    return {"status": "success"}