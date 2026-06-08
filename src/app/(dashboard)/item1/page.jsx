"use client";
import { Suspense } from "react";
import Item1 from "./Item1"
export default function Page(){
    return (
        <Suspense fallback={<p>Cargando...</p>}>
           <Item1></Item1>
        </Suspense>
    );
}