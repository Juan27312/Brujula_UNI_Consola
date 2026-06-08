"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    // Leer cookie
    const isLoggedIn = document.cookie
      .split("; ")
      .find((row) => row.startsWith("isLoggedIn="))
      ?.split("=")[1];

    if (isLoggedIn !== "true") {
      router.push("/login"); // redirige si no hay sesión
    }
  }, []);
  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="flex-1 min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 w-full  mx-auto bg-gray-200">
          <div className="max-w-full overflow-x-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
