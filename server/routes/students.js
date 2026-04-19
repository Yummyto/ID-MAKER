const express = require('express');
const router = express.Router();
const pool = require('../db');
const XLSX = require('xlsx');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'uploads', 'photos');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const studentId = req.params.studentId || 'photo';
    cb(null, `${studentId}.jpg`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// GET all students
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM students ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

// GET single student
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Student not found' });
    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({ error: 'Failed to fetch student' });
  }
});

// POST create student
router.post('/', async (req, res) => {
  try {
    const {
      student_id, first_name, last_name, middle_name,
      middle_initial, full_name, course, section, year_level,
      guardian, contact_number, address
    } = req.body;

    if (!student_id || !first_name || !last_name) {
      return res.status(400).json({ error: 'Student ID, first name, and last name are required' });
    }

    const [result] = await pool.query(
      `INSERT INTO students (student_id, first_name, last_name, middle_name, middle_initial, full_name, course, section, year_level, guardian, contact_number, address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [student_id, first_name, last_name, middle_name || '', middle_initial || '', full_name || '', course || '', section || '', year_level || '', guardian || '', contact_number || '', address || '']
    );

    const [newStudent] = await pool.query('SELECT * FROM students WHERE id = ?', [result.insertId]);
    res.status(201).json(newStudent[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Student ID already exists' });
    }
    console.error('Error creating student:', error);
    res.status(500).json({ error: 'Failed to create student' });
  }
});

// PUT update student
router.put('/:id', async (req, res) => {
  try {
    const {
      student_id, first_name, last_name, middle_name,
      middle_initial, full_name, course, section, year_level,
      guardian, contact_number, address
    } = req.body;

    await pool.query(
      `UPDATE students SET student_id=?, first_name=?, last_name=?, middle_name=?, middle_initial=?, full_name=?, course=?, section=?, year_level=?, guardian=?, contact_number=?, address=? WHERE id=?`,
      [student_id, first_name, last_name, middle_name || '', middle_initial || '', full_name || '', course || '', section || '', year_level || '', guardian || '', contact_number || '', address || '', req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    if (updated.length === 0) return res.status(404).json({ error: 'Student not found' });
    res.json(updated[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Student ID already exists' });
    }
    console.error('Error updating student:', error);
    res.status(500).json({ error: 'Failed to update student' });
  }
});

// DELETE student
router.delete('/:id', async (req, res) => {
  try {
    const [student] = await pool.query('SELECT student_id FROM students WHERE id = ?', [req.params.id]);
    if (student.length === 0) return res.status(404).json({ error: 'Student not found' });

    // Delete associated photo if exists
    const photoPath = path.join(__dirname, '..', 'uploads', 'photos', `${student[0].student_id}.jpg`);
    if (fs.existsSync(photoPath)) fs.unlinkSync(photoPath);

    await pool.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ error: 'Failed to delete student' });
  }
});

// GET export to XLSX (supports filtering via query params)
router.get('/export/xlsx', async (req, res) => {
  try {
    const { course, section, year_level } = req.query;
    let query = 'SELECT student_id, first_name, last_name, middle_name, middle_initial, full_name, course, section, year_level, guardian, contact_number, address FROM students WHERE 1=1';
    const params = [];

    if (course) {
      query += ' AND course = ?';
      params.push(course);
    }
    if (section) {
      query += ' AND section = ?';
      params.push(section);
    }
    if (year_level) {
      query += ' AND year_level = ?';
      params.push(year_level);
    }

    query += ' ORDER BY student_id';
    const [rows] = await pool.query(query, params);

    const worksheetData = rows.map(row => ({
      'Student ID': row.student_id,
      'First Name': row.first_name,
      'Last Name': row.last_name,
      'Middle Name': row.middle_name,
      'Middle Initial': row.middle_initial,
      'Full Name': row.full_name,
      'Course': row.course,
      'Section': row.section,
      'Year Level': row.year_level,
      'Guardian': row.guardian,
      'Contact Number': row.contact_number,
      'Address': row.address,
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(worksheetData);

    // Set column widths
    ws['!cols'] = [
      { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 },
      { wch: 10 }, { wch: 30 }, { wch: 15 }, { wch: 10 },
      { wch: 12 }, { wch: 20 }, { wch: 15 }, { wch: 30 },
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    // Build filename
    let filename = 'students';
    if (course) filename += `_${course}`;
    if (section) filename += `_${section}`;
    if (year_level) filename += `_${year_level}`;
    filename += '.xlsx';

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(buffer);
  } catch (error) {
    console.error('Error exporting:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

// POST upload photo for student
router.post('/:studentId/photo', upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No photo uploaded' });
    res.json({ message: 'Photo uploaded', path: `/uploads/photos/${req.params.studentId}.jpg` });
  } catch (error) {
    console.error('Error uploading photo:', error);
    res.status(500).json({ error: 'Failed to upload photo' });
  }
});

// POST save base64 photo for student
router.post('/:studentId/photo-base64', async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) return res.status(400).json({ error: 'No image data provided' });

    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const filePath = path.join(__dirname, '..', 'uploads', 'photos', `${req.params.studentId}.jpg`);

    fs.writeFileSync(filePath, buffer);
    res.json({ message: 'Photo saved', path: `/uploads/photos/${req.params.studentId}.jpg` });
  } catch (error) {
    console.error('Error saving photo:', error);
    res.status(500).json({ error: 'Failed to save photo' });
  }
});

module.exports = router;
