// import React, { useContext, useState } from "react";
// import { AuthContext } from "../auth/AuthContext";
// import FileUpload from "../components/FileUpload";
// import UserInfo from "../components/UserInfo";
// import { Link } from "react-router-dom";
// import "../styles/Dashboard.css";
// import DashboardAIInsights from "../components/DashboardAIInsights";
// import { ThemeContext } from "../context/ThemeContext";

// const Dashboard = () => {
//   const { authData, logout } = useContext(AuthContext);
//   const [currentFileId, setCurrentFileId] = useState(null);
//   const [columnTypes, setColumnTypes] = useState({});

//   const { darkMode, toggleTheme } = useContext(ThemeContext);

//   const handleFileDrop = (e) => {
//     e.preventDefault();
//     const file = e.dataTransfer.files[0];
//     if (file) {
//       console.log("Dropped file:", file);
//     }
//   };

//   const handleDragOver = (e) => {
//     e.preventDefault();
//   };

//   return (
//     <div className={`dashboard ${darkMode ? "dark-theme" : "day-theme"}`}>
//       <nav className="navbar">
//         {/* Left Section - Logo & Links */}
//         <div className="nav-left">
//           <div className="logo-container">
//             <span className="logo-icon"></span>
//             <h2 className="logo-text">DataSense</h2>
//           </div>
//           <div className="nav-links">
//             <Link to="/" className="nav-link">
//               Home
//             </Link>
//             <Link to="/history" className="nav-link">
//               History
//             </Link>
//           </div>
//         </div>

//         {/* Right Section - User + Theme + Logout */}
//         <div className="nav-right">
//           <div className="user-details">
//             <span className="username">{authData?.username}</span>
//             <span className="email">{authData?.email}</span>
//           </div>

//           <button className="theme-toggle-btn" onClick={toggleTheme}>
//             {darkMode ? "🌞 Light" : "🌙 Dark"}
//           </button>

//           <button className="logout-btn" onClick={logout}>
//             Logout
//           </button>
//         </div>
//       </nav>

//       <div className="dashboard-content">
//         <h2 className="welcome-heading">
//           Welcome, {authData?.username || "User"} 👋
//         </h2>

//         <UserInfo user={authData} />

//         <section className="upload-section">
//           <h3>Upload Your Data File</h3>
//           <p className="section-description">
//             Drag & drop your Excel or CSV file below, or use the upload button
//             to get started.
//           </p>

//           <div
//             className="drag-drop-zone"
//             onDrop={handleFileDrop}
//             onDragOver={handleDragOver}
//           >
//             <p className="drop-icon">📂</p>
//             <p>Drag & Drop files here</p>
//             <p>or</p>
//             <FileUpload
//               onUploadSuccess={(data) => {
//                 setCurrentFileId(data.fileId);
//                 setColumnTypes(data.columnTypes || {});
//               }}
//             />
//           </div>
//         </section>

//         {/* Insights Section */}
//         <section className="analytics-section">
//           <h3>AI-Generated Insights</h3>
//           {currentFileId ? (
//             <DashboardAIInsights
//               fileId={currentFileId}
//               columnTypes={columnTypes}
//             />
//           ) : (
//             <p className="placeholder-text">
//               Please upload a file to see AI-generated insights.
//             </p>
//           )}
//         </section>
//       </div>
//     </div>
//   );
// };

// export default Dashboard;

import React, { useContext, useState } from "react";
import { AuthContext } from "../auth/AuthContext";
import FileUpload from "../components/FileUpload";
import UserInfo from "../components/UserInfo";
import AIAnalystPanel from "../components/AIAnalystPanel";
import DashboardAIInsights from "../components/DashboardAIInsights";
import SupportChatbot from "../components/SupportChatbot";
import { Link } from "react-router-dom";
import "../styles/Dashboard.css";
import { ThemeContext } from "../context/ThemeContext";

const Dashboard = () => {
  const { authData, logout } = useContext(AuthContext);
  const { darkMode, toggleTheme } = useContext(ThemeContext);

  const [currentFileId, setCurrentFileId] = useState(null);
  const [currentFileName, setCurrentFileName] = useState("");
  const [columnTypes, setColumnTypes] = useState({});

  return (
    <div className={`dashboard ${darkMode ? "dark-theme" : "day-theme"}`}>
      <nav className="navbar">
        <div className="nav-left">
          <div className="logo-container">
            <h2 className="logo-text">DataSense</h2>
          </div>
          <div className="nav-links">
            <Link to="/" className="nav-link">
              Home
            </Link>
            <Link to="/history" className="nav-link">
              History
            </Link>
            {authData?.role === "admin" && (
              <Link to="/admin/overview" className="nav-link">
                Admin Panel
              </Link>
            )}
          </div>
        </div>

        <div className="nav-right">
          <div className="user-details">
            <span className="username">{authData?.username}</span>
            <span className="email">{authData?.email}</span>
          </div>

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
          >
            {darkMode ? "☀️ Light" : "🌙 Dark"}
          </button>

          <button type="button" className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </nav>

      <div className="dashboard-content">
        <h2 className="welcome-heading">
          Welcome, {authData?.username || "User"} 👋
        </h2>

        <UserInfo user={authData} />

        <section className="upload-section">
          <h3>Upload & Visualize Excel Data</h3>
          <p className="section-description">
            Choose or drag & drop an <code>.xlsx</code> or <code>.xls</code>{" "}
            file to preview rows, build charts, and run AI analysis.
          </p>

          <FileUpload
            onUploadSuccess={(data, uploadedFile) => {
              setCurrentFileId(data.fileId);
              setCurrentFileName(uploadedFile?.name || data.fileName || "");
              setColumnTypes(data.columnTypes || {});
            }}
          />
        </section>

        <section className="analytics-section">
          <h3>Insights, Aggregations & AI Assistant</h3>
          {currentFileId ? (
            <>
              <DashboardAIInsights
                fileId={currentFileId}
                columnTypes={columnTypes}
              />
              <AIAnalystPanel
                fileId={currentFileId}
                fileName={currentFileName}
                columnTypes={columnTypes}
              />
            </>
          ) : (
            <p className="placeholder-text">
              Upload an Excel file above to view column statistics, grouped
              summaries, and AI insights.
            </p>
          )}
        </section>
      </div>

      <SupportChatbot />
    </div>
  );
};

export default Dashboard;
