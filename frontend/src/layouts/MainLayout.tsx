
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import "./MainLayout.css";

export default function MainLayout() {
  return (
    <div className="rr-app-layout">
      <Sidebar />

      <div className="rr-app-main">
        <div className="rr-app-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
