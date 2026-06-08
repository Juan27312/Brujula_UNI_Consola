"use client";
import {Suspense} from "react";
import Consejo from "./Consejo";
export default function Page(){
    return(
        <Suspense fallback={<p>Cargando...</p>}>
           <Consejo></Consejo>
        </Suspense>
    );
}