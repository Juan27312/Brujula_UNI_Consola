"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  NotebookPen,
  Notebook,
  Book,
  FileText,
  GraduationCap,
  Building,
  Sparkles,
  Users,
  IdCard,
  Landmark,
  UserCog,
  Menu,
  GraduationCapIcon,
  X,
  BarChart2,
  ClipboardList,
  MessageCircleMore,
} from "lucide-react";

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const [submenu1, setSubmenu1] = useState(false);
  const [submenu2, setSubmenu2] = useState(false);
  const [submenu3, setSubmenu3] = useState(false);
  const [submenu4, setSubmenu4] = useState(false);
  const [submenu5, setSubmenu5] = useState(false);
  const [submenu6, setSubmenu6] = useState(false);

  return (
    <>
      {/* Sidebar */}
      <aside
        className={`bg-[var(--colorBase)] text-white p-6
        fixed md:static top-0 left-0 min-h-screen w-80 transform 
        md:translate-x-0 transition-transform duration-300 ease-in-out shadow-2xl
        ${open ? "translate-x-0" : "-translate-x-full"}
        md:flex md:flex-col `}
      >
        {/* LOGO */}
        <div className="flex items-center gap-3 mb-8">
          <img
            src="/dashboard/brujula/uniFIM/logoFIM.jpeg"
            alt="ProUNI Logo"
            className="w-auto h-auto rounded-lg  shadow-md bg-white  p-1 "
          />
        </div>

        {/* MENSAJE PROMO */}
        <div className="bg-white/10 p-4 rounded-xl mb-10 shadow-md hover:bg-white/20 transition">
          <p className="text-sm leading-tight text-gray-100">
            🚀 Conocimiento que transforma tu futuro
          </p>
        </div>

        {/* MENÚ */}
        <nav>
          <ul className="space-y-4">
            <li>
              <Link href="/Bienvenida" className="flex items-center gap-2">
                <Home size={18} className="" /> Bienvenida
              </Link>
            </li>

            {/* inspiracion */}
            <li>
              <button
                className="flex items-center justify-between w-full hover:text-yellow-300 font-medium transition"
                onClick={() => setSubmenu1(!submenu1)}
              >
                <span className="flex items-center gap-2">📢 Inspiración</span>
                <span
                  className={`transition-transform ${
                    submenu1 ? "rotate-180" : ""
                  }`}
                >
                  ▼
                </span>
              </button>

              <ul
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  submenu1 ? "max-h-80 mt-2 ml-6" : "max-h-0"
                }`}
              >
                <li>
                  <Link
                    href="/item1?item=1&tipo=1"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Mensaje Semanal
                  </Link>
                </li>

                <li>
                  <Link
                    href="/item1?item=1&tipo=2"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Historias de Éxito
                  </Link>
                </li>

                <li>
                  <Link
                    href="/item1?item=1&tipo=3"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Tips Motivacionales
                  </Link>
                </li>
              </ul>
            </li>

            {/* camino */}
            <li>
              <button
                className="flex items-center justify-between w-full hover:text-yellow-300 font-medium transition"
                onClick={() => setSubmenu2(!submenu2)}
              >
                <span className="flex items-center gap-2">📊 Mi Camino</span>
                <span
                  className={`transition-transform ${
                    submenu2 ? "rotate-180" : ""
                  }`}
                >
                  ▼
                </span>
              </button>

              <ul
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  submenu2 ? "max-h-80 mt-2 ml-6" : "max-h-0"
                }`}
              >
                <li>
                  <Link
                    href="/item1?item=2&tipo=1"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Metas y Checklist
                  </Link>
                </li>

                <li>
                  <Link
                    href="/item1?item=2&tipo=2"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Rutas Sugeridas
                  </Link>
                </li>
              </ul>
            </li>

            {/* 🌱 Desarrollo Personal */}
            <li>
              <button
                className="flex items-center justify-between w-full hover:text-yellow-300 font-medium transition"
                onClick={() => setSubmenu3(!submenu3)}
              >
                <span className="flex items-center gap-2">
                  🌱 Desarrollo Personal
                </span>
                <span
                  className={`transition-transform ${
                    submenu3 ? "rotate-180" : ""
                  }`}
                >
                  ▼
                </span>
              </button>

              <ul
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  submenu3 ? "max-h-80 mt-2 ml-6" : "max-h-0"
                }`}
              >
                <li>
                  <Link
                    href="/item1?item=3&tipo=1"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Bienestar y Autocuidado
                  </Link>
                </li>

                <li>
                  <Link
                    href="/item1?item=3&tipo=2"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Talleres Extracurriculares
                  </Link>
                </li>
                <li>
                  <Link
                    href="/item1?item=3&tipo=3"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Habilidades Blandas
                  </Link>
                </li>
              </ul>
            </li>

            {/* 📚 Desarrollo Académico */}
            <li>
              <button
                className="flex items-center justify-between w-full hover:text-yellow-300 font-medium transition"
                onClick={() => setSubmenu4(!submenu4)}
              >
                <span className="flex items-center gap-2">
                  📚 Desarrollo Académico
                </span>
                <span
                  className={`transition-transform ${
                    submenu4 ? "rotate-180" : ""
                  }`}
                >
                  ▼
                </span>
              </button>

              <ul
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  submenu4 ? "max-h-80 mt-2 ml-6" : "max-h-0"
                }`}
              >
                <li>
                  <Link
                    href="/item1?item=4&tipo=1"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Investigación Formativa
                  </Link>
                </li>

                <li>
                  <Link
                    href="/item1?item=4&tipo=2"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Proyectos de Investigación
                  </Link>
                </li>
                <li>
                  <Link
                    href="/item1?item=4&tipo=3"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Tesis de Bachiller
                  </Link>
                </li>
              </ul>
            </li>

            {/* 💼 Desarrollo Profesional */}
            <li>
              <button
                className="flex items-center justify-between w-full hover:text-yellow-300 font-medium transition"
                onClick={() => setSubmenu5(!submenu5)}
              >
                <span className="flex items-center gap-2">
                  💼 Desarrollo Profesional
                </span>
                <span
                  className={`transition-transform ${
                    submenu5 ? "rotate-180" : ""
                  }`}
                >
                  ▼
                </span>
              </button>

              <ul
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  submenu5 ? "max-h-80 mt-2 ml-6" : "max-h-0"
                }`}
              >
                <li>
                  <Link
                    href="/item1?item=5&tipo=1"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Prácticas y Empleos
                  </Link>
                </li>

                <li>
                  <Link
                    href="/item1?item=5&tipo=2"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Empleabilidad (CV & Entrevistas)
                  </Link>
                </li>
                <li>
                  <Link
                    href="/item1?item=5&tipo=3"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Tesis Profesional
                  </Link>
                </li>
              </ul>
            </li>

            <li>
              <button
                className="flex items-center justify-between w-full hover:text-yellow-300 font-medium transition"
                onClick={() => setSubmenu6(!submenu6)}
              >
                <span className="flex items-center gap-2">🌐 Comunidad</span>
                <span
                  className={`transition-transform ${
                    submenu6 ? "rotate-180" : ""
                  }`}
                >
                  ▼
                </span>
              </button>

              <ul
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  submenu6 ? "max-h-80 mt-2 ml-6" : "max-h-0"
                }`}
              >
                <li>
                  <Link
                    href="/item1?item=6&tipo=1"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Capítulos y Asociaciones
                  </Link>
                </li>

                <li>
                  <Link
                    href="/item1?item=6&tipo=2"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Red con Docentes y Egresados
                  </Link>
                </li>
                <li>
                  <Link
                    href="/item1?item=6&tipo=3"
                    className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-white/10 hover:text-yellow-300 transition"
                  >
                    Agenda de Eventos
                  </Link>
                </li>
              </ul>
            </li>

            {/*METRICAS */}
            <li>
              <Link href="/metricas" className="flex items-center gap-2">
                <BarChart2 size={20} /> Metricas
              </Link>
            </li>
            {/*MODULO DE CREACION DE CUENTAS */}
            <li>
              <Link href="/cuenta" className="flex items-center gap-2">
                <Users size={20} /> Accesos
              </Link>
            </li>
            {/*TEST */}
            <li>
              <Link href="/test" className="flex items-center gap-2">
                <ClipboardList  size={20} /> Autoevaluaciones
              </Link>
            </li>
            {/*FOROS */}
            <li>
              <Link href="/foros" className="flex items-center gap-2">
                <MessageCircleMore  size={20} /> Foros
              </Link>
            </li>
            <li className="my-40">
              
            </li>
          </ul>
        </nav>
      </aside>

      {/* Toggle Button */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 bg-[var(--colorBase)] text-white p-2 rounded-lg shadow-md transition"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>
    </>
  );
}
