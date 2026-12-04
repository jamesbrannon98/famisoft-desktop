import { lazy } from "react";
import { createHashRouter, Navigate } from "react-router";
import { AppLayout } from "./AppLayout";

// Each module's page is loaded only when first visited (performance budget, PLAN.md §3).
const TodayPage = lazy(() => import("@/features/dashboard/TodayPage"));
const CalendarPage = lazy(() => import("@/features/calendar/CalendarPage"));
const TasksPage = lazy(() => import("@/features/tasks/TasksPage"));
const ProjectsPage = lazy(() => import("@/features/projects/ProjectsPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));

/**
 * Hash routing (URLs like `#/tasks`) works the same in development and in the packaged app,
 * where pages are served from local files rather than a web server.
 * Paths must match the ones in navigation.ts.
 */
export const router = createHashRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: "calendar", element: <CalendarPage /> },
      { path: "tasks", element: <TasksPage /> },
      { path: "projects", element: <ProjectsPage /> },
      { path: "settings", element: <SettingsPage /> },
      // Unknown addresses go back to Today.
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
