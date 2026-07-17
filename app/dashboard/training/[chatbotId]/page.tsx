"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Save, ArrowLeft, FileText, Plus, Search, Filter, X, Sparkles, BarChart } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { useRequireSubscription } from "@/components/subscription-context";

export default function ChatbotKnowledgePage() {
    const params = useParams();
    const router = useRouter();
    const chatbotId = params.chatbotId as string;

    const [chatbot, setChatbot] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [knowledgeEntries, setKnowledgeEntries] = useState<any[]>([]);
    const [newKnowledge, setNewKnowledge] = useState({ title: '', content: '', category: '' });
    const [editingKnowledge, setEditingKnowledge] = useState<any>(null);
    const { guardAction } = useRequireSubscription();

    // Search and filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [showAddForm, setShowAddForm] = useState(false);

    useEffect(() => {
        fetchChatbot();
        fetchKnowledge();
    }, []);

    const fetchChatbot = async () => {
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`/api/chatbots/${chatbotId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                router.push("/dashboard/training");
                return;
            }

            const data = await res.json();
            setChatbot(data);
        } catch (error) {
            console.error("Chatbot fetch error:", error);
            router.push("/dashboard/training");
        } finally {
            setLoading(false);
        }
    };

    const fetchKnowledge = async () => {
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            setKnowledgeEntries(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Knowledge fetch error:", error);
        }
    };

    const handleAddKnowledge = async () => {
        await guardAction(async () => {
        if (!newKnowledge.title || !newKnowledge.content) {
            alert("Please fill in title and content");
            return;
        }

        try {
            const token = localStorage.getItem("token");
            await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(newKnowledge),
            });
            setNewKnowledge({ title: '', content: '', category: '' });
            setShowAddForm(false);
            fetchKnowledge();
            alert("Knowledge entry added!");
        } catch (error) {
            console.error("Add knowledge error:", error);
            alert("Failed to add knowledge entry");
        }
        });
    };

    const handleEditKnowledge = (entry: any) => {
        setEditingKnowledge({ ...entry });
    };

    const handleCancelEdit = () => {
        setEditingKnowledge(null);
    };

    const handleUpdateKnowledge = async () => {
        if (!editingKnowledge?.title || !editingKnowledge?.content) {
            alert("Please fill in title and content");
            return;
        }

        try {
            const token = localStorage.getItem("token");
            await fetch(`/api/chatbots/${chatbotId}/knowledge?entryId=${editingKnowledge.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    title: editingKnowledge.title,
                    content: editingKnowledge.content,
                    category: editingKnowledge.category,
                }),
            });
            setEditingKnowledge(null);
            fetchKnowledge();
            alert("Knowledge entry updated!");
        } catch (error) {
            console.error("Update knowledge error:", error);
            alert("Failed to update knowledge entry");
        }
    };

    const handleDeleteKnowledge = async (entryId: string) => {
        if (!confirm("Delete this knowledge entry?")) return;

        try {
            const token = localStorage.getItem("token");
            await fetch(`/api/chatbots/${chatbotId}/knowledge?entryId=${entryId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            fetchKnowledge();
            setEditingKnowledge(null);
        } catch (error) {
            console.error("Delete knowledge error:", error);
        }
    };

    // Get unique categories
    const categories = useMemo(() => {
        const cats = knowledgeEntries
            .map(entry => entry.category)
            .filter(Boolean);
        return ['all', ...Array.from(new Set(cats))];
    }, [knowledgeEntries]);

    // Filter and search entries
    const filteredEntries = useMemo(() => {
        return knowledgeEntries.filter(entry => {
            const matchesSearch =
                entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                entry.content.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesCategory =
                selectedCategory === 'all' ||
                entry.category === selectedCategory;

            return matchesSearch && matchesCategory;
        });
    }, [knowledgeEntries, searchQuery, selectedCategory]);

    // Calculate stats
    const stats = useMemo(() => {
        const totalEntries = knowledgeEntries.length;
        const totalWords = knowledgeEntries.reduce((sum, entry) =>
            sum + entry.content.split(/\s+/).length, 0
        );
        const categoriesCount = new Set(knowledgeEntries.map(e => e.category).filter(Boolean)).size;

        return { totalEntries, totalWords, categoriesCount };
    }, [knowledgeEntries]);

    if (loading) {
        return (
            <PremiumProtection>
                <DashboardLayout>
                    <div className="animate-pulse space-y-4">
                        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
                        <div className="h-64 bg-gray-200 rounded"></div>
                    </div>
                </DashboardLayout>
            </PremiumProtection>
        );
    }

    return (
        <PremiumProtection>
            <DashboardLayout>
                <div className="space-y-6">
                    {/* Header */}
                    <div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push("/dashboard/training")}
                            className="mb-3 -ml-2 hover:bg-primary/10"
                        >
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Knowledge Base
                        </Button>
                        <div className="flex items-start justify-between">
                            <div>
                                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                                    {chatbot?.name || "Chatbot"}
                                </h1>
                                <p className="text-muted-foreground text-sm sm:text-base mt-1">
                                    Train your chatbot with custom knowledge and information
                                </p>
                            </div>
                            <Button
                                onClick={() => setShowAddForm(!showAddForm)}
                                className="bg-primary hover:opacity-90 shadow-lg"
                            >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Entry
                            </Button>
                        </div>
                    </div>

                    {/* Add New Knowledge Form - Collapsible */}
                    {showAddForm && (
                        <Card className="border-primary/30 shadow-lg">
                            <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/60">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="flex items-center gap-2">
                                        <Plus className="h-5 w-5 text-primary" />
                                        Add New Knowledge Entry
                                    </CardTitle>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setShowAddForm(false)}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                                <CardDescription>
                                    Provide information that your chatbot can use to answer questions
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="kb-title">Entry Title *</Label>
                                        <Input
                                            id="kb-title"
                                            placeholder="e.g., Business Hours, Return Policy"
                                            value={newKnowledge.title}
                                            onChange={(e) => setNewKnowledge({ ...newKnowledge, title: e.target.value })}
                                            className="border-primary/20 focus:border-primary"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="kb-category">Category (Optional)</Label>
                                        <Input
                                            id="kb-category"
                                            placeholder="e.g., FAQ, Policies, Products"
                                            value={newKnowledge.category}
                                            onChange={(e) => setNewKnowledge({ ...newKnowledge, category: e.target.value })}
                                            className="border-primary/20 focus:border-primary"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="kb-content">Content *</Label>
                                    <textarea
                                        id="kb-content"
                                        className="w-full min-h-[150px] px-3 py-2 rounded-md border border-primary/20 bg-background focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                                        placeholder="Add information about your products, services, FAQs, policies, etc.&#10;&#10;Example:&#10;Q: What are your business hours?&#10;A: We are open Monday-Friday, 9 AM - 6 PM."
                                        value={newKnowledge.content}
                                        onChange={(e) => setNewKnowledge({ ...newKnowledge, content: e.target.value })}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        {newKnowledge.content.split(/\s+/).filter(Boolean).length} words
                                    </p>
                                </div>
                                <Button
                                    onClick={handleAddKnowledge}
                                    className="w-full bg-primary hover:opacity-90 shadow-md"
                                >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Knowledge Entry
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                    {/* Search and Filter Bar */}
                    <Card className="border-gray-200">
                        <CardContent className="pt-6">
                            <div className="flex flex-col sm:flex-row gap-4">
                                <div className="flex-1 relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search knowledge entries..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="pl-10 border-gray-300 focus:border-primary"
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    <Filter className="h-4 w-4 text-muted-foreground" />
                                    <select
                                        value={selectedCategory}
                                        onChange={(e) => setSelectedCategory(e.target.value)}
                                        className="px-3 py-2 rounded-md border border-gray-300 bg-background focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                                    >
                                        {categories.map(cat => (
                                            <option key={cat} value={cat}>
                                                {cat === 'all' ? 'All Categories' : cat}
                                            </option>
                                        ))}
                                    </select>
                                    {(searchQuery || selectedCategory !== 'all') && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => {
                                                setSearchQuery('');
                                                setSelectedCategory('all');
                                            }}
                                        >
                                            <X className="h-4 w-4 mr-1" />
                                            Clear
                                        </Button>
                                    )}
                                </div>
                            </div>
                            {filteredEntries.length !== knowledgeEntries.length && (
                                <p className="text-sm text-muted-foreground mt-3">
                                    Showing {filteredEntries.length} of {knowledgeEntries.length} entries
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    {/* Knowledge Entries Grid */}
                    {filteredEntries.length === 0 ? (
                        <Card className="border-dashed border-2">
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <FileText className="h-16 w-16 text-muted-foreground/50 mb-4" />
                                <h3 className="text-lg font-semibold mb-2">
                                    {knowledgeEntries.length === 0 ? 'No knowledge entries yet' : 'No matching entries'}
                                </h3>
                                <p className="text-sm text-muted-foreground text-center max-w-md">
                                    {knowledgeEntries.length === 0
                                        ? 'Add your first knowledge entry to start training your chatbot'
                                        : 'Try adjusting your search or filter criteria'
                                    }
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
                            {filteredEntries.map((entry) => (
                                <div key={entry.id}>
                                    {editingKnowledge?.id === entry.id ? (
                                        /* Edit Mode */
                                        <Card className="border-2 border-primary shadow-lg">
                                            <CardHeader className="bg-primary/5">
                                                <CardTitle className="text-lg">Edit Entry</CardTitle>
                                            </CardHeader>
                                            <CardContent className="space-y-4 pt-6">
                                                <div>
                                                    <Label htmlFor="edit-title">Title</Label>
                                                    <Input
                                                        id="edit-title"
                                                        value={editingKnowledge.title}
                                                        onChange={(e) => setEditingKnowledge({ ...editingKnowledge, title: e.target.value })}
                                                        className="mt-1"
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor="edit-category">Category (Optional)</Label>
                                                    <Input
                                                        id="edit-category"
                                                        value={editingKnowledge.category || ''}
                                                        onChange={(e) => setEditingKnowledge({ ...editingKnowledge, category: e.target.value })}
                                                        className="mt-1"
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor="edit-content">Content</Label>
                                                    <textarea
                                                        id="edit-content"
                                                        value={editingKnowledge.content}
                                                        onChange={(e) => setEditingKnowledge({ ...editingKnowledge, content: e.target.value })}
                                                        className="w-full min-h-[150px] px-3 py-2 rounded-md border border-input bg-background mt-1"
                                                    />
                                                </div>
                                                <div className="flex gap-2">
                                                    <Button onClick={handleUpdateKnowledge} className="flex-1 bg-primary hover:bg-primary">
                                                        <Save className="h-4 w-4 mr-2" />
                                                        Update
                                                    </Button>
                                                    <Button onClick={handleCancelEdit} variant="outline" className="flex-1">
                                                        Cancel
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDeleteKnowledge(entry.id)}
                                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                    >
                                                        Delete
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        /* View Mode - Modern Card */
                                        <Card
                                            className="group cursor-pointer hover:shadow-lg hover:border-primary/50 transition-all duration-200 h-full"
                                            onClick={() => handleEditKnowledge(entry)}
                                        >
                                            <CardHeader>
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <CardTitle className="text-lg group-hover:text-primary transition-colors line-clamp-1">
                                                            {entry.title}
                                                        </CardTitle>
                                                        {entry.category && (
                                                            <Badge className="mt-2 bg-primary/10 text-primary hover:bg-primary/20 border-primary/20">
                                                                {entry.category}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteKnowledge(entry.id);
                                                        }}
                                                        className="text-red-600 hover:text-red-700 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </CardHeader>
                                            <CardContent>
                                                <p className="text-sm text-muted-foreground line-clamp-3">
                                                    {entry.content}
                                                </p>
                                                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                                                    <p className="text-xs text-muted-foreground">
                                                        {entry.content.split(/\s+/).filter(Boolean).length} words
                                                    </p>
                                                    <p className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                                                        Click to edit →
                                                    </p>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Tips */}
                    <Card className="bg-gradient-to-r from-secondary/60 to-background border-primary/15">
                        <CardContent className="pt-6">
                            <div className="flex gap-3">
                                <Sparkles className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-medium text-blue-900 mb-1">
                                        💡 Pro Tips for Better Knowledge Base
                                    </p>
                                    <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                                        <li>Use clear, descriptive titles for easy searching</li>
                                        <li>Organize entries with categories for better filtering</li>
                                        <li>Include common questions and detailed answers</li>
                                        <li>Keep content specific and well-structured</li>
                                    </ul>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </DashboardLayout>
        </PremiumProtection>
    );
}
