"use client";

import { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, FieldLabel } from "@/components/ui/input";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      if (res.ok) {
        setSent(true);
      } else {
        setError("Erreur lors de l'envoi. Réessayez.");
      }
    } catch {
      setError("Erreur de connexion. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/10 p-10 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        <h3 className="mt-4 font-display text-xl font-bold text-navy">Message envoyé !</h3>
        <p className="mt-2 text-sm text-muted-foreground">Merci {name}. Nous vous répondrons rapidement.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel>Nom complet *</FieldLabel>
          <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Votre nom" />
        </div>
        <div>
          <FieldLabel>Email *</FieldLabel>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="vous@email.com" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel>Téléphone</FieldLabel>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+212 6…" />
        </div>
        <div>
          <FieldLabel>Sujet</FieldLabel>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Objet de votre message" />
        </div>
      </div>
      <div>
        <FieldLabel>Message *</FieldLabel>
        <Textarea value={message} onChange={(e) => setMessage(e.target.value)} required placeholder="Décrivez votre demande…" />
      </div>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
      <Button type="submit" variant="red" size="lg" disabled={loading}>
        <Send className="h-4 w-4" /> {loading ? "Envoi…" : "Envoyer le message"}
      </Button>
    </form>
  );
}
