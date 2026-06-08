"use client";
import { Suspense } from "react";
import Nuevo from "./Nuevo";
export default function Page(){
    return(
        <Suspense fallback={<p>Cargando...</p>}>
            <Nuevo></Nuevo>
        </Suspense>
    );
}