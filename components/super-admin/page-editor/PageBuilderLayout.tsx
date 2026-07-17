import { ReactNode, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Button } from "@/components/ui/button";
import {
    Save,
    Eye,
    Undo,
    Redo,
    ChevronLeft,
    ChevronRight,
    ArrowLeft,
    Menu
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface PageBuilderLayoutProps {
    children: ReactNode; // This will now likely be the CONTENT of the active tab
    activeTab: string;
    setActiveTab: (tab: string) => void;
    onSave: () => void;
    onReset?: () => void;
    isSaving?: boolean;
    onPreviewToggle?: () => void;
    previewDevice: "desktop" | "tablet" | "mobile";
    setPreviewDevice: (device: "desktop" | "tablet" | "mobile") => void;
}

export function PageBuilderLayout({
    children,
    activeTab,
    setActiveTab,
    onSave,
    onReset,
    isSaving = false,
    onPreviewToggle,
    previewDevice,
    setPreviewDevice,
}: PageBuilderLayoutProps) {
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    return (
        <div className="flex h-screen bg-zinc-50 dark:bg-zinc-900 overflow-hidden relative">
            {/* Mobile Sidebar Overlay */}
            {isMobileSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-50 md:hidden transition-opacity"
                    onClick={() => setIsMobileSidebarOpen(false)}
                />
            )}

            {/* Sidebar Container */}
            <div className={cn(
                "fixed inset-y-0 left-0 z-50 md:relative md:z-0 transition-transform duration-300 md:translate-x-0",
                isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full",
                isSidebarCollapsed ? "md:w-16" : "md:w-64"
            )}>
                <Sidebar
                    activeTab={activeTab}
                    setActiveTab={(tab) => {
                        setActiveTab(tab);
                        setIsMobileSidebarOpen(false);
                    }}
                    isCollapsed={isSidebarCollapsed}
                    onClose={() => setIsMobileSidebarOpen(false)}
                />
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* Top Toolbar */}
                <header className="h-14 bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-2 md:px-4 shrink-0">
                    <div className="flex items-center gap-1 md:gap-2">
                        {/* Mobile Menu Toggle */}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setIsMobileSidebarOpen(true)}
                            className="h-8 w-8 md:hidden text-muted-foreground"
                        >
                            <Menu className="h-4 w-4" />
                        </Button>

                        <Link href="/super-admin">
                            <Button variant="ghost" size="sm" className="h-8 gap-1 px-1 md:px-2 text-muted-foreground hover:text-primary">
                                <ArrowLeft className="h-4 w-4" />
                                <span className="hidden sm:inline">Dashboard</span>
                            </Button>
                        </Link>
                    </div>

                    <div className="flex items-center gap-1 md:gap-2">
                        <Button variant="ghost" size="sm" className="hidden lg:flex text-muted-foreground gap-1">
                            <Undo className="h-4 w-4" />
                            Undo
                        </Button>

                        <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 hidden lg:block mx-1" />

                        {onReset && (
                            <Button variant="ghost" size="sm" onClick={onReset} className="hidden sm:flex text-red-500 hover:text-red-700 hover:bg-red-50 gap-1 mr-1">
                                Reset
                            </Button>
                        )}

                        <Button
                            size="sm"
                            onClick={onSave}
                            disabled={isSaving}
                            className="bg-primary hover:bg-primary/90 gap-1.5 h-8 md:h-9"
                        >
                            <Save className="h-4 w-4" />
                            <span className="hidden xs:inline">{isSaving ? "Saving..." : "Save"}</span>
                            <span className="xs:hidden">{isSaving ? "..." : "Save"}</span>
                        </Button>
                    </div>
                </header>

                {/* Content Body */}
                <main className="flex-1 overflow-auto bg-zinc-50/50 dark:bg-zinc-900/50 p-2 sm:p-4 md:p-6 flex justify-center">
                    <div className={cn(
                        "w-full transition-all duration-300 ease-in-out bg-white dark:bg-zinc-950 shadow-sm border border-zinc-200 dark:border-zinc-800 rounded-xl min-h-[500px]",
                        previewDevice === "mobile" ? "max-w-[375px]" :
                            previewDevice === "tablet" ? "max-w-[768px]" :
                                "max-w-5xl"
                    )}>
                        <div className="p-4 sm:p-6 md:p-8">
                            {children}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
