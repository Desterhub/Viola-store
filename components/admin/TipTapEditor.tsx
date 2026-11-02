"use client";

import React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Link as LinkIcon,
  Image as ImageIcon,
  AlignLeft,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface TipTapEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function TipTapEditor({ value, onChange, placeholder }: TipTapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false,
      }),
      Image,
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class:
          "min-h-[140px] p-4 text-xs text-[#111111] focus:outline-none max-w-none prose prose-sm",
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  if (!editor) return null;

  const setLink = () => {
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("Enter URL:", previousUrl);
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const addImage = () => {
    const url = window.prompt("Enter Image URL:");
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  return (
    <div className="border border-[#E5E7EB] rounded-2xl overflow-hidden bg-white focus-within:border-[#111111] transition-colors">
      {/* TipTap Toolbar matching Image 4 */}
      <div className="bg-[#F9FAFB] border-b border-[#E5E7EB] px-3 py-2 flex items-center gap-1 flex-wrap">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={cn(
            "p-1.5 rounded-lg text-[#6B7280] hover:text-[#111111] hover:bg-[#E5E7EB] transition-colors",
            editor.isActive("bold") && "bg-[#E5E7EB] text-[#111111]"
          )}
          aria-label="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={cn(
            "p-1.5 rounded-lg text-[#6B7280] hover:text-[#111111] hover:bg-[#E5E7EB] transition-colors",
            editor.isActive("italic") && "bg-[#E5E7EB] text-[#111111]"
          )}
          aria-label="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={cn(
            "p-1.5 rounded-lg text-[#6B7280] hover:text-[#111111] hover:bg-[#E5E7EB] transition-colors",
            editor.isActive("underline") && "bg-[#E5E7EB] text-[#111111]"
          )}
          aria-label="Underline"
        >
          <UnderlineIcon className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-[1px] bg-[#E5E7EB] mx-1" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={cn(
            "p-1.5 rounded-lg text-[#6B7280] hover:text-[#111111] hover:bg-[#E5E7EB] transition-colors",
            editor.isActive("bulletList") && "bg-[#E5E7EB] text-[#111111]"
          )}
          aria-label="Bullet list"
        >
          <List className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={cn(
            "p-1.5 rounded-lg text-[#6B7280] hover:text-[#111111] hover:bg-[#E5E7EB] transition-colors",
            editor.isActive("orderedList") && "bg-[#E5E7EB] text-[#111111]"
          )}
          aria-label="Numbered list"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-[1px] bg-[#E5E7EB] mx-1" />

        <button
          type="button"
          onClick={setLink}
          className={cn(
            "p-1.5 rounded-lg text-[#6B7280] hover:text-[#111111] hover:bg-[#E5E7EB] transition-colors",
            editor.isActive("link") && "bg-[#E5E7EB] text-[#111111]"
          )}
          aria-label="Insert Link"
        >
          <LinkIcon className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={addImage}
          className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111111] hover:bg-[#E5E7EB] transition-colors"
          aria-label="Insert Image"
        >
          <ImageIcon className="w-3.5 h-3.5" />
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
