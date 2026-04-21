import pandas as pd
import time

class BPMService:
    def __init__(self, csv_path="data/BPM.csv", column="T1"):
        # We must set start_time inside __init__
        self.start_time = time.time() 
        try:
            self.df = pd.read_csv(csv_path)
            self.data = self.df[column].tolist()
            self.data_length = len(self.data)
            print(f"BPM Service loaded with {self.data_length} data points.")
        except Exception as e:
            print(f"Error loading CSV: {e}")
            # Fallback data so it doesn't crash
            self.data = [75, 76, 78, 80]
            self.data_length = len(self.data)

    def get_current_bpm(self):
        elapsed = int(time.time() - self.start_time)
        index = elapsed % self.data_length
        return round(self.data[index], 2)