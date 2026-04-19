import React from 'react';
import { Users, Camera, GraduationCap } from 'lucide-react';

function Navbar({ activeTab, setActiveTab }) {
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="navbar-logo">
          <GraduationCap size={20} />
        </div>
        <div>
          <div className="navbar-title">Student ID System</div>
          <div className="navbar-subtitle">Photo & Records Manager</div>
        </div>
      </div>
      <div className="navbar-tabs">
        <button
          id="tab-students"
          className={`navbar-tab ${activeTab === 'students' ? 'active' : ''}`}
          onClick={() => setActiveTab('students')}
        >
          <Users size={16} />
          <span>Student Records</span>
        </button>
        <button
          id="tab-camera"
          className={`navbar-tab ${activeTab === 'camera' ? 'active' : ''}`}
          onClick={() => setActiveTab('camera')}
        >
          <Camera size={16} />
          <span>ID Photo Capture</span>
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
