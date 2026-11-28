"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Chatbot } from "@/types/lead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useModalFocus } from "@/hooks/use-modal-focus";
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
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(open, dialogRef, () => onOpenChange(false));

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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4">
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-lead-title"
          className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-border bg-white shadow-xl"
        >
          {/* Dialog Header */}
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 id="create-lead-title" className="text-base font-semibold">New lead</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Manually add a potential customer or deal into your CRM pipeline.
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close"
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
                <Label className="mb-1.5 block">
                  Lead Name <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Input
                    required
                    placeholder="e.g. Sarah Connor"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                   
                  />
                </div>
              </div>

              {/* Chatbot Source */}
              <div>
                <Label className="mb-1.5 block">
                  Assigned Chatbot <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <select
                    required
                    value={formData.chatbotId}
                    onChange={(e) => setFormData({ ...formData, chatbotId: e.target.value })}
                    className="native-select"
                  >
                    <option value="">Select Chatbot</option>
                    {chatbots.map((bot) => (
                      <option key={bot.id} value={bot.id}>
                        {bot.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Email */}
              <div>
                <Label className="mb-1.5 block">Email Address</Label>
                <div className="relative">
                  <Input
                    type="email"
                    placeholder="sarah@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                   
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <Label className="mb-1.5 block">Phone Number</Label>
                <div className="relative">
                  <Input
                    placeholder="+1 (555) 000-0000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                   
                  />
                </div>
              </div>

              {/* Company */}
              <div>
                <Label className="mb-1.5 block">Company</Label>
                <div className="relative">
                  <Input
                    placeholder="Cyberdyne Systems"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                   
                  />
                </div>
              </div>

              {/* Position */}
              <div>
                <Label className="mb-1.5 block">Job Position</Label>
                <div className="relative">
                  <Input
                    placeholder="Head of Operations"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                   
                  />
                </div>
              </div>

              {/* Est. Value */}
              <div>
                <Label className="mb-1.5 block">Est. Deal Value ($)</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="5000"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                   
                  />
                </div>
              </div>

              {/* Initial Status */}
              <div>
                <Label className="mb-1.5 block">Initial Status</Label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="native-select"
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
              <Label className="mb-1.5 block">Initial Notes</Label>
              <Textarea
                rows={3}
                placeholder="Key context or requirements..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className=""
              />
            </div>

            {/* Dialog Footer Actions */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className=""
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !formData.name || !formData.chatbotId}
                className=""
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
