
"use client";

import { useState } from "react";
import { GitBranch, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function GitHubConnectButton() {
  const [loading, setLoading] = useState(false);

  async function connectGitHub() {
    setLoading(true);

    const supabase = createClient();


const { error } = await supabase.auth.signInWithOAuth({
  provider: "github",
  options: {
    redirectTo: `${window.location.origin}/auth/callback`,
    scopes: "read:user",
    queryParams: {
      allow_signup: "true",
    },
  },
});


    if (error) {
      console.error("GitHub bağlantı hatası:", error.message);
      setLoading(false);
    }
  }

  return (
    <button
      onClick={connectGitHub}
      disabled={loading}
      className="flex items-center gap-2 rounded-lg bg-[#7595f5] px-3.5 py-2.5 text-xs font-semibold text-[#10141c] transition hover:bg-[#91aaff] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <LoaderCircle size={15} className="animate-spin" />
      ) : (
        <GitBranch size={15} />
      )}
      {loading ? "Connecting..." : "Connect GitHub"}
    </button>
  );
}
