# Student Attendance System with Facial Recognition

## Project Overview

The Student Attendance System with Facial Recognition is a web-based application that automates student attendance using facial recognition technology. The system captures student faces through a webcam, identifies registered students, and records their attendance automatically.

The application provides separate dashboards for Admin, Teacher and Students to manage and view attendance information.

## Technologies Used

### Software Requirements

- Operating System: Windows 10 / Windows 11
- Code Editor: Visual Studio Code
- Web Browser: Google Chrome

### Programming Languages

- Python
- JavaScript
- HTML
- CSS

### Frontend

- React.js
- HTML
- CSS
- JavaScript

### Backend

- Node.js
- Express.js
- Python

### Database and Storage

- MongoDB – Stores student and user information
- Google Sheets API – Stores attendance records

### Facial Recognition

- OpenCV – Face detection and image processing
- SimpleFacerec – Facial recognition

## Hardware Requirements

- Laptop
- Webcam
- Keyboard and Mouse
- Internet Connection

## Main Modules

### 1. Admin Module

- Manage student details
- Manage teacher information
- View attendance records
- Manage system users

### 2. Teacher Module

- View student information
- Monitor attendance
- Check attendance records

### 3. Student Module

- View personal details
- View attendance status
- Check attendance history

### 4. Facial Recognition Module

- Capture student faces using a webcam
- Detect and recognise registered faces
- Identify students automatically

### 5. Attendance Module

- Automatically record attendance
- Store attendance details
- Display attendance reports

## Attendance Rules

- Students detected before 8:00 AM are marked **Present**.
- Students detected after 8:00 AM are marked **Late**.
- Students not detected are marked **Absent**.


*Note: Update the folder structure to match your actual project files.*

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Anandthrissur2004/Student-Attendance-System.git
```

### 2. Open the Project

```bash
cd Student-Attendance-System
```

### 3. Install Frontend Dependencies

```bash
cd client
npm install
```

### 4. Install Backend Dependencies

```bash
cd ../server
npm install
```

### 5. Install Python Dependencies

Activate your Python virtual environment and install the required packages.

```bash
pip install opencv-python numpy face-recognition
```

Install Flask only if your Python facial recognition service uses it.

### 6. Configure MongoDB

Configure your MongoDB connection in:

```text
server/db/db.js
```

Add your database connection details using environment variables.

### 7. Run the Application

Start the backend:

```bash
cd server
npm start
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Run the Python facial recognition program using its actual entry-point file.

## Future Enhancements

- Live attendance monitoring
- Attendance report generation
- Improved face recognition accuracy
- Mobile-friendly interface
- Notification system

## License

This project is developed for educational and academic purposes.
