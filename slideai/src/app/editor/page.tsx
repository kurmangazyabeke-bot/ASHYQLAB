"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePresentations } from "@/context/presentation-context";

export default function EditorIndexRedirect() {
  const router = useRouter();
  const { presentations } = usePresentations();

  useEffect(() => {
    const targetId = presentations[0]?.id || "demo-ai-healthcare-2026";
    router.replace(`/editor/${targetId}`);
  }, [presentations, router]);

  return null;
}
