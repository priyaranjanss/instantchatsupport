import {
    Monitor,
    LayoutDashboard,
    Settings,
    Image as ImageIcon,
    Type,
    MessageSquare,
    BarChart,
    Users,
    Link,
    Phone,
    FileText,
    Palette,
    Globe,
    Target,
    X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface SidebarProps {
    activeTab: string;
    setActiveTab: (tab: string) => void;
    isCollapsed?: boolean;
    onClose?: () => void;
}

interface MenuItem {
    id: string;
    label: string;
    icon: any;
    category: "General" | "Sections" | "Content" | "Design";
}

const menuItems: MenuItem[] = [
    // Sections
    { id: "hero", label: "Hero Section", icon: LayoutDashboard, category: "Sections" },
    { id: "features", label: "Features", icon: Type, category: "Sections" },
    { id: "stats", label: "Stats", icon: BarChart, category: "Sections" },
    { id: "testimonials", label: "Testimonials", icon: Users, category: "Sections" },
    { id: "howItWorks", label: "How It Works", icon: Settings, category: "Sections" },
    { id: "useCases", label: "Use Cases", icon: Target, category: "Sections" },

    // Content
    { id: "contact", label: "Contact Section", icon: Phone, category: "Content" },
    { id: "legal", label: "Legal Pages", icon: FileText, category: "Content" },
];

export function Sidebar({ activeTab, setActiveTab, isCollapsed = false, onClose }: SidebarProps) {
    const categories = ["General", "Design", "Sections", "Content"];

    return (
        <div className={cn(
            "flex flex-col h-full bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 transition-all duration-300",
            isCollapsed ? "w-16" : "w-64"
        )}>
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                {!isCollapsed && (
                    <h2 className="text-lg font-semibold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent truncate">
                        Page Editor
                    </h2>
                )}
                {onClose && (
                    <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden h-8 w-8">
                        <X className="h-4 w-4" />
                    </Button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto py-4">
                {categories.map((category) => {
                    const items = menuItems.filter(item => item.category === category);
                    if (items.length === 0) return null;

                    return (
                        <div key={category} className="mb-6">
                            {!isCollapsed && (
                                <h3 className="px-4 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    {category}
                                </h3>
                            )}
                            <div className="space-y-1 px-2">
                                {items.map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => setActiveTab(item.id)}
                                        className={cn(
                                            "w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                                            activeTab === item.id
                                                ? "bg-primary/10 text-primary border border-primary/20"
                                                : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100",
                                            isCollapsed && "justify-center px-2"
                                        )}
                                        title={isCollapsed ? item.label : undefined}
                                    >
                                        <item.icon className={cn("h-4 w-4", activeTab === item.id ? "text-primary" : "")} />
                                        {!isCollapsed && <span>{item.label}</span>}
                                    </button>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
