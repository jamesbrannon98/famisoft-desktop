import { lazy } from "react";
import { createHashRouter, Navigate } from "react-router";
import { AppLayout } from "./AppLayout";

const TodayPage = lazy(() => import("@/features/dashboard/TodayPage"));
const CalendarPage = lazy(() => import("@/features/calendar/CalendarPage"));
const TasksPage = lazy(() => import("@/features/tasks/TasksPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));

export const router = createHashRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: "calendar", element: <CalendarPage /> },
      { path: "tasks", element: <TasksPage /> },
      { path: "projects", element: <Navigate to="/tasks?view=projects" replace /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
