import face_recognition
import cv2
import os
import glob
import numpy as np
import pickle

class SimpleFacerect:
    def __init__(self):
        self.known_face_encodings = []
        self.known_face_names = []
        self.frame_resizing = 0.25 # Resize frame for faster speed

    def load_encoding_images(self, images_path):
        # Load Images
        all_img_paths = glob.glob(os.path.join(images_path, "*.*"))
        print("{} encoding images found.".format(len(all_img_paths)))

        # Cache file configuration in Face directory
        cache_dir = os.path.dirname(images_path) if os.path.isdir(images_path) else os.path.dirname(os.path.abspath(images_path))
        cache_path = os.path.join(cache_dir, "encodings_cache.pkl")
        
        cache = {}
        if os.path.exists(cache_path):
            try:
                with open(cache_path, "rb") as f:
                    cache = pickle.load(f)
                print("Loaded encodings cache with {} entries.".format(len(cache)))
            except Exception as e:
                print("Warning: failed to load encodings cache:", e)

        cache_updated = False
        valid_extensions = {'.jpg', '.jpeg', '.png', '.webp', '.bmp'}

        for img_path in all_img_paths:
            basename = os.path.basename(img_path)
            (filename, ext) = os.path.splitext(basename)
            
            if ext.lower() not in valid_extensions:
                continue

            try:
                mtime = os.path.getmtime(img_path)
            except Exception as e:
                print(f"Warning: could not get mtime for {img_path}: {e}")
                mtime = 0

            # Check cache
            if filename in cache and cache[filename].get("mtime") == mtime:
                img_encoding = cache[filename]["encoding"]
                self.known_face_encodings.append(img_encoding)
                self.known_face_names.append(filename)
                continue

            # Cache miss or modified file
            img = cv2.imread(img_path)
            if img is None:
                print(f"Warning: cannot read image {img_path}. Skipping.")
                continue

            rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            img_encodings = face_recognition.face_encodings(rgb_img)
            if not img_encodings:
                print(f"Warning: no face found in {img_path}. Skipping.")
                continue

            img_encoding = img_encodings[0]
            self.known_face_encodings.append(img_encoding)
            self.known_face_names.append(filename)

            # Update cache
            cache[filename] = {
                "mtime": mtime,
                "encoding": img_encoding
            }
            cache_updated = True
            print(f"Computed and cached encoding for {filename}")

        # Clean up deleted images from cache
        active_filenames = {os.path.splitext(os.path.basename(p))[0] for p in all_img_paths}
        cache_keys = list(cache.keys())
        for key in cache_keys:
            if key not in active_filenames:
                del cache[key]
                cache_updated = True

        if cache_updated:
            try:
                with open(cache_path, "wb") as f:
                    pickle.dump(cache, f)
                print("Encodings cache updated and saved.")
            except Exception as e:
                print("Warning: failed to save encodings cache:", e)

        print("Encoding images loaded")

    def detect_known_faces(self, frame):
        small_frame = cv2.resize(frame, (0, 0), fx=self.frame_resizing, fy=self.frame_resizing)
        rgb_small_frame = cv2.cvtColor(small_frame, cv2.COLOR_BGR2RGB)
        face_locations = face_recognition.face_locations(rgb_small_frame)
        face_encodings = face_recognition.face_encodings(rgb_small_frame, face_locations)

        face_names = []
        for face_encoding in face_encodings:
            if not self.known_face_encodings:
                face_names.append("Unknown")
                continue

            matches = face_recognition.compare_faces(self.known_face_encodings, face_encoding)
            name = "Unknown"
            face_distances = face_recognition.face_distance(self.known_face_encodings, face_encoding)
            if len(face_distances) > 0:
                best_match_index = np.argmin(face_distances)
                if matches[best_match_index]:
                    name = self.known_face_names[best_match_index]
            face_names.append(name)

        # Convert coordinates back to original size
        face_locations = np.array(face_locations)
        face_locations = face_locations / self.frame_resizing
        return face_locations.astype(int), face_names