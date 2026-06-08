"use client";
import { Suspense } from "react";
import Editar from "./Editar";
export default function Page(){
    return(
        <Suspense fallback={<p>Cargando...</p>}>
            <Editar></Editar>
        </Suspense>
    );
}