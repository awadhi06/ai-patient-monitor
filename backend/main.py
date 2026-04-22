from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import json
import os

app = FastAPI()

# 1. Create folders if they don't exist
for folder in ["data", "recordings"]:
    if not os.path.exists(folder):
        os.makedirs(folder)

# 2. Mount the recordings folder (This makes the videos accessible via URL)
app.mount("/recordings", StaticFiles(directory="recordings"), name="recordings")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

PATIENTS_FILE = "data/patients.json"
EVENTS_FILE = "data/events.json"

def read_json(path):
    if not os.path.exists(path): return []
    try:
        with open(path, 'r') as f: return json.load(f)
    except: return []

def write_json(path, data):
    with open(path, 'w') as f: json.dump(data, f, indent=4)

@app.get("/patients")
def get_patients(): return read_json(PATIENTS_FILE)

@app.post("/patients/add")
def add_patient(patient: dict):
    data = read_json(PATIENTS_FILE)
    data.append(patient)
    write_json(PATIENTS_FILE, data)
    return {"status": "success"}

@app.delete("/patients/{patient_id}")
def delete_patient(patient_id: str):
    data = [p for p in read_json(PATIENTS_FILE) if p.get('id') != patient_id]
    write_json(PATIENTS_FILE, data)
    return {"status": "success"}

@app.get("/events")
def get_events(): return read_json(EVENTS_FILE)

@app.post("/events/log")
def log_event(event: dict):
    data = read_json(EVENTS_FILE)
    data.append(event)
    write_json(EVENTS_FILE, data)
    return {"status": "success"}

@app.delete("/events/{index}")
def delete_single_event(index: int):
    data = read_json(EVENTS_FILE)
    if 0 <= index < len(data):
        data.pop(index)
        write_json(EVENTS_FILE, data)
    return {"status": "success"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)