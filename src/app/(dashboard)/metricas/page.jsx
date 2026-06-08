"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Users, Heart, MessageSquare } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const Metricas = () => {
  const [data, setData] = useState({
    totalEstudiantes: 0,
    totalLikes: 0,
    totalComentarios: 0,
    usoSemanal: [],
    usoSemanalCompleto: [],
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 🧠 OPTIMIZACIÓN: Ejecutar consultas en paralelo
        const [estudiantesRes, accesosRes] = await Promise.all([
          supabase
            .from("perfiles_estudiante")
            .select("id", { count: "exact", head: true }),
          supabase.from("registro_accesos").select("fecha_inicio, fecha_fin"),
        ]);

        // Total de estudiantes
        const totalEstudiantes = estudiantesRes.count || 0;

        // Likes totales
        const likesTables = [
          "sub_items1_likes",
          "sub_items2_likes",
          "sub_items3_likes",
          "sub_items4_likes",
          "sub_items5_likes",
          "sub_items6_likes",
        ];

        const likePromises = likesTables.map((t) =>
          supabase.from(t).select("id", { count: "exact", head: true })
        );
        const likeResults = await Promise.all(likePromises);
        const totalLikes = likeResults.reduce(
          (acc, r) => acc + (r.count || 0),
          0
        );

        // Comentarios totales
        const comentarioTables = [
          "sub_items1_comentarios",
          "sub_items2_comentarios",
          "sub_items3_comentarios",
          "sub_items4_comentarios",
          "sub_items5_comentarios",
          "sub_items6_comentarios",
        ];

        const comentarioPromises = comentarioTables.map((t) =>
          supabase.from(t).select("id", { count: "exact", head: true })
        );
        const comentarioResults = await Promise.all(comentarioPromises);
        const totalComentarios = comentarioResults.reduce(
          (acc, r) => acc + (r.count || 0),
          0
        );

        // 🗓️ Calcular rango semanal (domingo a sábado)
        const now = new Date();
        const dayOfWeek = now.getDay(); // 0 = domingo
        const startOfWeek = new Date(now);
        // volver a 0 si estamos 4 entonces restamos 4 y volvemos a 0. para la grafica
        startOfWeek.setDate(now.getDate() - dayOfWeek);
        startOfWeek.setHours(0, 0, 0, 0);
        // unico       no tiene clave unica
        // objeto = {} array []
        const usoMap = {};

        // ultimos dias de la semana actual
        accesosRes.data?.forEach((a) => {
          if (a.fecha_fin) {
            const inicio = new Date(a.fecha_inicio);
            if (inicio >= startOfWeek) {
              const fin = new Date(a.fecha_fin);
              const diffMin = (fin - inicio) / 1000 / 60; // minutos
              // toma solo los primeros 10 caracteres:  2025-10-09
              const dayKey = inicio.toISOString().slice(0, 10);
              // Si el dia no existe lo inicializamos con 0
              if (!usoMap[dayKey]) {
                usoMap[dayKey] = 0;
              }
              usoMap[dayKey] += diffMin;
            }
          }
        });

        // Crear los 7 días de la semana (domingo a sábado)
        const dias = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
        // "STRING":VALOR
        const usoSemanal = dias.map((nombreDia, i) => {
          // COMIENZO DE LA SEMANA
          const d = new Date(startOfWeek);
          // AGREGAR EL VALOS 0 +4 =4
          d.setDate(startOfWeek.getDate() + i);
          // key para obtener las ultimas fecha y ordenar
          const key = d.toISOString().slice(0, 10);
          const fechaFormateada = `${nombreDia} ${d.getDate()}/${
            d.getMonth() + 1
          }`;
          // obtenemos un array ejem:  [{ dia: "Dom 5/10", minutos: 30 },..]

          return {
            dia: fechaFormateada,
            minutos: Math.round(usoMap[key] || 0),
          };
        });

        const usoMapSemanal = {};
        const acceso = accesosRes.data || [];



        acceso.forEach((a)=>{
          if(!a.fecha_fin) return;
          const inicio = new Date(a.fecha_inicio);
          const fin = new Date(a.fecha_fin);

          const year = inicio.getFullYear();
          const week = Math.ceil(((inicio - new Date(year,0,1))/86400000 + inicio.getDate() + 1)/7);
          const weekkey = `${year}-${week}`;

          if(!usoMapSemanal[weekkey]){
            const inicioSemana = new Date(inicio);
            inicioSemana.setDate(inicio.getDate() - inicio.getDay());
            const finSemana = new Date(inicioSemana);
            finSemana.setDate(inicioSemana.getDate()+6);

            usoMapSemanal[weekkey]={
              semana: weekkey,
              desde: `${inicioSemana.getDate().toString().padStart(2,"0")}/${inicioSemana.getMonth()+1}`,
              hasta: `${finSemana.getDate().toString().padStart(2,"0")}/${finSemana.getMonth()+1}`,
              minutos:0,
            };
          }

          const diffMin = (fin-inicio)/1000/60;
          usoMapSemanal[weekkey].minutos += diffMin;

        });

        const usoSemanalCompleto = Object.values(usoMapSemanal)
          .filter((u) => u.minutos > 0)
          .sort((a, b) => a.semana.localeCompare(b.semana));

        setData({
          totalEstudiantes,
          totalLikes,
          totalComentarios,
          usoSemanal,
          usoSemanalCompleto,
        });
      } catch (e) {
        console.error("Error cargando métricas:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="p-6 bg-gradient-to-b from-gray-50 to-gray-100 min-h-screen">
      <h1 className="text-4xl font-bold mb-8 text-gray-800 tracking-tight">
        📊 Panel de Métricas
      </h1>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-t-4 border-blue-500"></div>
        </div>
      ) : (
        <>
          {/* ✅ Cards resumen */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {/* Estudiantes */}
            <div className="bg-white p-6 rounded-2xl shadow-lg border hover:shadow-xl transition-all">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-full">
                  <Users className="text-blue-600" size={28} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-600">
                    Estudiantes Registrados
                  </h2>
                  <p className="text-4xl font-bold text-gray-800">
                    {data.totalEstudiantes}
                  </p>
                </div>
              </div>
            </div>

            {/* Likes */}
            <div className="bg-white p-6 rounded-2xl shadow-lg border hover:shadow-xl transition-all">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-pink-100 rounded-full">
                  <Heart className="text-pink-600" size={28} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-600">
                    Total de Likes
                  </h2>
                  <p className="text-4xl font-bold text-gray-800">
                    {data.totalLikes}
                  </p>
                </div>
              </div>
            </div>

            {/* Comentarios */}
            <div className="bg-white p-6 rounded-2xl shadow-lg border hover:shadow-xl transition-all">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-full">
                  <MessageSquare className="text-green-600" size={28} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-600">
                    Total de Comentarios
                  </h2>
                  <p className="text-4xl font-bold text-gray-800">
                    {data.totalComentarios}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 📊 Gráfico Diario */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border">
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">
              ⏱️ Tiempo de uso acumulado (minutos)
            </h2>

            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.usoSemanal}
                  margin={{ top: 10, right: 20, bottom: 0, left: 0 }}
                >
                  <CartesianGrid strokeDasharray="6 6" />
                  <XAxis dataKey="dia" />
                  <YAxis />
                  <Tooltip
                    formatter={(v) => [`${v} min`, "Tiempo"]}
                    contentStyle={{
                      backgroundColor: "#f9fafb",
                      borderRadius: "10px",
                    }}
                  />
                  <Bar dataKey="minutos" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 📊 Gráfico Semanal */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border mt-10">
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">
              📆 Uso Semanal
            </h2>

            <table className="w-full border-collapse text-center">
              <thead>
                <tr className="bg-gray-100 text-gray-700">
                  <th className="p-2 border">Semana</th>
                  <th className="p-2 border">Desde</th>
                  <th className="p-2 border">Hasta</th>
                  <th className="p-2 border">Minutos</th>
                </tr>
              </thead>
              <tbody>
                {data.usoSemanalCompleto.map((u) => (
                  <tr key={u.semana} className="border-b hover:bg-gray-50">
                    <td className="p-2 border font-medium">{u.semana}</td>
                    <td className="p-2 border">{u.desde}</td>
                    <td className="p-2 border">{u.hasta}</td>
                    <td className="p-2 border">{Math.round(u.minutos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default Metricas;
