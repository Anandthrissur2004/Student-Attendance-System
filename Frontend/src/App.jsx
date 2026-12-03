import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Home from "./pages/Home";
import Rules from "./pages/Rules";
import Academic from "./pages/Academic";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import Register from "./pages/Register";   // ✅ fixed
import Admin_dashboard from "./pages/Admin_dashboard";
import Student_dashboard from "./pages/Student_dashboard";
import Approval from "./pages/Approval";
import Forgot from "./pages/Forgot";
import Camera from "./pages/Camera";
import Teacher_dashboard from "./pages/Teacher_dashboard";

const router = createBrowserRouter([
  { path: "/", element: <Home /> },
  { path: "/rules", element: <Rules /> },
  { path: "/academic", element: <Academic /> },
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },   // ✅ fixed
  { path: "/about", element: <About /> },
  { path: "/contact", element: <Contact /> },
  { path: "/admin", element: <Admin_dashboard /> },
  { path: "/student", element: <Student_dashboard /> },
  { path: "/teacher", element: <Teacher_dashboard /> },
  { path: "/admin/approval", element: <Approval /> },
  { path: "/forgot", element: <Forgot /> },
  { path: "/camera", element: <Camera /> }
], {
  basename: "/Student-Attendance-System",
});

function App() {
  return <RouterProvider router={router} />;
}

export default App;