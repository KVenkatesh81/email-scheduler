import axios from "axios";

// withCredentials is required so the httpOnly session cookie the backend
// sets on login is actually sent back on subsequent requests (Express +
// browser both need CORS credentials enabled — see backend/src/server.ts).
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
  withCredentials: true,
});