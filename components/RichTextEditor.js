'use client';

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import TextClass from '../extensions/TextClass'; 
import ResizableImage from '../extensions/ResizableImage';
import Link from "@tiptap/extension-link";
import { useEffect, useState, useRef } from "react";
import { Bold, Italic, List, ListOrdered, Underline, Strikethrough, Quote, AlignLeft, AlignCenter, AlignRight, Link as LinkIcon, Unlink, Code2, Image as ImageIcon,} from "lucide-react";


const CustomHighlight = Highlight.extend({
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: element => element.getAttribute('data-color'),
        renderHTML: attributes => {
          if (!attributes.color) {
            return {};
          }

          return {
            style: `background-color: ${attributes.color}`,
            'data-color': attributes.color,
          };
        },
      },
    };
  },
});

function getCurrentHeading(editor) {
  if (!editor) return 'paragraph';

  const levels = [1, 2, 3, 4, 5, 6];
  for (const level of levels) {
    if (editor.isActive('heading', { level })) {
      return `h${level}`;
    }
  }

  return 'paragraph';
}


export default function RichTextEditor({ content, setContent }) {
  const [showSource, setShowSource] = useState(false);
  const [sourceHTML, setSourceHTML] = useState('');

  const fileInputRef = useRef(null);

    const editor = useEditor({
      extensions: [
         StarterKit.configure({ link: false }),
         TextStyle,
         Color,
         CustomHighlight,
         TextClass,
         TextAlign.configure({ types: ['heading', 'paragraph'] }),
         Link.configure({ openOnClick: false, autolink: false }),
         ResizableImage,
        ],
        content: content || "",
        onUpdate: ({ editor }) => {
          setContent(editor.getHTML());
        },
        editorProps: {
          attributes: {
            class: 'tiptap min-h-[150px] focus:outline-none [&_a]:text-blue-600 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6',
          },
        },                       
        immediatelyRender: false,
      });
            
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) {
    return (
      <div className="border border-gray-500 rounded min-h-[150px] bg-gray-100 p-2">
        Loading editor…
      </div>
    );
  }

  return (
    <div className="border border-gray-500 rounded bg-gray-50">
        
      <div className="flex gap-2 border-b px-2 py-1 bg-indigo-200 rounded-t">
        
      <select
  className="border rounded px-2 py-1 text-sm bg-white"
  onChange={(e) => {
    const value = e.target.value;
    if (!editor) return;

    editor.chain().focus();

    if (value === 'paragraph') {
      editor.chain().setParagraph().run();
    } else if (value.startsWith('h')) {
      const level = parseInt(value[1], 10);
      editor.chain().setHeading({ level }).run();
    }
  }}
  value={getCurrentHeading(editor)}
>
  <option value="paragraph">Paragraph</option>
  <option value="h1">Heading 1</option>
  <option value="h2">Heading 2</option>
  <option value="h3">Heading 3</option>
  <option value="h4">Heading 4</option>
  <option value="h5">Heading 5</option>
  <option value="h6">Heading 6</option>
</select>


        <select
          className="border rounded px-2 py-1 text-sm bg-white"
          onChange={(e) => {
            const size = e.target.value;
            if (!editor) return;
        
            editor.chain().focus().unsetMark('textClass').run();
        
            if (size !== 'default') {
              const sizeClass = {
                small: 'text-small',
                medium: 'text-medium',
                large: 'text-large',
                xlarge: 'text-xlarge',
              }[size];
        
              if (sizeClass) {
                editor.chain().setMark('textClass', { class: sizeClass }).run();
              }
            }
          }}
          value={
            (() => {
              const current = editor?.getAttributes('textClass')?.class;
              switch (current) {
                case 'text-small': return 'small';
                case 'text-medium': return 'medium';
                case 'text-large': return 'large';
                case 'text-xlarge': return 'xlarge';
                default: return 'default';
              }
            })()
          }
        >
          <option value="default">Default</option>
          <option value="small">Small</option>
          <option value="medium">Medium</option>
          <option value="large">Large</option>
          <option value="xlarge">Extra Large</option>
        </select>

        <div className="flex gap-2 items-center">
         <div className="flex items-center gap-1 border rounded px-2 py-1 bg-white">
           <span className="text-sm font-medium">Color</span>
           <input
             type="color"
             onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
             title="Text color"
             className="w-6 h-6 cursor-pointer"
           />
         </div>
       
         <div className="flex items-center gap-1 border rounded px-2 py-1 bg-white">
           <span className="text-sm font-medium">Background</span>
           <input
             type="color"
             onChange={(e) => editor.chain().focus().toggleHighlight({ color: e.target.value }).run()}
             title="Background color"
             className="w-6 h-6 cursor-pointer"
           />
         </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b px-2 py-1 bg-indigo-200 rounded-t">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive('bold') ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <Bold size={16} strokeWidth={4}/>
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive('italic') ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <Italic size={16} strokeWidth={2.5}/>
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive('underline') ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <Underline size={17} strokeWidth={2.5}/>
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive('strike') ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <Strikethrough size={16} strokeWidth={2.5}/>
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive('bulletList') ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <List size={18} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive('orderedList') ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <ListOrdered size={18}/>
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive('blockquote') ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <Quote size={16} strokeWidth={2.5}/>
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive({ textAlign: 'left' }) ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <AlignLeft size={16} strokeWidth={2.5}/>
        </button>
        
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive({ textAlign: 'center' }) ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <AlignCenter size={16} strokeWidth={2.5}/>
        </button>
        
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive({ textAlign: 'right' }) ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <AlignRight size={16} strokeWidth={2.5}/>
        </button>

        <button
          type="button"
          onClick={() => {
            const url = window.prompt("Enter URL");
            if (url) {
              editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
            }
          }}
          className={`p-1 rounded cursor-pointer mr-1 ${
            editor.isActive('link') ? 'bg-indigo-600 text-white' : 'bg-white : hover:bg-gray-100'
          }`}
        >
          <LinkIcon size={16} strokeWidth={2.5} />
        </button>
        
        <button
          type="button"
          onClick={() => editor.chain().focus().unsetLink().run()}
          className="p-1 rounded cursor-pointer mr-1 bg-white : hover:bg-gray-100"
        >
          <Unlink size={16} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={() => {
            setShowSource(prev => {
              const next = !prev;
              if (!next && editor) {
                editor.commands.setContent(sourceHTML);
              }
              return next;
            });
            if (!showSource && editor) {
              setSourceHTML(editor.getHTML());
            }
          }}
          className={`p-1 rounded cursor-pointer ${
            showSource ? 'bg-indigo-600 text-white' : 'bg-white hover:bg-gray-200'
          }`}
          title="Show HTML"
        >
          <Code2 size={17} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-1 rounded cursor-pointer bg-white hover:bg-gray-100"
          title="Insert Image"
        >
          <ImageIcon size={18} strokeWidth={2.5} />
        </button>

      </div>

      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = () => {
              editor
                .chain()
                .focus()
                .insertContent({
                  type: 'image',
                  attrs: {
                    src: reader.result,
                    width: 'auto',
                    height: 'auto',
                  },
                })
                .run();
            };
            reader.readAsDataURL(file);
            e.target.value = ""; // reset so you can select the same file again
          }
        }}
        style={{ display: "none" }}
      />


      <div className="p-2">
        <EditorContent editor={editor} />
      </div>
     
      {showSource && (
        <textarea
          value={sourceHTML}
          onChange={(e) => {
            setSourceHTML(e.target.value);
            editor?.commands.setContent(e.target.value);
          }}
          className="mt-2 w-full p-2 border rounded bg-gray-100 text-sm font-mono min-h-[200px]"
        />
      )}

    </div>
  );
}
