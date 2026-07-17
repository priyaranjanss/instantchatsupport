import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

interface SectionHeaderProps {
    title: string;
    description?: string;
    enabled?: boolean;
    onToggle?: (enabled: boolean) => void;
    children?: React.ReactNode;
}

export function SectionHeader({
    title,
    description,
    enabled,
    onToggle,
    children
}: SectionHeaderProps) {
    return (
        <Card className="border-l-4 border-l-primary shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                    <div className="space-y-1">
                        <CardTitle className="text-xl font-bold">{title}</CardTitle>
                        {description && (
                            <CardDescription className="text-sm max-w-2xl">
                                {description}
                            </CardDescription>
                        )}
                    </div>

                    {onToggle && (
                        <div className="flex items-center gap-2 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 rounded-lg border">
                            <Switch
                                checked={enabled}
                                onCheckedChange={onToggle}
                                id={`toggle-${title}`}
                            />
                            <Label
                                htmlFor={`toggle-${title}`}
                                className="text-sm font-medium cursor-pointer"
                            >
                                {enabled ? "Enabled" : "Disabled"}
                            </Label>
                        </div>
                    )}
                </div>
            </CardHeader>
            {children && (
                <CardContent>
                    {children}
                </CardContent>
            )}
        </Card>
    );
}
