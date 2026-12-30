"use client";

import { signIn } from "next-auth/react";
import { sanitizeCallbackUrl } from "@/lib/utils";
import Button from "@/components/ui/Button";

export default function LoginButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <Button
      variant="primary"
      className="w-full flex items-center justify-center gap-2 hover:bg-primary"
      onClick={() => signIn("google", { callbackUrl: sanitizeCallbackUrl(callbackUrl) })}
    >
      Masuk dengan Google
    </Button>
  );
}
