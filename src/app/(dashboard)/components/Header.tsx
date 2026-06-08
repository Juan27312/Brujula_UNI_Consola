"use client";
import { useRouter } from "next/navigation";
export default function Header() {
  const router = useRouter();
  const handleLogout = () => {
    document.cookie = "isLoggedIn=; Path=/; Max-Age=0"; // elimina cookie
    router.push("/login");
  };
    return(
         <header className="shadow-md  top-0 z-30">
                 <div className="flex justify-between items-center bg-[var(--colorBase)]  py-2 text-white font-bold text-xl">
                    <p className="text-center flex-1">CONSOLA PARA GESTIÓN DEL APLICATIVO - BRÚJULA FIM UNI</p>
                     <button
          onClick={handleLogout}
          className="m-1 bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 transition"
        >
          Cerrar{" "}
        </button>
                </div>
                <div className="bg-gray-200 py-2 text-sm italic">
                    <p className="text-center" >Antes de publicar, ponte en los zapatos de un estudiante y pregúntate: ¿le resultará útil, claro y motivador este mensaje?</p>
                </div>
        </header>
    );
}