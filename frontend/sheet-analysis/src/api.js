// // src/api.js
// import axios from "axios";

// const API = axios.create({
//   baseURL:
//     import.meta.env.MODE === "development"
//       ? "http://localhost:5000/api" // local dev
//       : "https://datasense-excel-analysis.onrender.com/api", // production
//   withCredentials: false,
// });

// API.interceptors.request.use((config) => {
//   const token = localStorage.getItem("token");
//   if (token) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }
//   return config;
// });

// export default API;

import axios from "axios";

const API_BASE_URL =
  import.meta.env.MODE === "development"
    ? "http://localhost:5000/api"
    : "https://datasense-excel-analysis.onrender.com/api";

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/, "");

const API = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: false,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/DataSense-Excel-Analysis/login";
      }
    }
    return Promise.reject(error);
  }
);

export default API;
