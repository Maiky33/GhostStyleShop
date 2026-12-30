"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, LogIn, ShoppingCart, UserPlus, X } from "lucide-react";

type AuthRequiredModalProps = {
  open: boolean;
  onClose: () => void;
};

function GhostIllustration() {
  return (
    <div className="relative flex h-full min-h-[220px] w-full items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#f6f6f6_0%,#ffffff_48%,#efefef_100%)] px-6 py-8 sm:border-r sm:border-neutral-200">
      <div className="absolute inset-x-[-10%] bottom-[-18%] h-[58%] rounded-[100%] bg-[#ececec]" />
      <div className="absolute inset-x-[8%] bottom-[6%] h-10 rounded-[100%] bg-white/70" />

      <Heart
        className="absolute top-[28%] left-[12%] size-10 text-black"
        fill="currentColor"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <span className="absolute top-[22%] left-[8%] text-lg leading-none text-black">✦</span>
      <span className="absolute top-[38%] left-[6%] text-sm leading-none text-black">✦</span>

      <ShoppingCart
        className="absolute top-[30%] right-[12%] size-10 text-black"
        strokeWidth={1.75}
        aria-hidden="true"
      />

      <Image
        src="/images/Hero/HeroGhost.png"
        alt=""
        width={220}
        height={220}
        className="relative z-10 h-auto w-[70%] max-w-[220px] object-contain drop-shadow-[0_18px_24px_rgba(0,0,0,0.12)]"
      />
    </div>
  );
}

export function AuthRequiredModal({ open, onClose }: AuthRequiredModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!mounted || !open) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-required-title"
        className="relative z-10 grid w-full max-w-[820px] overflow-hidden rounded-2xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.28)] sm:grid-cols-[0.9fr_1.1fr]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 z-20 cursor-pointer text-neutral-500 transition-colors hover:text-black"
        >
          <X className="size-5" strokeWidth={2} />
        </button>

        <GhostIllustration />

        <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-12 sm:pr-12">
          <h2
            id="auth-required-title"
            className="text-center text-[clamp(1.35rem,2.4vw,1.85rem)] font-black uppercase leading-tight tracking-tight text-black"
          >
            ¡Inicia sesión o
            <br />
            regístrate!
          </h2>

          <p className="mx-auto mt-4 max-w-[340px] text-center text-sm leading-relaxed text-neutral-600">
            Para ver tus favoritos o acceder a tu carrito, primero debes iniciar
            sesión en tu cuenta.
          </p>

          <div className="mt-7 flex flex-col gap-3">
            <Link
              href="/login"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-black px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <LogIn className="size-4" strokeWidth={2.25} />
              Iniciar Sesión
            </Link>

            <Link
              href="/register"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-black bg-white px-4 text-sm font-semibold text-black transition-colors hover:bg-neutral-50"
            >
              <UserPlus className="size-4" strokeWidth={2.25} />
              Registrarse
            </Link>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <span className="h-px flex-1 bg-neutral-200" />
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer shrink-0 text-xs text-neutral-500 transition-colors hover:text-black"
            >
              o continúa explorando
            </button>
            <span className="h-px flex-1 bg-neutral-200" />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
