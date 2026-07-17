import { useState } from "react";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2, GripVertical, Pencil, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

// --- Sortable Item Component ---
interface SortableItemProps {
    id: string;
    children: React.ReactNode;
    onRemove: () => void;
    title: string;
    isExpanded: boolean;
    onToggleExpand: () => void;
}

function SortableItem({ id, children, onRemove, title, isExpanded, onToggleExpand }: SortableItemProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div ref={setNodeRef} style={style} className="mb-4 group">
            <Card className={cn(
                "border transition-all duration-200",
                isExpanded ? "ring-2 ring-primary/10 shadow-lg" : "hover:border-primary/50"
            )}>
                <div className="flex items-center gap-3 p-4 bg-zinc-50/50 dark:bg-zinc-900/50 rounded-t-lg">
                    {/* Drag Handle */}
                    <button
                        {...attributes}
                        {...listeners}
                        className="cursor-move text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors p-1"
                    >
                        <GripVertical className="h-5 w-5" />
                    </button>

                    {/* Title / Summary */}
                    <div
                        className="flex-1 font-medium text-sm truncate cursor-pointer select-none"
                        onClick={onToggleExpand}
                    >
                        {title || "New Item"}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onToggleExpand}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-primary"
                        >
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onRemove}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Expandable Content Form */}
                {isExpanded && (
                    <CardContent className="p-4 border-t pt-6 bg-white dark:bg-zinc-950 rounded-b-lg">
                        {children}
                    </CardContent>
                )}
            </Card>
        </div>
    );
}

// --- Main List Component ---
interface DynamicFormListProps<T> {
    activeItems: T[];
    onUpdate: (newItems: T[]) => void;
    renderItem: (item: T, onChange: (updatedItem: T) => void) => React.ReactNode;
    getItemTitle: (item: T) => string;
    createParams: () => T; // Factory function to create a new item
    addButtonText?: string;
    emptyText?: string;
    title?: string;
    description?: string;
}

export function DynamicFormList<T extends { id: string }>({
    activeItems,
    onUpdate,
    renderItem,
    getItemTitle,
    createParams,
    addButtonText = "Add Item",
    emptyText = "No items added yet.",
    title,
    description
}: DynamicFormListProps<T>) {
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = activeItems.findIndex((item) => item.id === active.id);
            const newIndex = activeItems.findIndex((item) => item.id === over.id);
            onUpdate(arrayMove(activeItems, oldIndex, newIndex));
        }
    };

    const addItem = () => {
        const newItem = createParams();
        onUpdate([...activeItems, newItem]);
        setExpandedId(newItem.id); // Auto expand new item
    };

    const removeItem = (id: string) => {
        if (!confirm("Are you sure you want to delete this item?")) return;
        onUpdate(activeItems.filter(item => item.id !== id));
    };

    const updateItem = (id: string, updatedFields: Partial<T>) => {
        const newItems = activeItems.map(item =>
            item.id === id ? { ...item, ...updatedFields } : item
        );
        onUpdate(newItems);
    };

    return (
        <div className="space-y-4">
            {title && (
                <div className="mb-4">
                    <h3 className="text-lg font-semibold">{title}</h3>
                    {description && <p className="text-sm text-muted-foreground">{description}</p>}
                </div>
            )}

            {activeItems.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed rounded-lg bg-zinc-50/50 dark:bg-zinc-900/50">
                    <p className="text-muted-foreground mb-4">{emptyText}</p>
                    <Button onClick={addItem} variant="outline" className="gap-2">
                        <Plus className="h-4 w-4" />
                        {addButtonText}
                    </Button>
                </div>
            )}

            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <SortableContext
                    items={activeItems.map(item => item.id)}
                    strategy={verticalListSortingStrategy}
                >
                    {activeItems.map((item) => (
                        <SortableItem
                            key={item.id}
                            id={item.id}
                            title={getItemTitle(item)}
                            onRemove={() => removeItem(item.id)}
                            isExpanded={expandedId === item.id}
                            onToggleExpand={() => setExpandedId(expandedId === item.id ? null : item.id)}
                        >
                            {renderItem(item, (updated) => updateItem(item.id, updated))}
                        </SortableItem>
                    ))}
                </SortableContext>
            </DndContext>

            {activeItems.length > 0 && (
                <Button onClick={addItem} variant="outline" className="w-full border-dashed gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-muted-foreground">
                    <Plus className="h-4 w-4" />
                    {addButtonText}
                </Button>
            )}
        </div>
    );
}
