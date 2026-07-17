"use client";

import React, { useEffect, useRef, useId } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Script from 'next/script';

interface PolicyEditorProps {
    title: string;
    description: string;
    value: string;
    onChange: (content: string) => void;
}

declare global {
    interface Window {
        tinymce: any;
    }
}

export function PolicyEditor({ title, description, value, onChange }: PolicyEditorProps) {
    const editorRef = useRef<any>(null);
    const textAreaRef = useRef<HTMLTextAreaElement>(null);
    const uniqueId = useId().replace(/:/g, '');
    const id = `editor-${uniqueId}`;

    const initEditor = () => {
        if (typeof window === 'undefined' || !window.tinymce || !textAreaRef.current) {
            return;
        }

        // Cleanup any existing instance with this selector to be safe
        try {
            window.tinymce.remove(`#${id}`);
        } catch (e) { }

        window.tinymce.init({
            selector: `#${id}`,
            license_key: 'gpl',
            base_url: '/tinymce',
            suffix: '.min',
            height: 500,
            plugins: 'preview importcss searchreplace autolink autosave save directionality code visualblocks visualchars fullscreen image link media codesample table charmap pagebreak nonbreaking anchor insertdatetime advlist lists wordcount help charmap quickbars emoticons',
            menubar: 'file edit view insert format tools table help',
            toolbar: 'undo redo | bold italic underline strikethrough | fontfamily fontsize blocks | alignleft aligncenter alignright alignjustify | outdent indent |  numlist bullist | forecolor backcolor removeformat | pagebreak | charmap emoticons | fullscreen  preview save | insertfile image media link anchor codesample | ltr rtl',
            toolbar_sticky: true,
            branding: false,
            promotion: false,
            skin: "oxide",
            content_css: "default",
            setup: (editor: any) => {
                editorRef.current = editor;
                editor.on('change input undo redo execCommand', () => {
                    const content = editor.getContent();
                    onChange(content);
                });
                editor.on('init', () => {
                    editor.setContent(value || "");
                });
            },
            image_advtab: true,
            image_caption: true,
            quickbars_selection_toolbar: 'bold italic | quicklink h2 h3 blockquote quickimage quicktable',
            noneditable_noneditable_class: "mceNonEditable",
            toolbar_mode: 'sliding',
            contextmenu: "link image table",
        });
    };

    useEffect(() => {
        let timer: any;

        // If tinymce is already on window, init after a short delay
        if (typeof window !== 'undefined' && window.tinymce) {
            timer = setTimeout(initEditor, 200);
        }

        return () => {
            if (timer) clearTimeout(timer);
            if (editorRef.current) {
                try {
                    window.tinymce?.remove(`#${id}`);
                } catch (e) { }
                editorRef.current = null;
            }
        };
    }, []);

    // Sync external value changes (like resets or initial data load)
    useEffect(() => {
        if (editorRef.current && editorRef.current.initialized) {
            const currentContent = editorRef.current.getContent();
            if (currentContent !== value) {
                editorRef.current.setContent(value || "");
            }
        }
    }, [value]);

    return (
        <Card>
            <Script
                src="/tinymce/tinymce.min.js"
                strategy="afterInteractive"
                onLoad={() => {
                    setTimeout(initEditor, 100);
                }}
            />
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="min-h-[500px] border rounded-md bg-white text-black">
                    <textarea
                        id={id}
                        ref={textAreaRef}
                        className="w-full min-h-[500px] opacity-0"
                        defaultValue={value}
                    />
                </div>
            </CardContent>
        </Card>
    );
}
