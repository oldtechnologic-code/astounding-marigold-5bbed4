"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/lib/sonner-util";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { avatarSrc } from "@/lib/avatar";
import { AvatarPhotoError, readAndCompressAvatar } from "@/lib/avatar-photo";
import {
  PASSWORD_MIN_LENGTH,
  initialsOf,
  normalizeEmailAddress,
  normalizeFullName,
  passwordStrength,
  roleLabel,
  validateNewPassword,
} from "@/lib/profile";
import { PERMISSIONS, type Role } from "@/lib/permissions";
import { formatDate, formatDateTime } from "@/lib/format";

import { AppIcon } from "@/components/shared/app-icon";

/**
 * Menu utilisateur du bandeau supérieur.
 *
 * Avant : l'avatar ouvrait un menu qui n'affichait QUE le nom et l'e-mail —
 * aucune action, et surtout aucun moyen de se déconnecter (la route
 * /api/auth/logout existait sans bouton pour l'appeler, session de 30 jours).
 *
 * Désormais le menu contient, dans cet ordre :
 *  1. l'identité (photo, nom, e-mail, rôle, agence, dernière connexion) ;
 *  2. « Mon profil » — nom, e-mail et photo modifiables par l'utilisateur ;
 *  3. « Changer le mot de passe » — avec vérification du mot de passe actuel ;
 *  4. « Déconnexion » — en rouge, détachée du reste, impossible à manquer.
 */

export interface MenuUser {
  id: string;
  email: string;
  name: string;
  role: string;
  agency: string;
  lastLoginAt?: string | null;
  createdAt?: string | null;
  /** Sert à versionner l'URL de la photo (cache navigateur). */
  updatedAt?: string | null;
}

/* ------------------------------------------------------------------ */
/* Photo de profil                                                     */
/* ------------------------------------------------------------------ */

// Une photo absente répond 404 : on mémorise l'URL pour ne pas la redemander
// à chaque montage du composant pendant la session.
const missingAvatars = new Set<string>();

