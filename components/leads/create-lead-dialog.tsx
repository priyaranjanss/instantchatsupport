"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Chatbot } from "@/types/lead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { User, Mail, Phone, Building, Briefcase, DollarSign, Bot, X } from "lucide-react";

interface CreateLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chatbots: Chatbot[];
  onCreateLead: (leadData: any) => Promise<void>;
}

export function CreateLeadDialog({
  open,
  onOpenChange,
  chatbots,
  onCreateLead,
}: CreateLeadDialogProps) {
  const [formData, setFormData] = useState({
    chatbotId: "",
    name: "",
    email: "",
    phone: "",
    company: "",
    position: "",
    value: "",
    status: "NEW",
    notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.chatbotId) return;

    setIsSubmitting(true);
    try {
      await onCreateLead({
        ...formData,
        value: formData.value ? parseFloat(formData.value) : undefined,
      });
      onOpenChange(false);
      setFormData({
        chatbotId: "",
        name: "",
        email: "",
        phone: "",
        company: "",
        position: "",
        value: "",
        status: "NEW",
        notes: "",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[100] p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-lead-title"
          className="bg-card border border-border rounded-sm max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        >
          {/* Dialog Header */}
          <div className="p-5 border-b border-border flex items-center justify-between bg-muted/30">
            <div>
              <h2 id="create-lead-title" className="text-lg font-bold text-foreground">Create New Lead</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manually add a potential customer or deal into your CRM pipeline.
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div>
                <Label className="text-xs font-bold text-foreground mb-1 block">
                  Lead Name <span className="text-rose-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    required
                    placeholder="e.g. Sarah Connor"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="pl-9 text-xs"
                  />
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              {/* Chatbot Source */}
              <div>
                <Label className="text-xs font-bold text-foreground mb-1 block">
                  Assigned Chatbot <span className="text-rose-500">*</span>
                </Label>
                <div className="relative">
                  <select
                    required
                    value={formData.chatbotId}
                    onChange={(e) => setFormData({ ...formData, chatbotId: e.target.value })}
                    className="w-full border border-border bg-background rounded-md pl-9 pr-3 py-2 text-xs font-medium text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="">Select Chatbot</option>
                    {chatbots.map((bot) => (
                      <option key={bot.id} value={bot.id}>
                        {bot.name}
                      </option>
                    ))}
                  </select>
                  <Bot className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              {/* Email */}
              <div>
                <Label className="text-xs font-bold text-foreground mb-1 block">Email Address</Label>
                <div className="relative">
                  <Input
                    type="email"
                    placeholder="sarah@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="pl-9 text-xs"
                  />
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              {/* Phone */}
              <div>
                <Label className="text-xs font-bold text-foreground mb-1 block">Phone Number</Label>
                <div className="relative">
                  <Input
                    placeholder="+1 (555) 000-0000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="pl-9 text-xs"
                  />
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              {/* Company */}
              <div>
                <Label className="text-xs font-bold text-foreground mb-1 block">Company</Label>
                <div className="relative">
                  <Input
                    placeholder="Cyberdyne Systems"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="pl-9 text-xs"
                  />
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              {/* Position */}
              <div>
                <Label className="text-xs font-bold text-foreground mb-1 block">Job Position</Label>
                <div className="relative">
                  <Input
                    placeholder="Head of Operations"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    className="pl-9 text-xs"
                  />
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              {/* Est. Value */}
              <div>
                <Label className="text-xs font-bold text-foreground mb-1 block">Est. Deal Value ($)</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="5000"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    className="pl-9 text-xs"
                  />
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              {/* Initial Status */}
              <div>
                <Label className="text-xs font-bold text-foreground mb-1 block">Initial Status</Label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full border border-border bg-background rounded-md px-3 py-2 text-xs font-medium text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="QUALIFIED">Qualified</option>
                  <option value="NEGOTIATING">Negotiating</option>
                  <option value="WON">Won</option>
                  <option value="LOST">Lost</option>
                </select>
              </div>
            </div>

            {/* Notes */}
            <div>
              <Label className="text-xs font-bold text-foreground mb-1 block">Initial Notes</Label>
              <Textarea
                rows={3}
                placeholder="Key context or requirements..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="text-xs"
              />
            </div>

            {/* Dialog Footer Actions */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !formData.name || !formData.chatbotId}
                className="bg-primary hover:bg-primary/90 text-xs font-bold"
              >
                {isSubmitting ? "Creating..." : "Create Lead"}
              </Button>
            </div>
          </form>
        </div>
    </div>,
    document.body
  );
}
