"use client";

import { useState } from "react";

// Input password dengan tombol intip (eye toggle): beralih type
// password <-> text. Dipakai di form login & register (dan field
// password lain di aplikasi).
export default function PasswordInput({
  value,
  onChange,
  placeholder = "Minimal 6 karakter",
  required = true,
  minLength,
  autoComplete,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 pr-11 text-sm"
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        minLength={minLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
        title={show ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-stone-500 hover:text-ink"
      >
        {show ? (
          // eye-off
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9.9 4.24A9.5 9.5 0 0 1 12 4c5 0 8.5 4.5 10 8a13.6 13.6 0 0 1-2.16 3.19M6.61 6.61A13.3 13.3 0 0 0 2 12c1.5 3.5 5 8 10 8a9.7 9.7 0 0 0 5.39-1.61" />
            <line x1="2" y1="2" x2="22" y2="22" />
            <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
          </svg>
        ) : (
          // eye
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}
