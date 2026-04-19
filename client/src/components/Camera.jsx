import React, { useRef, useState, useCallback, useMemo } from 'react';
import Webcam from 'react-webcam';
import { removeBackground } from '@imgly/background-removal';
import {
  Camera as CameraIcon,
  Download,
  RotateCcw,
  Wand2,
  ImageIcon,
  User,
  Save,
  CheckCircle2,
  AlertCircle,
  Filter,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { saveStudentPhoto } from '../utils/api';

function CameraComponent({ students }) {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);

  const [capturedImage, setCapturedImage] = useState(null);
  const [processedImage, setProcessedImage] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Filters for student selector
  const [filterCourse, setFilterCourse] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [filterYearLevel, setFilterYearLevel] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const videoConstraints = {
    width: 480,
    height: 640,
    facingMode: 'user',
  };

  // Extract unique filter options
  const uniqueCourses = useMemo(() => [...new Set(students.map(s => s.course).filter(Boolean))].sort(), [students]);
  const uniqueSections = useMemo(() => {
    let filtered = students;
    if (filterCourse) filtered = filtered.filter(s => s.course === filterCourse);
    if (filterYearLevel) filtered = filtered.filter(s => s.year_level === filterYearLevel);
    return [...new Set(filtered.map(s => s.section).filter(Boolean))].sort();
  }, [students, filterCourse, filterYearLevel]);
  const uniqueYearLevels = useMemo(() => [...new Set(students.map(s => s.year_level).filter(Boolean))].sort(), [students]);

  // Filtered students for the dropdown
  const filteredStudents = useMemo(() => {
    let list = students;
    if (filterCourse) list = list.filter(s => s.course === filterCourse);
    if (filterSection) list = list.filter(s => s.section === filterSection);
    if (filterYearLevel) list = list.filter(s => s.year_level === filterYearLevel);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(s =>
        s.student_id?.toLowerCase().includes(q) ||
        s.first_name?.toLowerCase().includes(q) ||
        s.last_name?.toLowerCase().includes(q) ||
        s.full_name?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [students, filterCourse, filterSection, filterYearLevel, searchQuery]);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setCapturedImage(imageSrc);
      setProcessedImage(null);
      setProgressPercent(0);
      setProgressText('');
      toast.success('Photo captured!');
    }
  }, []);

  // Enhanced background removal with better edge cleanup
  const processBackground = async () => {
    if (!capturedImage) return;

    setIsProcessing(true);
    setProgressPercent(0);
    setProgressText('Loading AI model... (first time may take a moment)');

    try {
      const response = await fetch(capturedImage);
      const blob = await response.blob();

      const resultBlob = await removeBackground(blob, {
        progress: (key, current, total) => {
          if (total > 0) {
            const pct = Math.round((current / total) * 100);
            setProgressPercent(pct);
            if (key === 'compute:inference') {
              setProgressText(`Removing background: ${pct}%`);
            } else {
              setProgressText(`${key}: ${pct}%`);
            }
          }
        },
      });

      // Enhanced compositing with edge cleanup
      const img = new Image();
      const resultUrl = URL.createObjectURL(resultBlob);

      img.onload = () => {
        const canvas = canvasRef.current;
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');

        // Step 1: Draw transparent result to get pixel data
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Step 2: Alpha threshold + edge cleanup for crisp white background
        const ALPHA_HIGH = 180;  // Above this = fully opaque (foreground)
        const ALPHA_LOW = 40;    // Below this = fully transparent (background)

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];

          if (alpha < ALPHA_LOW) {
            // Fully background → pure white
            data[i] = 255;
            data[i + 1] = 255;
            data[i + 2] = 255;
            data[i + 3] = 255;
          } else if (alpha >= ALPHA_HIGH) {
            // Fully foreground → keep as-is, make opaque
            data[i + 3] = 255;
          } else {
            // Edge pixel → blend with white based on alpha
            const a = alpha / 255;
            // Sharpen the alpha slightly for cleaner edges
            const sharpA = Math.min(1, a * 1.5);
            data[i] = Math.round(data[i] * sharpA + 255 * (1 - sharpA));
            data[i + 1] = Math.round(data[i + 1] * sharpA + 255 * (1 - sharpA));
            data[i + 2] = Math.round(data[i + 2] * sharpA + 255 * (1 - sharpA));
            data[i + 3] = 255;
          }
        }

        // Step 3: Second pass - clean up any remaining near-white pixels
        // that look like background artifacts
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2];
          // If pixel is very close to white (likely background remnant), make pure white
          if (r > 240 && g > 240 && b > 240) {
            data[i] = 255;
            data[i + 1] = 255;
            data[i + 2] = 255;
          }
        }

        ctx.putImageData(imageData, 0, 0);

        const finalUrl = canvas.toDataURL('image/jpeg', 0.95);
        setProcessedImage(finalUrl);
        setIsProcessing(false);
        setProgressText('');
        setProgressPercent(100);
        URL.revokeObjectURL(resultUrl);
        toast.success('Background changed to white!');
      };

      img.onerror = () => {
        setIsProcessing(false);
        setProgressText('');
        toast.error('Failed to process image');
      };

      img.src = resultUrl;
    } catch (error) {
      console.error('Background removal failed:', error);
      setIsProcessing(false);
      setProgressText('');
      toast.error('Background removal failed. Please try again.');
    }
  };

  const downloadPhoto = () => {
    const imageToDownload = processedImage || capturedImage;
    if (!imageToDownload) {
      toast.error('No photo to download');
      return;
    }

    if (!selectedStudentId) {
      toast.error('Please select a student ID first');
      return;
    }

    const link = document.createElement('a');
    link.href = imageToDownload;
    link.download = `${selectedStudentId}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Photo downloaded as ${selectedStudentId}.jpg`);
  };

  const saveToServer = async () => {
    const imageToSave = processedImage || capturedImage;
    if (!imageToSave || !selectedStudentId) {
      toast.error('Select a student and capture/process a photo first');
      return;
    }

    setIsSaving(true);
    try {
      await saveStudentPhoto(selectedStudentId, imageToSave);
      toast.success('Photo saved to server!');
    } catch (err) {
      console.error('Save failed:', err);
      toast.error('Failed to save photo to server');
    } finally {
      setIsSaving(false);
    }
  };

  const retake = () => {
    setCapturedImage(null);
    setProcessedImage(null);
    setProgressPercent(0);
    setProgressText('');
  };

  const clearFilters = () => {
    setFilterCourse('');
    setFilterSection('');
    setFilterYearLevel('');
    setSearchQuery('');
    setSelectedStudentId('');
  };

  return (
    <div className="animate-slide-up">
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      <div className="page-header">
        <h1>ID Photo Capture</h1>
        <div className="page-header-actions">
          <div className="badge badge-accent">
            <Wand2 size={12} style={{ marginRight: 4 }} /> AI Background Removal
          </div>
        </div>
      </div>

      {/* Student Selector with Filters */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <div className="card-title">
            <Filter size={20} />
            Select Student
          </div>
          {(filterCourse || filterSection || filterYearLevel || searchQuery) && (
            <button className="btn btn-ghost" onClick={clearFilters} style={{ fontSize: '0.8rem' }}>
              <RotateCcw size={14} /> Clear Filters
            </button>
          )}
        </div>

        {/* Filter Row */}
        <div className="filter-row">
          <div className="form-group">
            <label className="form-label">Course</label>
            <select
              className="form-select"
              value={filterCourse}
              onChange={(e) => { setFilterCourse(e.target.value); setFilterSection(''); setSelectedStudentId(''); }}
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
              onChange={(e) => { setFilterYearLevel(e.target.value); setSelectedStudentId(''); }}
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
              onChange={(e) => { setFilterSection(e.target.value); setSelectedStudentId(''); }}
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
                className="form-input"
                type="text"
                placeholder="Search by ID or name..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setSelectedStudentId(''); }}
              />
            </div>
          </div>
        </div>

        {/* Student Dropdown */}
        <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'end', gap: '0.75rem' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">
              Student ID ({filteredStudents.length} student{filteredStudents.length !== 1 ? 's' : ''})
            </label>
            <select
              id="student-select"
              className="form-select"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
            >
              <option value="">-- Choose a Student ID --</option>
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.student_id}>
                  {s.student_id} — {s.last_name}, {s.first_name} {s.middle_initial || ''} ({s.course} {s.section} {s.year_level})
                </option>
              ))}
            </select>
          </div>
          {selectedStudentId && (
            <div className="badge badge-success" style={{ marginBottom: 6, padding: '8px 16px', whiteSpace: 'nowrap' }}>
              <CheckCircle2 size={14} style={{ marginRight: 6 }} />
              {selectedStudentId}
            </div>
          )}
        </div>
      </div>

      {/* Camera & Preview Layout */}
      <div className="camera-layout">
        {/* Left: Camera / Captured */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <CameraIcon size={20} />
              {capturedImage ? 'Captured Photo' : 'Camera Feed'}
            </div>
            {capturedImage && (
              <button className="btn btn-secondary btn-icon" onClick={retake} title="Retake">
                <RotateCcw size={16} />
              </button>
            )}
          </div>

          <div className="camera-feed">
            {!capturedImage ? (
              <Webcam
                ref={webcamRef}
                audio={false}
                screenshotFormat="image/jpeg"
                screenshotQuality={0.95}
                videoConstraints={videoConstraints}
                mirrored={true}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <img src={capturedImage} alt="Captured" />
            )}
          </div>

          <div className="camera-controls">
            {!capturedImage ? (
              <button id="capture-btn" className="capture-btn" onClick={capture} title="Capture Photo">
                <CameraIcon />
              </button>
            ) : (
              <>
                <button
                  id="remove-bg-btn"
                  className="btn btn-primary"
                  onClick={processBackground}
                  disabled={isProcessing}
                >
                  <Wand2 size={16} />
                  {isProcessing ? 'Processing...' : 'Remove Background'}
                </button>
                <button className="btn btn-secondary" onClick={retake}>
                  <RotateCcw size={16} />
                  Retake
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right: Processed Preview */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <ImageIcon size={20} />
              Processed Preview
            </div>
            {processedImage && (
              <div className="badge badge-success">
                <CheckCircle2 size={12} style={{ marginRight: 4 }} /> Ready
              </div>
            )}
          </div>

          <div className="preview-image-container">
            {isProcessing && (
              <div className="processing-overlay">
                <div className="processing-spinner" />
                <div className="processing-text">{progressText}</div>
                <div className="progress-bar-container">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {processedImage ? (
              <img src={processedImage} alt="Processed with white background" />
            ) : (
              <div className="preview-placeholder">
                <User size={48} />
                <p style={{ fontSize: '0.85rem' }}>
                  {capturedImage
                    ? 'Click "Remove Background" to process'
                    : 'Capture a photo to get started'}
                </p>
              </div>
            )}
          </div>

          <div className="camera-controls" style={{ justifyContent: 'center' }}>
            <button
              id="download-btn"
              className="btn btn-primary"
              onClick={downloadPhoto}
              disabled={(!processedImage && !capturedImage) || !selectedStudentId}
            >
              <Download size={16} />
              Download as {selectedStudentId || 'ID'}.jpg
            </button>
            <button
              id="save-btn"
              className="btn btn-success"
              onClick={saveToServer}
              disabled={(!processedImage && !capturedImage) || !selectedStudentId || isSaving}
            >
              <Save size={16} />
              {isSaving ? 'Saving...' : 'Save to Server'}
            </button>
          </div>

          {!selectedStudentId && (capturedImage || processedImage) && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: '0.75rem',
              padding: '10px 14px',
              background: 'var(--warning-subtle)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              color: 'var(--warning)',
            }}>
              <AlertCircle size={16} />
              Please select a student ID above to enable download.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CameraComponent;
