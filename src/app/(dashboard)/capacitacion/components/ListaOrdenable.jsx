"use client";
import {useState, useRef} from "react";
import {DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter} from "@dnd-kit/core";
import {SortableContext, useSortable, verticalListSortingStrategy, sortableKeyboardCoordinates, arrayMove} from "@dnd-kit/sortable";
import {GripVertical} from "lucide-react";
import styles from "./ListaOrdenable.module.css";

function Fila({item, index, disabled, renderItem}) {
  const {attributes,listeners,setNodeRef,setActivatorNodeRef,transform,transition,isDragging} = useSortable({id:String(item.id),disabled});
  return <div ref={setNodeRef} className={styles.fila} data-arrastrando={isDragging} style={{transform:transform?`translate3d(${transform.x}px, ${transform.y}px, 0)`:undefined,transition}}>
    <div className={styles.contenido}>{renderItem(item,index)}</div>
    {!disabled && <button type="button" ref={setActivatorNodeRef} className={styles.asa} {...attributes} {...listeners} aria-label={`Reordenar elemento ${index+1}`} title="Arrastrar para cambiar el orden"><GripVertical size={20}/></button>}
  </div>;
}
export default function ListaOrdenable({items,disabled=false,onOrdenar,renderItem}) {
  const [ocupado,setOcupado]=useState(false);
  const lock=useRef(false);
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:6}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
  const ids=items.map(x=>String(x.id));
  const bloqueado=disabled||ocupado||items.length<2;
  async function finalizar({active,over}) {
    if(lock.current||bloqueado||!over||active.id===over.id)return;
    const a=ids.indexOf(String(active.id)), b=ids.indexOf(String(over.id));
    if(a<0||b<0)return;
    lock.current=true;setOcupado(true);
    try {await onOrdenar(ids,arrayMove(ids,a,b));} finally {lock.current=false;setOcupado(false);}
  }
  return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={finalizar} accessibility={{screenReaderInstructions:{draggable:"Presione espacio para tomar el elemento, use las flechas para desplazarlo, espacio para soltarlo o Escape para cancelar."}}}>
    <SortableContext items={ids} strategy={verticalListSortingStrategy}>
      <div className={styles.lista} aria-busy={ocupado}>
        {!bloqueado && <p className={styles.ayuda}>Arrastre los elementos para cambiar su orden.</p>}
        {items.map((item,index)=><Fila key={String(item.id)} item={item} index={index} disabled={bloqueado} renderItem={renderItem}/>)}
      </div>
    </SortableContext>
  </DndContext>;
}
