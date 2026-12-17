"use client";
import { useEffect, useState } from "react";
import { enlaceMaterial } from "../services/capacitacionService";
export default function MaterialPrivado({ ruta, archivo, tipo, className }) {
  const [estado, setEstado] = useState({ url: "", error: false });
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let activo = true;
    let local = "";
    setEstado({ url: "", error: false });
    if (archivo) {
      local = URL.createObjectURL(archivo);
      setEstado({ url: local, error: false });
    } else if (ruta) {
      enlaceMaterial(ruta).then(url => { if (activo) setEstado({url,error:false}); }).catch(() => { if (activo) setEstado({url:"",error:true}); });
    }
    return () => { activo = false; if (local) URL.revokeObjectURL(local); };
  }, [ruta, archivo, intento]);
  if (!ruta && !archivo) return null;
  if (estado.error) return <div role="alert">No se pudo acceder al material. <button type="button" onClick={() => setIntento(i=>i+1)}>Reintentar</button></div>;
  if (!estado.url) return <p role="status">Preparando material…</p>;
  return tipo === "video" ? <video className={className} style={{width:"100%", aspectRatio:"16 / 9", background:"#262525",borderRadius:10}} controls playsInline preload="metadata" src={estado.url} onError={()=>setEstado({url:"",error:true})}/> : <a href={estado.url} target="_blank" rel="noopener noreferrer">Consultar documento PDF</a>;
}
