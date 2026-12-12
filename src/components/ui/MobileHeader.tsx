"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Leaf, LogOut, KeyRound, X } from "lucide-react";

interface MobileHeaderProps {
  title: string;
  subtitle: string;
}

export function MobileHeader({ title, subtitle }: MobileHeaderProps) {
  const router = useRouter();
  const [pwModal, setPwModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleChangePw(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oldPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPwMsg({ type: "err", text: data.error || "Gagal mengubah sandi." });
    } else {
      setPwMsg({ type: "ok", text: "Kata sandi berhasil diperbarui!" });
      setOldPassword("");
      setNewPassword("");
    }
  }

  return (
    <>
      <header className="bg-[#14532d] text-white px-5 pt-3 pb-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Leaf className="h-[22px] w-[22px] text-[#a3d65c]" />
            <span className="font-heading font-bold text-[20px]">RY Lettuce</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                setPwModal(true);
                setPwMsg(null);
              }}
              title="Ganti Kata Sandi"
              className="h-9 w-9 rounded-[8px] flex items-center justify-center text-[#cdebd6] hover:bg-white/10 transition-colors"
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <button
              onClick={handleLogout}
              title="Keluar"
              className="h-9 px-2.5 rounded-[8px] flex items-center gap-1 text-xs text-[#cdebd6] hover:bg-white/10 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-0.5">
          <h1 className="font-heading font-bold text-[24px] leading-tight text-white">
            {title}
          </h1>
          <p className="text-xs text-[#cdebd6]">{subtitle}</p>
        </div>
      </header>

      {pwModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[12px] border border-[#d9e2db] w-full max-w-sm p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-base text-[#1a2b20]">
                Ganti Kata Sandi
              </h3>
              <button
                onClick={() => setPwModal(false)}
                className="text-[#5b6b61]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleChangePw} className="flex flex-col gap-3">
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Kata sandi lama"
                className="h-[42px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                required
              />
              <input
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Kata sandi baru (min. 6 karakter)"
                className="h-[42px] px-3 rounded-[8px] border border-[#d9e2db] text-sm"
                required
              />
              {pwMsg && (
                <p
                  className={`text-xs font-medium ${
                    pwMsg.type === "ok" ? "text-[#1e7a3c]" : "text-[#d32f2f]"
                  }`}
                >
                  {pwMsg.text}
                </p>
              )}
              <button
                type="submit"
                className="h-[42px] rounded-[8px] bg-[#1e7a3c] text-white text-sm font-semibold"
              >
                Simpan
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
