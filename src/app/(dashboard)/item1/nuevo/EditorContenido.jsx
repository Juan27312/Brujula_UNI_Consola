"use client";

import { useEffect, useId, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";

import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Link2,
  Unlink,
  Eye,
  Pencil,
  Undo2,
  Redo2,
} from "lucide-react";
import "./EditorContenido.css";

export default function EditorContenido({
  value = "",
  onChange,
  disabled = false,
}) {
  const [enlace, setEnlace] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const urlId = useId();
  const urlRef = useRef(null);
  const seleccion = useRef(null);
  const cambio = useRef(onChange);
  const ultimo = useRef(value);
  cambio.current = onChange;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: {
          openOnClick: false,
          autolink: false,
          defaultProtocol: "https",
          isAllowedUri: (href, ctx) =>
            ctx.defaultValidate(href) && /^https?:\/\//i.test(href),
        },
      }),
      Markdown,
    ],
    content: value || "",
    contentType: "markdown",
    immediatelyRender: false,
    editable: !disabled,
    editorProps: {
      attributes: {
        id: "descripcion",
        role: "textbox",
        "aria-label": "Contenido",
        "aria-multiline": "true",
        class: "brp-editor-document",
      },
    },
    onUpdate: ({ editor }) => {
      const texto = editor.getMarkdown();
      ultimo.current = texto;
      cambio.current(texto);
    },
  });

  useEffect(() => {
    if (!editor || value === ultimo.current) return;
    ultimo.current = value;
    editor.commands.setContent(value || "", {
      contentType: "markdown",
      emitUpdate: false,
    });
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled && !enlace, false);
  }, [editor, disabled, enlace]);
  useEffect(() => {
    if (enlace) urlRef.current?.focus();
  }, [enlace]);

  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            link: e.isActive("link"),
            undo: e.can().undo(),
            redo: e.can().redo(),
          }
        : null,
  });

  const bloqueado = disabled || enlace || !editor;
  const ejecutar = (accion) => {
    if (!bloqueado) accion(editor.chain().focus()).run();
  };
  function abrirEnlace() {
    if (bloqueado) return;
    seleccion.current = {
      from: editor.state.selection.from,
      to: editor.state.selection.to,
    };
    setUrl(editor.getAttributes("link").href || "");
    setError("");
    setEnlace(true);
  }
  function cerrarEnlace() {
    setEnlace(false);
    setError("");
    requestAnimationFrame(() => {
      if (!editor?.isDestroyed && !disabled) editor?.commands.focus();
    });
  }
  function aplicarEnlace() {
    if (!editor || disabled) return;
    let destino;
    try {
      destino = new URL(url.trim());
      if (!["http:", "https:"].includes(destino.protocol) || !destino.hostname)
        throw new Error();
    } catch {
      setError("Ingrese una dirección web válida.");
      return;
    }
    const rango = seleccion.current;
    let cadena = editor.chain().setTextSelection(rango);
    if (rango.from === rango.to && !editor.isActive("link")) {
      cadena = cadena.insertContent({
        type: "text",
        text: destino.href,
        marks: [{ type: "link", attrs: { href: destino.href } }],
      });
    } else {
      cadena = cadena.extendMarkRange("link").setLink({ href: destino.href });
    }
    cadena.run();
    cerrarEnlace();
  }
  const herramientas = [
    ["h2", null, "Título", (c) => c.toggleHeading({ level: 2 })],
    ["h3", null, "Subtítulo", (c) => c.toggleHeading({ level: 3 })],
    ["bold", Bold, "Negrita", (c) => c.toggleBold()],
    ["italic", Italic, "Cursiva", (c) => c.toggleItalic()],
    ["bullet", List, "Viñetas", (c) => c.toggleBulletList()],
    ["ordered", ListOrdered, "Lista numerada", (c) => c.toggleOrderedList()],
    ["quote", Quote, "Cita", (c) => c.toggleBlockquote()],
    ["link", Link2, "Insertar o editar enlace", null],
    [
      "unlink",
      Unlink,
      "Quitar enlace",
      (c) => c.extendMarkRange("link").unsetLink(),
    ],
    ["undo", Undo2, "Deshacer", (c) => c.undo()],
    ["redo", Redo2, "Rehacer", (c) => c.redo()],
  ];
  return (
    <div className="brp-editor">
      <div
        className="brp-editor-toolbar"
        role="group"
        aria-label="Formato del contenido"
      >
        {herramientas.map(([tipo, Icono, titulo, accion]) => (
          <button
            key={tipo}
            type="button"
            title={titulo}
            aria-label={titulo}
            aria-pressed={
              ["undo", "redo", "unlink"].includes(tipo)
                ? undefined
                : !!estado?.[tipo]
            }
            className={!Icono ? "brp-editor-heading-label" : undefined}
            disabled={
              bloqueado ||
              (["undo", "redo"].includes(tipo) && !estado?.[tipo]) ||
              (tipo === "unlink" && !estado?.link)
            }
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => (tipo === "link" ? abrirEnlace() : ejecutar(accion))}
          >
            {Icono ? <Icono size={18} /> : tipo === "h2" ? "H₂" : "H₃"}
          </button>
        ))}
      </div>
      {enlace && (
        <div className="brp-editor-link">
          <label htmlFor={urlId}>Dirección del enlace</label>
          <input
            ref={urlRef}
            id={urlId}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                aplicarEnlace();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                cerrarEnlace();
              }
            }}
          />
          {error && <span role="alert">{error}</span>}
          <button type="button" onClick={aplicarEnlace} disabled={disabled}>
            Aplicar
          </button>
          <button type="button" onClick={cerrarEnlace}>
            Cancelar
          </button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
