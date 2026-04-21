import cv2
import time
import requests
import os
from datetime import datetime
from ai_module.detector import PatientMonitor
from ai_module.recorder import VideoRecorder
from ai_module.bpm_service import BPMService

def run_system():
    cap = cv2.VideoCapture(0)
    monitor = PatientMonitor()
    recorder = VideoRecorder(buffer_seconds=15, fps=20)
    bpm_monitor = BPMService(csv_path="data/BPM.csv")
    
    # 1. ROI SETUP
    ret, init_frame = cap.read()
    if ret:
        monitor.select_roi(init_frame)

    is_actively_recording = False

    print("--- System Running: Monitoring ROI ---")

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret: break

        # 2. PROCESS FRAME
        motion_active, processed_frame = monitor.process_frame(frame)
        current_bpm = bpm_monitor.get_current_bpm()
        
        # 3. HANDLE VIDEO RECORDING
        # This returns the file path only when a 30s clip is done saving
        video_path = recorder.add_frame(frame, motion_active)

        # 4. INSTANT NOTIFICATION (Triggered when motion starts)
        if motion_active and not is_actively_recording:
            is_actively_recording = True
            print("(!) ALERT: Motion detected. Updating Dashboard...")
            try:
                requests.post("http://localhost:8000/events/log", json={
                    "patient_id": "P001",
                    "timestamp": datetime.now().strftime("%H:%M:%S"),
                    "bpm": current_bpm,
                    "video_path": "RECORDING_IN_PROGRESS"
                }, timeout=1)
            except: 
                print("Backend Offline")

        # 5. VIDEO READY (Update dashboard with the actual file)
        if video_path:
            is_actively_recording = False # Reset so we can detect a NEW event later
            print(f"--- Video Clip Saved: {video_path} ---")
            try:
                requests.post("http://localhost:8000/events/log", json={
                    "patient_id": "P001",
                    "timestamp": datetime.now().strftime("%H:%M:%S"),
                    "bpm": current_bpm,
                    "video_path": video_path
                }, timeout=1)
            except: pass

        # 6. RESET RECORDING STATUS IF MOTION STOPS
        # If the recorder has finished its 30s cycle, we are ready for the next alert
        if not recorder.is_recording:
            is_actively_recording = False

        cv2.imshow("AI Monitor Feed", processed_frame)
        if cv2.waitKey(1) & 0xFF == ord('q'): break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    run_system()