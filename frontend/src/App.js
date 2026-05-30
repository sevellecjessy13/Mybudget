import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "@/pages/Dashboard";
import AnnualView from "@/pages/AnnualView";
import Goals from "@/pages/Goals";
import Layout from "@/components/Layout";
import OfflineBanner from "@/components/OfflineBanner";
import InstallPrompt from "@/components/InstallPrompt";
import { Toaster } from "@/components/ui/sonner";
import { registerServiceWorker } from "@/serviceWorkerRegistration";

function App() {
  useEffect(() => {
    registerServiceWorker();

    // Daily check for end-of-month reminder
    const checkReminder = () => {
      if (typeof Notification === "undefined") return;
      if (Notification.permission !== "granted") return;
      if (localStorage.getItem("notification-reminder-enabled") !== "true") return;

      const today = new Date();
      const dayOfMonth = today.getDate();
      const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
      const lastCheck = localStorage.getItem("last-reminder-check");
      const todayKey = today.toISOString().split("T")[0];

      if (dayOfMonth >= lastDayOfMonth - 2 && lastCheck !== todayKey) {
        const monthName = today.toLocaleDateString("fr-FR", { month: "long" });
        new Notification("Suivi Financier", {
          body: `Pensez à saisir votre épargne réelle pour ${monthName} !`,
          icon: "/icons/icon-192.png",
          tag: "monthly-reminder",
        });
        localStorage.setItem("last-reminder-check", todayKey);
      }
    };

    checkReminder();
    // Re-check every hour while app is open
    const interval = setInterval(checkReminder, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="App">
      <OfflineBanner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="objectifs" element={<Goals />} />
            <Route path="annuel" element={<AnnualView />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <InstallPrompt />
      <Toaster position="top-center" />
    </div>
  );
}

export default App;
