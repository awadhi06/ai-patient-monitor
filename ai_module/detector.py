import cv2
import numpy as np
import mediapipe as mp

class PatientMonitor:
    def __init__(self):
        self.mp_pose = mp.solutions.pose
        self.pose = self.mp_pose.Pose(min_detection_confidence=0.5)
        self.prev_roi_gray = None
        self.roi_coords = None # [x, y, w, h]
        self.threshold = 5 
        self.min_area = 20 # Minimum pixels to trigger micro-movement

    def select_roi(self, frame):
        """Allows user to manually select the area to monitor."""
        print("SELECT ROI: Drag a box over the patient and press ENTER.")
        roi = cv2.selectROI("Select Patient Area", frame, fromCenter=False, showCrosshair=True)
        cv2.destroyWindow("Select Patient Area")
        if roi[2] > 0 and roi[3] > 0:
            self.roi_coords = roi
            print(f"Monitoring Area Set: {self.roi_coords}")

    def process_frame(self, frame):
        # 1. Human Detection (Always runs on full frame)
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.pose.process(rgb_frame)
        is_human_present = True if results.pose_landmarks else False

        motion_detected = False
        
        # 2. Micro-movement Detection (Only runs inside ROI)
        if self.roi_coords:
            x, y, w, h = [int(v) for v in self.roi_coords]
            roi_frame = frame[y:y+h, x:x+w]
            
            # Process ROI for movement
            gray_roi = cv2.cvtColor(roi_frame, cv2.COLOR_BGR2GRAY)
            gray_roi = cv2.GaussianBlur(gray_roi, (21, 21), 0)

            if self.prev_roi_gray is not None:
                # Difference only inside the box
                delta = cv2.absdiff(self.prev_roi_gray, gray_roi)
                thresh = cv2.threshold(delta, self.threshold, 255, cv2.THRESH_BINARY)[1]
                motion_pixel_count = np.sum(thresh == 255)
                
                if motion_pixel_count > self.min_area:
                    motion_detected = True
                    # Draw green mask inside the ROI
                    roi_frame[thresh == 255] = [0, 255, 0]
            
            self.prev_roi_gray = gray_roi
            # Draw the ROI box on the main frame
            cv2.rectangle(frame, (x, y), (x+w, y+h), (255, 0, 0), 2)
            cv2.putText(frame, "MONITORING ZONE", (x, y-10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 0, 0), 2)

        return (motion_detected and is_human_present), frame