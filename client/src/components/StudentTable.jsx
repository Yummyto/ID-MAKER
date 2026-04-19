import React, { useState, useMemo } from 'react';
import {
  Plus,
  Download,
  Search,
  Edit3,
  Trash2,
  Users,
  BookOpen,
  UserCheck,
  FileSpreadsheet,
  RefreshCw,
  Database,
  Filter,
  RotateCcw,
  GraduationCap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import StudentForm from './StudentForm';
import { deleteStudent, exportStudentsXlsx } from '../utils/api';

function StudentTable({ students, loading, onRefresh }) {
  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleting, setDeleting] = useState(null);

  // Filters
  const [filterCourse, setFilterCourse] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [filterYearLevel, setFilterYearLevel] = useState('');

  // Extract unique values for filter dropdowns
  const uniqueCourses = useMemo(() => [...new Set(students.map(s => s.course).filter(Boolean))].sort(), [students]);
  const uniqueYearLevels = useMemo(() => [...new Set(students.map(s => s.year_level).filter(Boolean))].sort(), [students]);
  const uniqueSections = useMemo(() => {
    let filtered = students;
    if (filterCourse) filtered = filtered.filter(s => s.course === filterCourse);
    if (filterYearLevel) filtered = filtered.filter(s => s.year_level === filterYearLevel);
    return [...new Set(filtered.map(s => s.section).filter(Boolean))].sort();
  }, [students, filterCourse, filterYearLevel]);

  // Apply all filters
  const filteredStudents = useMemo(() => {
    let list = students;
    if (filterCourse) list = list.filter(s => s.course === filterCourse);
    if (filterSection) list = list.filter(s => s.section === filterSection);
    if (filterYearLevel) list = list.filter(s => s.year_level === filterYearLevel);
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      list = list.filter(s =>
        s.student_id?.toLowerCase().includes(term) ||
        s.first_name?.toLowerCase().includes(term) ||
        s.last_name?.toLowerCase().includes(term) ||
        s.middle_name?.toLowerCase().includes(term) ||
        s.full_name?.toLowerCase().includes(term) ||
        s.guardian?.toLowerCase().includes(term)
      );
    }
    return list;
  }, [students, filterCourse, filterSection, filterYearLevel, searchTerm]);

  const hasActiveFilters = filterCourse || filterSection || filterYearLevel;

  const handleEdit = (student) => {
    setEditingStudent(student);
    setShowForm(true);
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Delete student ${student.student_id} — ${student.first_name} ${student.last_name}?`)) return;

    setDeleting(student.id);
    try {
      await deleteStudent(student.id);
      toast.success('Student deleted');
      onRefresh();
    } catch (err) {
      toast.error('Failed to delete student');
    } finally {
      setDeleting(null);
    }
  };

  const handleExport = async () => {
    try {
      // Build query params for filtered export
      const params = new URLSearchParams();
      if (filterCourse) params.append('course', filterCourse);
      if (filterSection) params.append('section', filterSection);
      if (filterYearLevel) params.append('year_level', filterYearLevel);

      const queryString = params.toString();
      const url = `/api/students/export/xlsx${queryString ? '?' + queryString : ''}`;

      const res = await fetch(url);
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;

      // Build filename
      let filename = 'students';
      if (filterCourse) filename += `_${filterCourse}`;
      if (filterSection) filename += `_${filterSection}`;
      if (filterYearLevel) filename += `_${filterYearLevel}`;
      filename += '.xlsx';

      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      const filterDesc = hasActiveFilters
        ? ` (filtered: ${[filterCourse, filterSection, filterYearLevel].filter(Boolean).join(', ')})`
        : '';
      toast.success(`Excel file downloaded!${filterDesc}`);
    } catch (err) {
      toast.error('Failed to export data');
    }
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingStudent(null);
  };

  const handleFormSave = () => {
    handleFormClose();
    onRefresh();
  };

  const clearFilters = () => {
    setFilterCourse('');
    setFilterSection('');
    setFilterYearLevel('');
    setSearchTerm('');
  };

  return (
    <div className="animate-slide-up">
      <div className="page-header">
        <h1>Student Records</h1>
        <div className="page-header-actions">
          <button id="refresh-btn" className="btn btn-ghost btn-icon" onClick={onRefresh} title="Refresh">
            <RefreshCw size={18} />
          </button>
          <button
            id="export-btn"
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={students.length === 0}
          >
            <FileSpreadsheet size={16} />
            Export XLSX {hasActiveFilters && '(Filtered)'}
          </button>
          <button id="add-student-btn" className="btn btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={16} />
            Add Student
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-icon accent">
            <Users size={22} />
          </div>
          <div>
            <div className="stat-value">{students.length}</div>
            <div className="stat-label">Total Students</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">
            <BookOpen size={22} />
          </div>
          <div>
            <div className="stat-value">{uniqueCourses.length}</div>
            <div className="stat-label">Courses</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon info">
            <GraduationCap size={22} />
          </div>
          <div>
            <div className="stat-value">{uniqueYearLevels.length}</div>
            <div className="stat-label">Year Levels</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">
            <Database size={22} />
          </div>
          <div>
            <div className="stat-value">{filteredStudents.length}</div>
            <div className="stat-label">Showing</div>
          </div>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Filter size={20} />
            Filters & Search
          </div>
          {(hasActiveFilters || searchTerm) && (
            <button className="btn btn-ghost" onClick={clearFilters} style={{ fontSize: '0.8rem' }}>
              <RotateCcw size={14} /> Clear All
            </button>
          )}
        </div>

        <div className="filter-row">
          <div className="form-group">
            <label className="form-label">Course</label>
            <select
              className="form-select"
              value={filterCourse}
              onChange={(e) => { setFilterCourse(e.target.value); setFilterSection(''); }}
            >
              <option value="">All Courses</option>
              {uniqueCourses.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Year Level</label>
            <select
              className="form-select"
              value={filterYearLevel}
              onChange={(e) => { setFilterYearLevel(e.target.value); setFilterSection(''); }}
            >
              <option value="">All Years</option>
              {uniqueYearLevels.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Section</label>
            <select
              className="form-select"
              value={filterSection}
              onChange={(e) => setFilterSection(e.target.value)}
            >
              <option value="">All Sections</option>
              {uniqueSections.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ flex: 1.5 }}>
            <label className="form-label">Search</label>
            <div className="search-bar" style={{ maxWidth: '100%' }}>
              <Search size={16} />
              <input
                id="search-input"
                className="form-input"
                type="text"
                placeholder="Search by ID, name, guardian..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="active-filters">
            {filterCourse && (
              <span className="filter-tag">
                Course: {filterCourse}
                <button onClick={() => { setFilterCourse(''); setFilterSection(''); }}>×</button>
              </span>
            )}
            {filterYearLevel && (
              <span className="filter-tag">
                Year: {filterYearLevel}
                <button onClick={() => { setFilterYearLevel(''); }}>×</button>
              </span>
            )}
            {filterSection && (
              <span className="filter-tag">
                Section: {filterSection}
                <button onClick={() => setFilterSection('')}>×</button>
              </span>
            )}
          </div>
        )}

        {/* Table */}
        <div className="table-wrapper" style={{ marginTop: '1rem' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Last Name</th>
                <th>First Name</th>
                <th>Middle Name</th>
                <th>M.I.</th>
                <th>Full Name</th>
                <th>Course</th>
                <th>Year</th>
                <th>Section</th>
                <th>Guardian</th>
                <th>Contact</th>
                <th>Address</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={13}>
                    <div className="table-empty">
                      <div className="processing-spinner" style={{ margin: '0 auto 1rem' }} />
                      <p>Loading students...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={13}>
                    <div className="table-empty">
                      <Users size={48} />
                      <p>{searchTerm || hasActiveFilters ? 'No matching students found' : 'No students added yet'}</p>
                      <p style={{ fontSize: '0.8rem' }}>
                        {searchTerm || hasActiveFilters ? 'Try adjusting your filters' : 'Click "Add Student" to get started'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <span className="badge badge-accent">{student.student_id}</span>
                    </td>
                    <td>{student.last_name}</td>
                    <td>{student.first_name}</td>
                    <td>{student.middle_name || '—'}</td>
                    <td>{student.middle_initial || '—'}</td>
                    <td>{student.full_name || '—'}</td>
                    <td>{student.course || '—'}</td>
                    <td>{student.year_level || '—'}</td>
                    <td>{student.section || '—'}</td>
                    <td>{student.guardian || '—'}</td>
                    <td>{student.contact_number || '—'}</td>
                    <td title={student.address}>{student.address || '—'}</td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'center' }}>
                        <button
                          className="btn btn-ghost btn-icon"
                          onClick={() => handleEdit(student)}
                          title="Edit"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon"
                          onClick={() => handleDelete(student)}
                          disabled={deleting === student.id}
                          title="Delete"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <StudentForm
          student={editingStudent}
          onClose={handleFormClose}
          onSave={handleFormSave}
        />
      )}
    </div>
  );
}

export default StudentTable;
