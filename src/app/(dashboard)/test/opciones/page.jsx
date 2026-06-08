
"use client";
import {Suspense} from "react";
import Opciones from "./Opciones";
export default function Page(){
    return(
        <Suspense fallback={<p>Cargando...</p>}>
           <Opciones></Opciones>
        </Suspense>
    );
}