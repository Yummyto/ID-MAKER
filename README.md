# Student ID Photo & Records System

A full-stack web application for managing student ID photos and records. Built with **React**, **Node.js/Express**, and **MySQL**.

## Features

- 📸 **Webcam Photo Capture** — Take ID photos directly from the browser
- 🤖 **AI Background Removal** — Automatically changes photo background to white using on-device AI
- 📋 **Student Records Management** — Full CRUD operations for student data
- 📥 **XLSX Export** — Download all student records as an Excel file
- 🏷️ **Auto-rename Downloads** — Photos download with the student's ID as the filename
- 🔍 **Search & Filter** — Quickly find students by any field
- 💾 **Server Photo Storage** — Save processed photos on the server

---

## Prerequisites

Before running this application, make sure you have:

1. **Node.js** (v18 or higher) — [Download](https://nodejs.org/)
2. **MySQL** (v8.0 or higher) — [Download](https://dev.mysql.com/downloads/)
3. **Git** (optional) — [Download](https://git-scm.com/)

---

## Setup Instructions

### 1. Set Up the Database

Open MySQL and run the setup script:

```sql
-- Option A: Via MySQL command line
mysql -u root -p < setup.sql

-- Option B: Copy and paste the contents of setup.sql into MySQL Workbench or phpMyAdmin
```

### 2. Configure the Server

Edit `server/.env` with your MySQL credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=student_id_system
PORT=5000
```

### 3. Install Dependencies

Open **two terminals**:

**Terminal 1 — Server:**
```bash
cd server
npm install
```

**Terminal 2 — Client:**
```bash
cd client
npm install
```

### 4. Start the Application

**Terminal 1 — Start the server:**
```bash
cd server
npm run dev
```

**Terminal 2 — Start the client:**
```bash
cd client
npm run dev
```

### 5. Open the App

Visit **http://localhost:3000** in your browser.

---

## Usage Guide

### Student Records Tab
1. Click **"Add Student"** to open the form
2. Fill in the required fields (Student ID, First Name, Last Name)
3. Middle Initial and Full Name are auto-generated
4. Click **"Add Student"** to save
5. Use the search bar to filter records
6. Click **"Export XLSX"** to download all records as Excel

### ID Photo Capture Tab
1. Select a student from the dropdown
2. Allow camera access when prompted
3. Click the **capture button** (purple circle) to take a photo
4. Click **"Remove Background"** to auto-change background to white
   - First time will download the AI model (~30MB, cached afterward)
5. Click **"Download"** — the file saves as `{student_id}.jpg`
6. Optionally click **"Save to Server"** to store the photo

---

## Tech Stack

| Layer      | Technology                    |
|------------|-------------------------------|
| Frontend   | React 18, Vite                |
| Styling    | Vanilla CSS (Dark Theme)      |
| Backend    | Node.js, Express              |
| Database   | MySQL                         |
| AI         | @imgly/background-removal     |
| Camera     | react-webcam                  |
| Excel      | xlsx (SheetJS)                |
| Icons      | lucide-react                  |

---

## Project Structure

```
├── setup.sql                 # Database schema
├── server/
│   ├── .env                  # Environment variables
│   ├── package.json
│   ├── index.js              # Express entry point
│   ├── db.js                 # MySQL connection pool
│   ├── routes/
│   │   └── students.js       # Student API routes
│   └── uploads/
│       └── photos/           # Stored student photos
├── client/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css         # Design system
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── Camera.jsx
│       │   ├── StudentTable.jsx
│       │   └── StudentForm.jsx
│       └── utils/
│           └── api.js        # API client
└── README.md
```
