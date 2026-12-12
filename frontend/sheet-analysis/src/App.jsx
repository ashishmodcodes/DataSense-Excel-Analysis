// import { Route, Routes } from "react-router-dom";
// import Login from "./pages/Login";
// import Register from "./pages/Register";
// import Dashboard from "./pages/Dashboard";
// import { AuthProvider } from "./auth/AuthContext";
// import PrivateRoute from "./auth/PrivateRoute";
// import Home from "./pages/Home";
// import HistoryPage from "./pages/History";
// import AdminLayout from "./pages/admin/AdminLayout";
// import Overview from "./pages/admin/Overview";
// import ManageUsers from "./pages/admin/ManageUsers";
// import Files from "./pages/admin/Files";
// import AdminTicketsLogs from "./pages/admin/AdminTicketsLogs";

// function App() {
//   return (
//     <AuthProvider>
//       <Routes>
//         {/* Public routes */}
//         <Route path="/" element={<Home />} />
//         <Route path="/login" element={<Login />} />
//         <Route path="/register" element={<Register />} />

//         {/* Protected user routes */}
//         <Route
//           path="/history"
//           element={
//             <PrivateRoute>
//               <HistoryPage />
//             </PrivateRoute>
//           }
//         />
//         <Route
//           path="/dashboard"
//           element={
//             <PrivateRoute>
//               <Dashboard />
//             </PrivateRoute>
//           }
//         />

//         {/* Protected admin routes */}
//         <Route
//           path="/admin"
//           element={
//             <PrivateRoute adminOnly>
//               <AdminLayout />
//             </PrivateRoute>
//           }
//         >
//           <Route path="overview" element={<Overview />} />
//           <Route path="users" element={<ManageUsers />} />
//           <Route path="files" element={<Files />} />
//           <Route path="support" element={<AdminTicketsLogs />} />
//         </Route>
//       </Routes>
//     </AuthProvider>
//   );
// }

// export default App;

import { Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import OAuthSuccess from "./pages/OAuthSuccess";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import { AuthProvider } from "./auth/AuthContext";
import PrivateRoute from "./auth/PrivateRoute";
import Home from "./pages/Home";
import HistoryPage from "./pages/History";
import AdminLayout from "./pages/admin/AdminLayout";
import Overview from "./pages/admin/Overview";
import ManageUsers from "./pages/admin/ManageUsers";
import Files from "./pages/admin/Files";
import AdminTicketsLogs from "./pages/admin/AdminTicketsLogs";

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/oauth-success" element={<OAuthSuccess />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* Protected user routes */}
        <Route
          path="/history"
          element={
            <PrivateRoute>
              <HistoryPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />

        {/* Protected admin routes */}
        <Route
          path="/admin"
          element={
            <PrivateRoute adminOnly>
              <AdminLayout />
            </PrivateRoute>
          }
        >
          <Route path="overview" element={<Overview />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="files" element={<Files />} />
          <Route path="support" element={<AdminTicketsLogs />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;

