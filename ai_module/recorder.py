import cv2
import time
import os
from collections import deque

class VideoRecorder:
    def __init__(self, buffer_seconds=15, fps=20.0, output_dir="recordings"):
        self.fps = fps
        self.buffer_size = int(buffer_seconds * fps)
        self.frame_buffer = deque(maxlen=self.buffer_size)
        self.output_dir = output_dir
        self.is_recording = False
        self.video_writer = None
        self.after_motion_frames = 0
        self.max_after_frames = int(buffer_seconds * fps)
        
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)

    def add_frame(self, frame, motion_detected):
        # Always add the current frame to the circular buffer
        self.frame_buffer.append(frame.copy())

        if motion_detected and not self.is_recording:
            self.start_recording()

        if self.is_recording:
            self.video_writer.write(frame)
            self.after_motion_frames += 1
            
            # Stop recording after 15 seconds of post-motion footage
            if self.after_motion_frames >= self.max_after_frames:
                self.stop_recording()

    def start_recording(self):
        self.is_recording = True
        self.after_motion_frames = 0
        
        timestamp = time.strftime("%Y%m%d-%H%M%S")
        filename = os.path.join(self.output_dir, f"event_{timestamp}.mp4")
        
        # Define codec and create VideoWriter
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        h, w, _ = self.frame_buffer[0].shape
        self.video_writer = cv2.VideoWriter(filename, fourcc, self.fps, (w, h))

        # IMPORTANT: Write the 15 seconds of buffered "pre-motion" frames first
        for buf_frame in self.frame_buffer:
            self.video_writer.write(buf_frame)
            
        print(f"Started recording: {filename}")
        return filename

    def stop_recording(self):
        if self.video_writer:
            self.video_writer.release()
        self.is_recording = False
        print("Recording saved.")