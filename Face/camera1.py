import cv2
import time
from datetime import datetime, timedelta
from pathlib import Path
import re
from typing import Optional, List, Tuple, Set
import numpy as np

# Google Sheets imports
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

# MongoDB imports
from pymongo import MongoClient

# Local imports
try:
    from SimpleFacerect import SimpleFacerect
except ImportError:
    print("❌ SimpleFacerect not found. Install with: pip install SimpleFacerect")
    exit(1)


class FaceAttendanceSystem:
    """Main class for face attendance system with Google Sheets integration."""
    
    # Constants
    ATTENDANCE_PRESENT = "Present"
    ATTENDANCE_LATE = "Late"
    ATTENDANCE_ABSENT = "Absent"
    VALID_STATUSES = {ATTENDANCE_PRESENT, ATTENDANCE_LATE, ATTENDANCE_ABSENT}
    
    TIME_CUTOFF = datetime.strptime("14:05", "%H:%M").time()
    LATE_DURATION_MINUTES = 3
    TIMEOUT_SECONDS = 3600
    MAX_ROWS = 100
    START_ROW = 3
    DATE_RANGE = "B2:I2"
    PERCENTAGE_COLUMN = 10
    PERCENTAGE_COL_LETTER = "J"
    STATUS_SCORES = {
        ATTENDANCE_PRESENT: 1.0,
        ATTENDANCE_LATE: 0.5,
        ATTENDANCE_ABSENT: 0.0,
    }
    PERCENTAGE_HEADER = "Percentage"
    
    def __init__(self):
        self.base_dir = Path(__file__).parent
        self.setup_config()
        self.service = None
        self.all_sheets = []
        self.sfr = None
        self.cap = None
        self.camera_idx = None
    
    def setup_config(self):
        """Setup configuration with dynamic spreadsheet selection."""
        # Course to Spreadsheet ID Mapping
        self.SHEET_CONFIG = {
            "BSc Computer Science": "1UR0Zw643YRMOd8VvXUx8pgrYtcpFI6Y3ycvGNApLUrs",
            "B.Com": "1v7BF_57vWOMl-FVd1Jqky5k20IyzEBWddOGnTOMofko",
            "BFA": "1O_G1mSjX0nUP6mUnbeodyj4-KQRFnMePWLsUn1SGt94"
        }
        
        # Get course from command line argument, default to BSc CS
        import sys
        self.course = sys.argv[1] if len(sys.argv) > 1 else "BSc Computer Science"
        
        if self.course not in self.SHEET_CONFIG:
            print(f"⚠️ Warning: Course '{self.course}' not found. Defaulting to BSc CS.")
            self.course = "BSc Computer Science"

        self.spreadsheet_id = self.SHEET_CONFIG[self.course]
        self.credentials_path = self.base_dir / "credentials.json"
        self.token_path = self.base_dir / "token.json"
        self.images_path = Path(r"D:\VS\SMS with Face\PROJECT\Face\images")
        
        # MongoDB setup
        self.mongo_client = MongoClient("mongodb://127.0.0.1:27017/")
        self.db = self.mongo_client["sms_db"]
        self.students_collection = self.db["students"]
        
        # SMS notification is disabled
    
    def _extract_spreadsheet_id(self, url: str) -> str:
        match = re.search(r"/d/([a-zA-Z0-9-_]+)", url)
        if not match:
            raise ValueError(f"Invalid spreadsheet URL: {url}")
        return match.group(1)
    
    def _extract_sheet_gid(self, url: str) -> Optional[int]:
        match = re.search(r"[&?]gid=(\d+)", url)
        return int(match.group(1)) if match else None
    
    def _get_service(self) -> 'googleapiclient.discovery.Resource':
        """Authenticate and return Google Sheets service."""
        scopes = ["https://www.googleapis.com/auth/spreadsheets"]
        
        creds = None
        if self.token_path.exists():
            creds = Credentials.from_authorized_user_file(str(self.token_path), scopes)
        
        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
            else:
                if not self.credentials_path.exists():
                    raise FileNotFoundError(f"Missing {self.credentials_path}")
                flow = InstalledAppFlow.from_client_secrets_file(str(self.credentials_path), scopes)
                creds = flow.run_local_server(port=0)
            
            with open(self.token_path, "w") as f:
                f.write(creds.to_json())
        
        return build("sheets", "v4", credentials=creds, static_discovery=True)
    
    def initialize(self) -> bool:
        """Initialize all components."""
        print(f"🚀 Initializing Face Attendance System for: {self.course}")
        
        # Camera initialized first to display the feed and window immediately
        self.cap, self.camera_idx = self._init_camera()
        if not self.cap:
            return False
        
        cv2.namedWindow("Face Attendance", cv2.WINDOW_NORMAL)
        cv2.resizeWindow("Face Attendance", 720, 720)
        
        # Show visual feedback while connecting to Sheets
        self._show_loading_status("Connecting to Google Sheets...")
        
        # Google Sheets
        try:
            self.service = self._get_service()
            self.sheet = self.service.spreadsheets()
            self.all_sheets = self._get_all_sheets()
            print(f"✅ Google Sheets connected. Found sheets: {self.all_sheets}")
        except Exception as e:
            print(f"❌ Google Sheets error: {e}")
            return False
        
        # Show visual feedback while loading face models/encodings
        self._show_loading_status("Loading student face encodings...")
        
        # Face recognition
        try:
            self.sfr = SimpleFacerect()
            self.sfr.load_encoding_images(str(self.images_path))
            print("✅ Face recognition loaded")
        except Exception as e:
            print(f"❌ Face recognition error: {e}")
            return False
        
        return True
    
    def _init_camera(self) -> Tuple[Optional[cv2.VideoCapture], Optional[int]]:
        """Initialize camera with fallbacks, prioritizing primary camera index 0."""
        configs = [
            (0, 1280, 720),
            (0, 640, 480),
            (1, 640, 480),
            (2, 640, 480)
        ]
        
        for idx, w, h in configs:
            cap = cv2.VideoCapture(idx, cv2.CAP_DSHOW)
            if not cap.isOpened():
                continue
            
            cap.set(cv2.CAP_PROP_FRAME_WIDTH, w)
            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, h)
            cap.set(cv2.CAP_PROP_FPS, 30)
            cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
            
            ret, frame = cap.read()
            if ret and frame is not None:
                print(f"✅ Camera {idx} ({w}x{h})")
                return cap, idx
            cap.release()
        
        return None, None
    
    def _show_loading_status(self, message: str):
        """Show loading screen with a specific message."""
        if not self.cap:
            return
        ret, frame = self.cap.read()
        if ret and frame is not None:
            square_frame, _, _ = self._crop_square_center(frame)
            display_frame = square_frame.copy()
            overlay = display_frame.copy()
            cv2.rectangle(overlay, (0, 0), (display_frame.shape[1], display_frame.shape[0]), (20, 20, 20), -1)
            cv2.addWeighted(overlay, 0.7, display_frame, 0.3, 0, display_frame)
            
            text_title = "NISH AI Attendance System"
            # Draw header
            cv2.putText(display_frame, text_title, (20, 35), cv2.FONT_HERSHEY_DUPLEX, 0.6, (255, 255, 255), 1, cv2.LINE_AA)
            
            # Draw current loading status message in center
            h, w = display_frame.shape[:2]
            font = cv2.FONT_HERSHEY_DUPLEX
            (tw, th), _ = cv2.getTextSize(message, font, 0.45, 1)
            cv2.putText(display_frame, message, ((w - tw) // 2, h // 2), font, 0.45, (46, 204, 250), 1, cv2.LINE_AA)
            
            # Pulse dot
            pulse_radius = int(5 + 2 * np.sin(time.time() * 5))
            cv2.circle(display_frame, (w // 2, h // 2 + 30), pulse_radius, (46, 204, 250), -1, cv2.LINE_AA)
            
            cv2.imshow("Face Attendance", display_frame)
            cv2.waitKey(10)
    
    def _get_all_sheets(self) -> List[str]:
        """Get all sheet titles from the spreadsheet."""
        metadata = self.sheet.get(spreadsheetId=self.spreadsheet_id).execute()
        return [s["properties"]["title"] for s in metadata["sheets"]]
    
    def _get_or_create_date_column(self, date_str: str, sheet_title: str) -> str:
        """Find or create date column in a specific sheet."""
        result = self.sheet.values().get(
            spreadsheetId=self.spreadsheet_id,
            range=f"{sheet_title}!{self.DATE_RANGE}"
        ).execute()
        
        row = result.get("values", [[]])[0]
        
        # Find existing date column
        for col_idx, cell in enumerate(row, 2):
            if str(cell).strip() == date_str:
                return self._col_letter(col_idx)
        
        # Find empty column
        for col_idx, cell in enumerate(row, 2):
            if not str(cell).strip():
                col_letter = self._col_letter(col_idx)
                self._update_cell(sheet_title, f"{col_letter}2", date_str)
                return col_letter
        
        # Add new column
        new_col = self._col_letter(len(row) + 2)
        self._update_cell(sheet_title, f"{new_col}2", date_str)
        return new_col
    
    def _col_letter(self, index: int) -> str:
        """Convert column index to letter."""
        letters = ""
        while index > 0:
            index, remainder = divmod(index - 1, 26)
            letters = chr(65 + remainder) + letters
        return letters
    
    def _update_cell(self, sheet_title: str, cell: str, value: str):
        """Update single cell."""
        self.sheet.values().update(
            spreadsheetId=self.spreadsheet_id,
            range=f"{sheet_title}!{cell}",
            valueInputOption="USER_ENTERED",
            body={"values": [[value]]}
        ).execute()
    
    def _find_student_row(self, name: str) -> Tuple[Optional[str], Optional[int]]:
        """Find student row by name across all sheets with robust spacing normalization."""
        normalized_name = " ".join(name.strip().lower().split())
        for sheet_title in self.all_sheets:
            result = self.sheet.values().get(
                spreadsheetId=self.spreadsheet_id,
                range=f"{sheet_title}!A{self.START_ROW}:A{self.MAX_ROWS}"
            ).execute()
            
            values = result.get("values", [])
            for row_idx, row in enumerate(values, self.START_ROW):
                if row and row[0].strip():
                    normalized_row_name = " ".join(row[0].strip().lower().split())
                    if normalized_row_name == normalized_name:
                        return sheet_title, row_idx
        return None, None
    
    def _get_status(self, now: datetime) -> str:
        """Determine attendance status based on arrival time and cutoff limits."""
        current_time = now.time()
        
        # Calculate late cutoff (TIME_CUTOFF + LATE_DURATION_MINUTES)
        temp_date = datetime.combine(datetime.today(), self.TIME_CUTOFF)
        late_cutoff_time = (temp_date + timedelta(minutes=self.LATE_DURATION_MINUTES)).time()
        
        if current_time <= self.TIME_CUTOFF:
            return self.ATTENDANCE_PRESENT
        elif current_time <= late_cutoff_time:
            return self.ATTENDANCE_LATE
        else:
            return self.ATTENDANCE_ABSENT
    
    def _crop_square_center(self, frame) -> Tuple['np.ndarray', int, int]:
        """Crop frame to centered square."""
        h, w = frame.shape[:2]
        side = min(h, w)
        x0, y0 = (w - side) // 2, (h - side) // 2
        return frame[y0:y0+side, x0:x0+side], x0, y0
    
    def _adjust_face_location(self, face_loc: Tuple[int, int, int, int], crop_x: int, crop_y: int) -> Tuple[int, int, int, int]:
        """Adjust face location for cropped frame."""
        y1, x2, y2, x1 = face_loc
        return (y1 - crop_y, x2 - crop_x, y2 - crop_y, x1 - crop_x)
    
    def _draw_corner_brackets(self, img, x1, y1, x2, y2, color, thickness=2, length=15):
        """Draw modern brackets around the detected face region."""
        # Top-left
        cv2.line(img, (x1, y1), (x1 + length, y1), color, thickness)
        cv2.line(img, (x1, y1), (x1, y1 + length), color, thickness)
        # Top-right
        cv2.line(img, (x2, y1), (x2 - length, y1), color, thickness)
        cv2.line(img, (x2, y1), (x2, y1 + length), color, thickness)
        # Bottom-left
        cv2.line(img, (x1, y2), (x1 + length, y2), color, thickness)
        cv2.line(img, (x1, y2), (x1, y2 - length), color, thickness)
        # Bottom-right
        cv2.line(img, (x2, y2), (x2 - length, y2), color, thickness)
        cv2.line(img, (x2, y2), (x2, y2 - length), color, thickness)

    def run(self):
        """Main attendance loop."""
        if not self.initialize():
            return
        
        marked_names: Set[str] = set()
        start_time = time.time()
        today_date = datetime.now().strftime("%d-%b-%Y")
        
        # Create date columns for all sheets beforehand
        sheet_date_cols = {}
        for sheet_title in self.all_sheets:
            sheet_date_cols[sheet_title] = self._get_or_create_date_column(today_date, sheet_title)
        
        last_detected_student = None
        
        print(f"\n🎥 Ready! ESC to quit | Timeout: {self.TIMEOUT_SECONDS}s")
        
        try:
            while True:
                ret, frame = self.cap.read()
                if not ret:
                    break
                
                square_frame, crop_x, crop_y = self._crop_square_center(frame)
                display_frame = square_frame.copy()
                
                # Face detection on the cropped display frame
                face_locations, face_names = self.sfr.detect_known_faces(square_frame)
                if face_locations is None:
                    face_locations = []
                
                if len(face_locations) > 0:
                    start_time = time.time()
                
                # Process faces
                for face_loc, name in zip(face_locations, face_names):
                    if name == "Unknown" or name in marked_names:
                        continue
                    
                    print(f"🎉 {name} detected!")
                    now = datetime.now()
                    status = self._get_status(now)
                    sheet_title, row = self._find_student_row(name)
                    
                    if sheet_title and row:
                        date_col = sheet_date_cols.get(sheet_title)
                        time_value = now.strftime('%I:%M %p')
                        self._update_cell(sheet_title, f"B{row}", time_value)
                        
                        status_with_time = f"{status} ({time_value})"
                        if date_col:
                            self._update_cell(sheet_title, f"{date_col}{row}", status_with_time)
                        print(f"✅ {name}: {status_with_time} (Sheet: {sheet_title})")
                        if status == self.ATTENDANCE_ABSENT:
                            self._send_absent_whatsapp(name, today_date)
                        marked_names.add(name)
                        last_detected_student = {"name": name, "time": time.time()}
                
                # Draw face boxes with status colors
                for face_loc, name in zip(face_locations, face_names):
                    top, right, bottom, left = face_loc
                    x1, y1, x2, y2 = left, top, right, bottom
                    if 0 <= x1 < display_frame.shape[1] and 0 <= y1 < display_frame.shape[0]:
                        if name == "Unknown":
                            color = (0, 0, 255)  # Red for unknown faces
                            label_text = "Unknown"
                        else:
                            color = (0, 255, 0)  # Green for known faces
                            label_text = f"{name} [VERIFIED]"

                        # Draw corner brackets
                        self._draw_corner_brackets(display_frame, x1, y1, x2, y2, color, thickness=3, length=20)
                        
                        # Draw sleek label background
                        (w_label, h_label), _ = cv2.getTextSize(label_text, cv2.FONT_HERSHEY_DUPLEX, 0.45, 1)
                        tag_y1 = max(y1 - 25, 0)
                        tag_y2 = tag_y1 + 20
                        
                        # Draw label background box (semi-transparent)
                        sub_img = display_frame[tag_y1:tag_y2, x1:x1 + w_label + 10]
                        if sub_img.size > 0:
                            rect = np.zeros(sub_img.shape, dtype=np.uint8)
                            rect[:] = color
                            cv2.addWeighted(rect, 0.75, sub_img, 0.25, 0, sub_img)
                        
                        # Text on top
                        cv2.putText(display_frame, label_text, (x1 + 5, tag_y1 + 14), 
                                    cv2.FONT_HERSHEY_DUPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)
                # Timeout check
                if time.time() - start_time > self.TIMEOUT_SECONDS:
                    print("⏰ Timeout reached")
                    break
                
                # --- Elegant Premium HUD Panels ---
                overlay = display_frame.copy()
                # Draw a dark, elegant semi-transparent overlay at the top (height: 55px)
                cv2.rectangle(overlay, (0, 0), (display_frame.shape[1], 55), (20, 20, 20), -1)
                # Draw a bottom status bar (height: 40px)
                cv2.rectangle(overlay, (0, display_frame.shape[0] - 40), (display_frame.shape[1], display_frame.shape[0]), (20, 20, 20), -1)
                cv2.addWeighted(overlay, 0.7, display_frame, 0.3, 0, display_frame)

                # --- TOP BAR DETAILS ---
                # Left side: pulsing status dot + title
                pulse_color = (46, 204, 113) if len(marked_names) > 0 else (46, 204, 250)
                pulse_radius = int(5 + 2 * np.sin(time.time() * 5))
                cv2.circle(display_frame, (20, 28), pulse_radius, pulse_color, -1, cv2.LINE_AA)
                cv2.circle(display_frame, (20, 28), pulse_radius + 3, pulse_color, 1, cv2.LINE_AA) # outer glow ring
                
                cv2.putText(display_frame, "NISH AI Attendance System", (38, 33), 
                            cv2.FONT_HERSHEY_DUPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)

                # --- BOTTOM BAR DETAILS ---
                # Left side: count of marked students
                marked_count_text = f"Verified: {len(marked_names)} present"
                cv2.putText(display_frame, marked_count_text, (15, display_frame.shape[0] - 15), 
                            cv2.FONT_HERSHEY_DUPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)

                # Right side: Close instruction
                countdown_text = "ESC to quit | Stop from web"
                (w_cnt, _), _ = cv2.getTextSize(countdown_text, cv2.FONT_HERSHEY_DUPLEX, 0.45, 1)
                cv2.putText(display_frame, countdown_text, (display_frame.shape[1] - w_cnt - 15, display_frame.shape[0] - 15), 
                            cv2.FONT_HERSHEY_DUPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)


                cv2.imshow("Face Attendance", display_frame)
                
                if cv2.waitKey(1) == 27:  # ESC
                    break
        
        finally:
            self._cleanup(marked_names, sheet_date_cols)
    
    def _load_env_config(self) -> dict:
        """Load configuration from server/.env if present."""
        env_path = self.base_dir.parent / "server" / ".env"
        config = {}
        if env_path.exists():
            with open(env_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        key, val = line.split("=", 1)
                        config[key.strip()] = val.strip().strip('"').strip("'")
        return config

    def _send_absent_whatsapp(self, student_name: str, date_str: str):
        """Send a WhatsApp notification to the parent of the absent student."""
        try:
            student = self.students_collection.find_one({"name": {"$regex": f"^{student_name}$", "$options": "i"}})
            if student and student.get("parentPhone"):
                parent_phone = student["parentPhone"]
                message = f"Dear Parent, this is to inform you that your ward, {student['name']}, was marked ABSENT today ({date_str}) in our AI Attendance System."
                
                # Format phone number for WhatsApp (ensure country code 91 for India if 10 digits)
                formatted_phone = parent_phone.strip()
                if len(formatted_phone) == 10:
                    formatted_phone = f"91{formatted_phone}"
                
                # Load configuration from server/.env
                env_config = self._load_env_config()
                whatsapp_api_url = env_config.get("WHATSAPP_API_URL", "")
                whatsapp_token = env_config.get("WHATSAPP_TOKEN", "")

                if whatsapp_api_url and whatsapp_token:
                    import urllib.request
                    import urllib.parse
                    
                    try:
                        # Call WhatsApp API
                        # Using form-urlencoded payload as supported by UltraMsg and Twilio
                        payload = {
                            'token': whatsapp_token,
                            'to': f"+{formatted_phone}",
                            'body': message
                        }
                        data = urllib.parse.urlencode(payload).encode('utf-8')
                        req = urllib.request.Request(whatsapp_api_url, data=data)
                        req.add_header('Content-Type', 'application/x-www-form-urlencoded')
                        
                        with urllib.request.urlopen(req, timeout=10) as response:
                            res_data = response.read().decode('utf-8')
                            print(f"✅ WhatsApp API Response: {res_data}")
                            print(f"💬 WhatsApp alert sent to parent phone: +{formatted_phone}")
                    except Exception as api_err:
                        print(f"❌ Failed to send WhatsApp via API: {api_err}")
                else:
                    print(f"💬 [Mock WhatsApp] To +{formatted_phone}:")
                    print(f"   \"{message}\"")
                    print(f"ℹ️ (Configure WHATSAPP_API_URL and WHATSAPP_TOKEN in server/.env for real delivery)")
            else:
                print(f"⚠️ Could not find parent phone for absent student: {student_name}")
        except Exception as e:
            print(f"❌ Failed to send WhatsApp alert for {student_name}: {e}")

    def _mark_absentees(self, marked_names: Set[str], sheet_date_cols: dict):
        """Mark undetected students as absent and send SMTP email to parents."""
        now = datetime.now()
        absent_count = 0
        marked_names_normalized = {" ".join(name.strip().lower().split()) for name in marked_names}
        today_date = now.strftime("%d-%b-%Y")
        
        def col_to_idx(col_str: str) -> int:
            idx = 0
            for char in col_str:
                idx = idx * 26 + (ord(char.upper()) - ord('A')) + 1
            return idx - 1

        for sheet_title in self.all_sheets:
            date_col = sheet_date_cols.get(sheet_title)
            if not date_col:
                continue
                
            date_col_idx = col_to_idx(date_col)
            
            result = self.sheet.values().get(
                spreadsheetId=self.spreadsheet_id,
                range=f"{sheet_title}!A{self.START_ROW}:Z{self.MAX_ROWS}"
            ).execute()
            
            values = result.get("values", [])
            for row_idx, row in enumerate(values, self.START_ROW):
                if row and row[0].strip():
                    student_name = row[0].strip()
                    student_name_normalized = " ".join(student_name.lower().split())
                    
                    current_status = ""
                    if len(row) > date_col_idx:
                        current_status = str(row[date_col_idx]).strip()
                    
                    if student_name_normalized not in marked_names_normalized:
                        # Only mark as absent and send email if they don't have any status recorded already
                        if not current_status or current_status.strip() == "":
                            time_value = now.strftime('%I:%M %p')
                            status_with_time = f"{self.ATTENDANCE_ABSENT} ({time_value})"
                            self._update_cell(sheet_title, f"{date_col}{row_idx}", status_with_time)
                            absent_count += 1
                            self._send_absent_whatsapp(student_name, today_date)
        
        if absent_count:
            print(f"📝 Marked {absent_count} students absent")
    
    def _find_header_column(self, sheet_title: str, header: str) -> Optional[int]:
        result = self.sheet.values().get(
            spreadsheetId=self.spreadsheet_id,
            range=f"{sheet_title}!A2:Z2"
        ).execute()
        row = result.get("values", [[]])[0]
        for idx, value in enumerate(row, 1):
            if str(value).strip().lower() == header.strip().lower():
                return idx
        return None

    def _calculate_attendance_percentage(self):
        for sheet_title in self.all_sheets:
            headers = self.sheet.values().get(
                spreadsheetId=self.spreadsheet_id,
                range=f"{sheet_title}!A2:Z2"
            ).execute().get("values", [[]])[0]
            
            percentage_col = self.PERCENTAGE_COLUMN
            percentage_letter = self.PERCENTAGE_COL_LETTER

            if len(headers) < self.PERCENTAGE_COLUMN:
                self._update_cell(sheet_title, f"{percentage_letter}2", self.PERCENTAGE_HEADER)
            else:
                header_value = headers[self.PERCENTAGE_COLUMN - 1]
                if str(header_value).strip().lower() != self.PERCENTAGE_HEADER.lower():
                    self._update_cell(sheet_title, f"{percentage_letter}2", self.PERCENTAGE_HEADER)

            status_end_col = self.PERCENTAGE_COLUMN - 1
            status_start_col = 3
            if status_end_col < status_start_col:
                continue

            rows = self.sheet.values().get(
                spreadsheetId=self.spreadsheet_id,
                range=f"{sheet_title}!A{self.START_ROW}:{self.PERCENTAGE_COL_LETTER}{self.MAX_ROWS}"
            ).execute().get("values", [])

            batch_data = []
            for row_idx, row in enumerate(rows, self.START_ROW):
                if not row or not row[0].strip():
                    continue

                statuses = [str(val).strip() for val in row[2:status_end_col] if str(val).strip()]
                if not statuses:
                    continue

                score = 0.0
                for status in statuses:
                    status_clean = status.strip()
                    for key, val in self.STATUS_SCORES.items():
                        if status_clean.startswith(key):
                            score += val
                            break
                percentage = round((score / len(statuses)) * 100, 1)
                batch_data.append({
                    "range": f"{sheet_title}!{self._col_letter(percentage_col)}{row_idx}",
                    "values": [[f"{percentage}%"]]
                })

            if batch_data:
                self.sheet.values().batchUpdate(
                    spreadsheetId=self.spreadsheet_id,
                    body={"valueInputOption": "USER_ENTERED", "data": batch_data}
                ).execute()
                print(f"📊 Updated attendance percentage for {len(batch_data)} students in {sheet_title}")

            # Clear legacy column K if it exists
            self._clear_column(sheet_title, "K", 2)
    
    def _clear_column(self, sheet_title: str, col_letter: str, start_row: int):
        """Clear values in a single column."""
        blank_values = [[""] for _ in range(self.MAX_ROWS - start_row + 1)]
        self.sheet.values().update(
            spreadsheetId=self.spreadsheet_id,
            range=f"{sheet_title}!{col_letter}{start_row}:{col_letter}{self.MAX_ROWS}",
            valueInputOption="USER_ENTERED",
            body={"values": blank_values}
        ).execute()

    def _cleanup(self, marked_names: Set[str], sheet_date_cols: dict):
        """Cleanup resources."""
        try:
            self._mark_absentees(marked_names, sheet_date_cols)
            self._calculate_attendance_percentage()
        except Exception as e:
            print(f"⚠️ Absentee or percentage update failed: {e}")
        
        if self.cap:
            self.cap.release()
        cv2.destroyAllWindows()
        print("✅ System shutdown complete")


def main():
    """Entry point."""
    try:
        system = FaceAttendanceSystem()
        system.run()
    except KeyboardInterrupt:
        print("\n⏹️ Interrupted by user")
    except Exception as e:
        print(f"\n💥 Error: {e}")
    finally:
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()