export function UserAvatar({
  user,
  size = 36,
  src,
  className,
}: {
  user: Pick<MenuUser, "id" | "name" | "email"> & { updatedAt?: string | null };
  size?: number;
  /** Aperçu local (data URL) prioritaire sur la photo enregistrée. */
  src?: string | null;
  className?: string;
}) {
  const remote = user.id ? avatarSrc(user.id, user.updatedAt) : "";
  const effective = src || remote;
  // Pas d'effet de synchronisation : l'échec est dérivé au rendu, donc changer
  // de photo (nouvelle URL versionnée) réaffiche automatiquement l'image.
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const showImage =
    !!effective && brokenSrc !== effective && !(!src && missingAvatars.has(effective));

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-ink font-bold uppercase text-primary-foreground",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) }}
      aria-hidden={false}
    >
      {showImage ? (
        <img
          src={effective}
          alt={user.name ? `Photo de ${user.name}` : "Photo de profil"}
          className="h-full w-full object-cover"
          onError={() => {
            if (!src) missingAvatars.add(effective);
            setBrokenSrc(effective);
          }}
        />
      ) : (
        <span>{initialsOf(user.name, user.email)}</span>
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Déconnexion                                                         */
/* ------------------------------------------------------------------ */

async function postLogout(): Promise<void> {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  } catch {
    /* hors ligne : le cookie sera de toute façon invalidé côté serveur */
  }
}

/** Bouton de déconnexion autonome (bas de la barre latérale). */
export function LogoutButton({
  onSignedOut,
  redirectTo = "/login",
  className,
  labelClassName,
}: {
  onSignedOut?: () => void;
  redirectTo?: string;
  className?: string;
  /** Classes du libellé — permet de le masquer (barre repliée : icône seule). */
  labelClassName?: string;
}) {
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    setBusy(true);
    await postLogout();
    if (onSignedOut) {
      setBusy(false);
      onSignedOut();
      return;
    }
    window.location.href = redirectTo;
  };

  return (
    <Button
      variant="outline"
      onClick={signOut}
      disabled={busy}
      className={cn(
        // Bouton neutre assorti au fond sombre de la barre latérale.
        "w-full justify-center gap-2 bg-white/10 text-white/85 hover:bg-white/15 hover:text-white",
        className,
      )}
    >
      {busy ? <AppIcon name="loading" size="sm" className="animate-spin" /> : <AppIcon name="logout" size="sm" />}
      <span className={cn("truncate", labelClassName)}>{busy ? "Déconnexion…" : "Déconnexion"}</span>
    </Button>
  );
}

/* ------------------------------------------------------------------ */
/* Menu utilisateur                                                    */
/* ------------------------------------------------------------------ */

export function UserMenu({
  user,
  onUserChange,
  onSignedOut,
  redirectTo = "/login",
  className,
}: {
  user: MenuUser;
  /** Appelé après une modification du profil (rafraîchit le bandeau). */
  onUserChange?: (user: MenuUser) => void;
  /** Aperçu / démo : remplace la redirection par un traitement local. */
  onSignedOut?: () => void;
  redirectTo?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const perms = PERMISSIONS[user.role as Role];
  const label = perms?.label || roleLabel(user.role);

  const handleLogout = useCallback(async () => {
    setSigningOut(true);
    await postLogout();
    if (onSignedOut) {
      setSigningOut(false);
      onSignedOut();
      return;
    }
    window.location.href = redirectTo;
  }, [onSignedOut, redirectTo]);

  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title={`${user.name} · ${label}`}
            aria-label="Compte utilisateur"
            className={cn(
              // Bloc utilisateur : aplat tonal, AUCUN filet.
              "flex items-center gap-2 rounded-full bg-surface-card px-1.5 py-1 transition-colors duration-150 hover:bg-surface-card-hover sm:px-2.5 sm:py-1.5",
              className,
            )}
          >
            <UserAvatar user={user} size={28} />
            <div className="hidden text-left sm:block">
              <p className="max-w-[130px] truncate text-xs font-semibold leading-tight">{user.name}</p>
              <p className="max-w-[130px] truncate text-[10px] text-muted-foreground">
                {label} · {user.agency || "Casablanca"}
              </p>
            </div>
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-[19rem] p-0">
          {/* 1 — Identité */}
          <div className="flex items-start gap-3 p-3">
            <UserAvatar user={user} size={46} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight">{user.name || "Utilisateur"}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email || "—"}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    perms?.color || "bg-surface-field text-muted-foreground",
                  )}
                >
                  <AppIcon name="security" size="sm" />
                  {label}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-field px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  <AppIcon name="company" size="sm" />
                  {user.agency || "Casablanca"}
                </span>
              </div>
            </div>
          </div>

          {user.lastLoginAt && (
            <p className="flex items-center gap-1.5 px-3 pb-2.5 text-[10.5px] text-muted-foreground">
              <AppIcon name="clock" size="sm" />
              Dernière connexion · {formatDateTime(user.lastLoginAt)}
            </p>
          )}

          <DropdownMenuSeparator className="my-0" />

          {/* 2 & 3 — Actions personnelles */}
          <div className="p-1">
            <DropdownMenuItem
              className="items-start gap-2.5 py-2"
              onSelect={() => {
                setOpen(false);
                setProfileOpen(true);
              }}
            >
              <AppIcon name="client-settings" size="sm" className="mt-0.5" />
              <span className="flex flex-col">
                <span className="text-[13px] font-medium leading-tight">Mon profil</span>
                <span className="text-[11px] text-muted-foreground">Nom, e-mail et photo</span>
              </span>
            </DropdownMenuItem>

            <DropdownMenuItem
              className="items-start gap-2.5 py-2"
              onSelect={() => {
                setOpen(false);
                setPasswordOpen(true);
              }}
            >
              <AppIcon name="key" size="sm" className="mt-0.5" />
              <span className="flex flex-col">
                <span className="text-[13px] font-medium leading-tight">Changer le mot de passe</span>
                <span className="text-[11px] text-muted-foreground">Mot de passe actuel requis</span>
              </span>
            </DropdownMenuItem>
          </div>

          <DropdownMenuSeparator className="my-0" />

          {/* 4 — Déconnexion : dernier bloc, en rouge, jamais noyée */}
          <div className="p-1">
            <DropdownMenuItem
              variant="destructive"
              disabled={signingOut}
              className="justify-center gap-2 py-2 text-[13px] font-semibold"
              onSelect={(e) => {
                e.preventDefault();
                void handleLogout();
              }}
            >
              {signingOut ? <AppIcon name="loading" size="sm" className="animate-spin" /> : <AppIcon name="logout" size="sm" />}
              {signingOut ? "Déconnexion…" : "Déconnexion"}
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Montées à l'ouverture : leur état repart toujours propre, sans effet
          de réinitialisation. */}
      {profileOpen && (
        <ProfileDialog
          user={user}
          onClose={() => setProfileOpen(false)}
          onUserChange={onUserChange}
        />
      )}
      {passwordOpen && <PasswordDialog onClose={() => setPasswordOpen(false)} />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Mon profil                                                          */
/* ------------------------------------------------------------------ */

function ProfileDialog({
  user,
  onClose,
  onUserChange,
}: {
  user: MenuUser;
  onClose: () => void;
  onUserChange?: (user: MenuUser) => void;
}) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const perms = PERMISSIONS[user.role as Role];

  // Le dialogue n'est monté qu'à l'ouverture : on part de la vérité serveur
  // (le compte a pu être modifié par un administrateur entre-temps).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/profile", { credentials: "include" });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (data?.user) {
          setName(data.user.name || "");
          setEmail(data.user.email || "");
        }
        setHasPhoto(!!data?.hasAvatar);
      } catch {
        /* le formulaire reste utilisable avec les valeurs de la session */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await readAndCompressAvatar(file);
      setPendingPhoto(dataUrl);
      setRemovePhoto(false);
    } catch (e) {
      const message =
        e instanceof AvatarPhotoError ? e.message : "Impossible de lire cette image.";
      setError(message);
      toast.error(message);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const cleanName = normalizeFullName(name);
    if (!cleanName.ok) {
      setError(cleanName.error);
      return;
    }
    const cleanEmail = normalizeEmailAddress(email);
    if (!cleanEmail.ok) {
      setError(cleanEmail.error);
      return;
    }

    const identityChanged =
      cleanName.value !== user.name || cleanEmail.value !== user.email.toLowerCase();
    if (!identityChanged && !pendingPhoto && !removePhoto) {
      onClose();
      return;
    }

    setSaving(true);
    let updated: MenuUser | null = null;
    try {
      if (identityChanged) {
        const res = await fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ name: cleanName.value, email: cleanEmail.value }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const message = data?.error || "Impossible d'enregistrer vos modifications.";
          setError(message);
          toast.error(message);
          return;
        }
        updated = data.user as MenuUser;
      }

      // La photo est envoyée après l'identité : sa réponse porte l'`updatedAt`
      // le plus récent, donc l'URL versionnée de l'avatar est à jour.
      if (pendingPhoto) {
        const res = await fetch("/api/profile/avatar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ dataUrl: pendingPhoto }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const message = data?.error || "Impossible d'enregistrer la photo.";
          setError(message);
          toast.error(message);
          if (updated) onUserChange?.(updated);
          return;
        }
        updated = (data.user as MenuUser) || updated;
        setHasPhoto(true);
      } else if (removePhoto) {
        const res = await fetch("/api/profile/avatar", {
          method: "DELETE",
          credentials: "include",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const message = data?.error || "Impossible de retirer la photo.";
          setError(message);
          toast.error(message);
          if (updated) onUserChange?.(updated);
          return;
        }
        updated = (data.user as MenuUser) || updated;
        setHasPhoto(false);
      }

      if (updated) onUserChange?.(updated);
      toast.success("Profil mis à jour");
      onClose();
    } catch {
      const message = "Connexion au serveur impossible. Réessayez.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const previewUser = {
    id: removePhoto && !pendingPhoto ? "" : user.id,
    name,
    email,
    updatedAt: user.updatedAt,
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !saving) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AppIcon name="client-settings" size="md" /> Mon profil
          </DialogTitle>
          <DialogDescription>
            Vos informations personnelles. Le rôle et l&apos;agence sont gérés par un administrateur.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photo */}
          <div className="flex items-center gap-4 rounded-2xl bg-surface-card p-3">
            <UserAvatar user={previewUser} src={pendingPhoto} size={72} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Photo de profil</p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                JPG, PNG ou WebP — recadrée automatiquement en carré.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => fileRef.current?.click()}
                  disabled={saving}
                >
                  <AppIcon name="camera" size="sm" />
                  {pendingPhoto || hasPhoto ? "Changer" : "Ajouter une photo"}
                </Button>
                {(pendingPhoto || (hasPhoto && !removePhoto)) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => {
                      setPendingPhoto(null);
                      setRemovePhoto(hasPhoto);
                    }}
                    disabled={saving}
                  >
                    <AppIcon name="delete" size="sm" />
                    Retirer
                  </Button>
                )}
              </div>
              {pendingPhoto && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-success">
                  <AppIcon name="check" size="sm" /> Nouvelle photo prête — enregistrez pour l&apos;appliquer.
                </p>
              )}
              {removePhoto && !pendingPhoto && (
                <p className="mt-1.5 text-[11px] font-medium text-destructive">
                  La photo sera retirée à l&apos;enregistrement.
                </p>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickPhoto(e.target.files?.[0])}
            />
          </div>

          {/* Identité */}
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Nom complet *</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ahmed Bennani"
              disabled={loading || saving}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">E-mail (identifiant de connexion) *</Label>
            <Input
              id="profile-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ahmed@ahmed-red-cars.ma"
              disabled={loading || saving}
              required
            />
          </div>

          {/* Informations non modifiables */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface-card p-3 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Rôle</p>
              <p className="mt-0.5 font-semibold">{perms?.label || roleLabel(user.role)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Agence</p>
              <p className="mt-0.5 font-semibold">{user.agency || "Casablanca"}</p>
            </div>
            {user.createdAt && (
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Compte créé le</p>
                <p className="mt-0.5 font-medium text-muted-foreground">{formatDate(user.createdAt)}</p>
              </div>
            )}
            {user.lastLoginAt && (
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Dernière connexion</p>
                <p className="mt-0.5 font-medium text-muted-foreground">{formatDateTime(user.lastLoginAt)}</p>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-xl bg-destructive/12 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving || loading} className="gap-2">
              {saving ? <AppIcon name="loading" size="sm" className="animate-spin" /> : <AppIcon name="save" size="sm" />}
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Changer le mot de passe                                             */
/* ------------------------------------------------------------------ */

function PasswordDialog({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Monté seulement quand le dialogue s'ouvre : les champs repartent vides à
  // chaque fois (aucun mot de passe ne reste en mémoire après fermeture).
  const strength = passwordStrength(next);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!current) {
      setError("Le mot de passe actuel est requis.");
      return;
    }
    const invalid = validateNewPassword(next, confirm, current);
    if (invalid) {
      setError(invalid);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword: current, newPassword: next, confirmPassword: confirm }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data?.error || "Impossible de changer le mot de passe.";
        setError(message);
        toast.error(message);
        return;
      }
      toast.success("Mot de passe modifié", {
        description: "Utilisez-le à votre prochaine connexion.",
      });
      onClose();
    } catch {
      const message = "Connexion au serveur impossible. Réessayez.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !saving) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AppIcon name="key" size="md" /> Changer le mot de passe
          </DialogTitle>
          <DialogDescription>
            Votre mot de passe actuel est demandé pour confirmer que c&apos;est bien vous.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="password-current">Mot de passe actuel *</Label>
            <Input
              id="password-current"
              type={show ? "text" : "password"}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
              disabled={saving}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password-next">Nouveau mot de passe *</Label>
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                {show ? <AppIcon name="hide" size="sm" /> : <AppIcon name="view" size="sm" />}
                {show ? "Masquer" : "Afficher"}
              </button>
            </div>
            <Input
              id="password-next"
              type={show ? "text" : "password"}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
              placeholder="••••••••"
              disabled={saving}
              required
            />
            <div className="flex items-center gap-2 pt-0.5">
              <div className="flex h-1 flex-1 gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <span
                    key={level}
                    className={cn(
                      "h-full flex-1 rounded-full transition-colors",
                      strength.score >= level ? strength.tone : "bg-surface-field",
                    )}
                  />
                ))}
              </div>
              <span className="w-16 text-right text-[10.5px] font-medium text-muted-foreground">
                {strength.label}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {PASSWORD_MIN_LENGTH} caractères minimum. Mélangez majuscules, chiffres et symboles.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password-confirm">Confirmer le nouveau mot de passe *</Label>
            <Input
              id="password-confirm"
              type={show ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              placeholder="••••••••"
              disabled={saving}
              required
            />
            {confirm && confirm !== next && (
              <p className="text-[11px] font-medium text-destructive">
                La confirmation ne correspond pas.
              </p>
            )}
          </div>

          {error && (
            <p className="rounded-xl bg-destructive/12 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving} className="gap-2">
              {saving ? <AppIcon name="loading" size="sm" className="animate-spin" /> : <AppIcon name="key" size="sm" />}
              {saving ? "Modification…" : "Modifier le mot de passe"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
