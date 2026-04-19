import React, { useState, useEffect } from 'react';
import { X, Save, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { createStudent, updateStudent } from '../utils/api';

function StudentForm({ student, onClose, onSave }) {
  const isEditing = !!student;

  const [form, setForm] = useState({
    student_id: '',
    first_name: '',
    last_name: '',
    middle_name: '',
    middle_initial: '',
    full_name: '',
    course: '',
    section: '',
    year_level: '',
    guardian: '',
    contact_number: '',
    address: '',
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (student) {
      setForm({
        student_id: student.student_id || '',
        first_name: student.first_name || '',
        last_name: student.last_name || '',
        middle_name: student.middle_name || '',
        middle_initial: student.middle_initial || '',
        full_name: student.full_name || '',
        course: student.course || '',
        section: student.section || '',
        year_level: student.year_level || '',
        guardian: student.guardian || '',
        contact_number: student.contact_number || '',
        address: student.address || '',
      });
    }
  }, [student]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const updated = { ...prev, [name]: value };

      // Auto-generate middle initial
      if (name === 'middle_name') {
        updated.middle_initial = value ? value.charAt(0).toUpperCase() + '.' : '';
      }

      // Auto-generate full name
      if (['first_name', 'last_name', 'middle_name'].includes(name)) {
        const fn = name === 'first_name' ? value : updated.first_name;
        const mn = name === 'middle_name' ? value : updated.middle_name;
        const ln = name === 'last_name' ? value : updated.last_name;
        const mi = mn ? mn.charAt(0).toUpperCase() + '.' : '';
        updated.full_name = [ln, fn, mi].filter(Boolean).join(', ').replace(', ,', ',');
        if (name === 'middle_name') {
          updated.middle_initial = mi;
        }
      }

      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.student_id.trim() || !form.first_name.trim() || !form.last_name.trim()) {
      toast.error('Student ID, First Name, and Last Name are required');
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        await updateStudent(student.id, form);
        toast.success('Student updated successfully!');
      } else {
        await createStudent(form);
        toast.success('Student added successfully!');
      }
      onSave();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to save student';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  // Close on Escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal animate-slide-up">
        <div className="modal-header">
          <h2 className="modal-title">
            {isEditing ? (
              <>
                <Save size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                Edit Student
              </>
            ) : (
              <>
                <UserPlus size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                Add New Student
              </>
            )}
          </h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Student ID *</label>
                <input
                  id="input-student-id"
                  className="form-input"
                  type="text"
                  name="student_id"
                  value={form.student_id}
                  onChange={handleChange}
                  placeholder="e.g. 2024-00001"
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  id="input-first-name"
                  className="form-input"
                  type="text"
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  placeholder="Juan"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  id="input-last-name"
                  className="form-input"
                  type="text"
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  placeholder="Dela Cruz"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Middle Name</label>
                <input
                  id="input-middle-name"
                  className="form-input"
                  type="text"
                  name="middle_name"
                  value={form.middle_name}
                  onChange={handleChange}
                  placeholder="Santos"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Middle Initial</label>
                <input
                  id="input-middle-initial"
                  className="form-input"
                  type="text"
                  name="middle_initial"
                  value={form.middle_initial}
                  onChange={handleChange}
                  placeholder="S."
                  readOnly
                  style={{ opacity: 0.6 }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  id="input-full-name"
                  className="form-input"
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Auto-generated"
                  readOnly
                  style={{ opacity: 0.6 }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Course</label>
                <input
                  id="input-course"
                  className="form-input"
                  type="text"
                  name="course"
                  value={form.course}
                  onChange={handleChange}
                  placeholder="e.g. BSIT"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Section</label>
                <input
                  id="input-section"
                  className="form-input"
                  type="text"
                  name="section"
                  value={form.section}
                  onChange={handleChange}
                  placeholder="e.g. 3A"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Year Level</label>
                <select
                  id="input-year-level"
                  className="form-select"
                  name="year_level"
                  value={form.year_level}
                  onChange={handleChange}
                >
                  <option value="">Select Year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="5th Year">5th Year</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Guardian</label>
                <input
                  id="input-guardian"
                  className="form-input"
                  type="text"
                  name="guardian"
                  value={form.guardian}
                  onChange={handleChange}
                  placeholder="Parent / Guardian name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Contact Number</label>
                <input
                  id="input-contact"
                  className="form-input"
                  type="text"
                  name="contact_number"
                  value={form.contact_number}
                  onChange={handleChange}
                  placeholder="09XX-XXX-XXXX"
                />
              </div>

              <div className="form-group form-grid-wide">
                <label className="form-label">Address</label>
                <textarea
                  id="input-address"
                  className="form-textarea"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Complete home address"
                  rows={2}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              id="save-student-btn"
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? (
                <>
                  <div className="processing-spinner" style={{ width: 16, height: 16 }} />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} />
                  {isEditing ? 'Update Student' : 'Add Student'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default StudentForm;
