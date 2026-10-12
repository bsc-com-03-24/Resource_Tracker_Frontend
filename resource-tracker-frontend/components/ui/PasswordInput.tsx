"use client";

import { forwardRef, useState } from "react";
import { Input, type InputProps } from "./Input";

/** Password field with the teal "Show / Hide" toggle from the login screen. */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, "type" | "trailing">>(
  function PasswordInput(props, ref) {
    const [visible, setVisible] = useState(false);
    return (
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        trailing={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-pressed={visible}
            className="rounded px-1 text-base font-medium text-teal-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-focus"
          >
            {visible ? "Hide" : "Show"}
          </button>
        }
        {...props}
      />
    );
  },
);
