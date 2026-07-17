import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    MessageSquare,
    Mail,
    Clock,
    Zap,
    Play,
    Webhook,
    UserPlus,
    Bell,
    ArrowRightCircle,
    MousePointerClick
} from "lucide-react";

// --- Icons Mapping ---
const iconMap: Record<string, React.ReactNode> = {
    // Triggers
    "conversation.started": <MessageSquare className="h-4 w-4" />,
    "message.received": <MessageSquare className="h-4 w-4" />,
    "lead.created": <UserPlus className="h-4 w-4" />,
    "exit.intent": <MousePointerClick className="h-4 w-4" />, // Placeholder for exit intent

    // Actions
    "send_message": <MessageSquare className="h-4 w-4" />,
    "send_email": <Mail className="h-4 w-4" />,
    "wait": <Clock className="h-4 w-4" />,
    "call_webhook": <Webhook className="h-4 w-4" />,
    "create_lead": <UserPlus className="h-4 w-4" />,
    "send_notification": <Bell className="h-4 w-4" />,

    // Default
    "default": <Zap className="h-4 w-4" />
};

const getIcon = (type: string) => iconMap[type] || iconMap["default"];

// --- Base Node Component ---
interface BaseNodeProps {
    children: React.ReactNode;
    selected?: boolean;
    colorClass?: string;
    handleSource?: boolean;
    handleTarget?: boolean;
}

const BaseNode = ({ children, selected, colorClass = "border-gray-200", handleSource = true, handleTarget = true }: BaseNodeProps) => {
    return (
        <div className={`relative group transition-all duration-200 ${selected ? "scale-105" : ""}`}>
            {handleTarget && (
                <Handle
                    type="target"
                    position={Position.Top}
                    className="w-3 h-3 bg-muted-foreground border-2 border-white !top-[-6px]"
                />
            )}

            <Card className={`w-[280px] shadow-sm hover:shadow-md transition-shadow border-t-4 ${colorClass} ${selected ? "ring-2 ring-primary ring-offset-2" : ""}`}>
                {children}
            </Card>

            {handleSource && (
                <Handle
                    type="source"
                    position={Position.Bottom}
                    className="w-3 h-3 bg-muted-foreground border-2 border-white !bottom-[-6px]"
                />
            )}
        </div>
    );
};

// --- Start Node ---
export const StartNode = memo(({ data, selected }: NodeProps) => {
    return (
        <div className={`relative group transition-all duration-200 ${selected ? "scale-105" : ""}`}>
            <div className={`px-6 py-3 rounded-full shadow-md bg-emerald-600 text-white font-semibold flex items-center gap-2 border-2 border-emerald-700 ${selected ? "ring-2 ring-emerald-400 ring-offset-2" : ""}`}>
                <Play className="h-4 w-4 fill-current" />
                <span>Start</span>
            </div>
            <Handle
                type="source"
                position={Position.Bottom}
                className="w-3 h-3 bg-white border-2 border-emerald-700"
            />
        </div>
    );
});

// --- Trigger Node ---
export const TriggerNode = memo(({ data, selected }: NodeProps) => {
    return (
        <BaseNode selected={selected} colorClass="border-blue-500" handleTarget={false}>
            <CardHeader className="p-3 pb-2 bg-blue-50/50">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded bg-blue-100 text-blue-600">
                        {getIcon(data.type)}
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Trigger</div>
                        <CardTitle className="text-sm font-medium leading-none mt-0.5">
                            {data.label || "Select Trigger"}
                        </CardTitle>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-3 pt-2 text-xs text-muted-foreground">
                {data.description || "Active when condition is met"}
            </CardContent>
        </BaseNode>
    );
});

// --- Action Node ---
export const ActionNode = memo(({ data, selected }: NodeProps) => {
    const isMessage = data.type === "send_message";
    const isEmail = data.type === "send_email";
    const isWait = data.type === "wait";

    let previewText = "Configure action...";
    if (isMessage) previewText = data.config?.message ? `"${data.config.message.substring(0, 30)}${data.config.message.length > 30 ? "..." : ""}"` : "No message set";
    if (isEmail) previewText = data.config?.subject ? `Subject: ${data.config.subject}` : "No subject set";
    if (isWait) previewText = data.config?.duration ? `Wait for ${data.config.duration} ${data.config.unit || 'seconds'}` : "No duration set";


    return (
        <BaseNode selected={selected} colorClass="border-slate-500">
            <CardHeader className="p-3 pb-2 bg-slate-50/50">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded bg-slate-100 text-slate-600">
                            {getIcon(data.type)}
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</div>
                            <CardTitle className="text-sm font-medium leading-none mt-0.5">
                                {data.label || "Select Action"}
                            </CardTitle>
                        </div>
                    </div>
                    {/* Optional: Add status indicator or actions here */}
                </div>
            </CardHeader>
            <CardContent className="p-3 pt-2">
                <div className="bg-muted/50 p-2 rounded text-xs text-muted-foreground break-all">
                    {previewText}
                </div>
            </CardContent>
        </BaseNode>
    );
});

StartNode.displayName = "StartNode";
TriggerNode.displayName = "TriggerNode";
ActionNode.displayName = "ActionNode";
