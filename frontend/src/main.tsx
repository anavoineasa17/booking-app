import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./index.css";
import App from "./pages/App";
import Login from "./pages/Login";
import Users from "./pages/Users";
import Venues from "./pages/Venues";
import Rooms from "./pages/Rooms";
import Events from "./pages/Events";
import Bookings from "./pages/Bookings";
import Tags from "./pages/Tags";
import Images from "./pages/Images";

const router = createBrowserRouter([
  { path: "/", element: <App /> },
  { path: "/login", element: <Login /> },
  { path: "/users", element: <Users /> },
  { path: "/venues", element: <Venues /> },
  { path: "/rooms", element: <Rooms /> },
  { path: "/events", element: <Events /> },
  { path: "/bookings", element: <Bookings /> },
  { path: "/tags", element: <Tags /> },
  { path: "/images", element: <Images /> }
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
