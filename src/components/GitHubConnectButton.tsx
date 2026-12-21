
"use client";

import { useEffect, useState } from "react";
import {
  GitBranch,
  LoaderCircle,
  CheckCircle2,
  Unplug,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ConnectionStatus =
  | "loading"
  | "connected"
  | "disconnected"
  | "reconnect"
  | "error";

export default function GitHubConnectButton() {
  const [status, setStatus] = useState<ConnectionStatus>("loading");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function checkGitHubConnection() {
    try {
      const response = await fetch("/api/github/repos", {
        method: "GET",
        cache: "no-store",
      });

      if (response.status === 401) {
        setStatus("reconnect");
        setErrorMessage(
          "Your GitHub session needs to be renewed."
        );
        return;
      }

      if (!response.ok) {
        setStatus("error");
        setErrorMessage("Unable to verify GitHub connection.");
        return;
      }

      setStatus("connected");
      setErrorMessage("");
    } catch {
      setStatus("error");
      setErrorMessage("Connection verification failed.");
    }
  }

  useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    async function updateConnection(session: any) {
      if (!mounted) return;

      if (!session) {
        setStatus("disconnected");
        setUsername("");
        setErrorMessage("");
        return;
      }

      const metadata = session.user?.user_metadata ?? {};
      const provider = session.user?.app_metadata?.provider;

      const isGitHub =
        provider === "github" ||
        session.user?.identities?.some(
          (identity: any) => identity.provider === "github"
        );

      if (!isGitHub) {
        setStatus("disconnected");
        setUsername("");
        return;
      }

      const name =
        metadata.user_name ||
        metadata.preferred_username ||
        metadata.name ||
        session.user?.email?.split("@")[0] ||
        "GitHub User";

      setUsername(name);

      if (!session.provider_token) {
        setStatus("reconnect");
        setErrorMessage(
          "GitHub access token not found. Please reconnect."
        );
        return;
      }

      setStatus("loading");
      await checkGitHubConnection();
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        void updateConnection(session);
      }
    );

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        setStatus("error");
        setErrorMessage("Unable to check GitHub connection.");
        return;
      }

      void updateConnection(data.session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function connectGitHub() {
    setLoading(true);
    setErrorMessage("");

    try {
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

      if (error) throw error;
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "GitHub connection failed."
      );
      setLoading(false);
    }
  }

  async function disconnectGitHub() {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setStatus("disconnected");
      setUsername("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to disconnect GitHub."
      );
    } finally {
      setLoading(false);
    }
  }

  if (status === "loading") {
    return (
      <button
        disabled
        className="flex items-center gap-2 rounded-lg border border-[#283241] bg-[#171d28] px-3.5 py-2.5 text-xs text-[#8994a7]"
      >
        <LoaderCircle size={15} className="animate-spin" />
        Checking connection...
      </button>
    );
  }

  if (status === "connected") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-lg border border-[#48b99a]/25 bg-[#48b99a]/10 px-3 py-2">
          <GitBranch size={16} className="text-white" />

          <div className="flex flex-col">
            <span className="max-w-28 truncate text-xs font-semibold text-white">
              {username}
            </span>

            <span className="flex items-center gap-1 text-[10px] text-[#48b99a]">
              <CheckCircle2 size={10} />
              Connected
            </span>
          </div>
        </div>

        <button
          onClick={connectGitHub}
          disabled={loading}
          title="Reconnect GitHub"
          className="flex h-9 items-center justify-center rounded-lg border border-[#344052] px-2.5 text-[#8994a7] transition hover:border-[#7595f5] hover:text-white disabled:opacity-50"
        >
          {loading ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : (
            <RefreshCw size={15} />
          )}
        </button>

        <button
          onClick={disconnectGitHub}
          disabled={loading}
          title="Disconnect GitHub"
          className="flex h-9 items-center justify-center rounded-lg border border-[#e17887]/25 px-2.5 text-[#e17887] transition hover:bg-[#e17887]/10 disabled:opacity-50"
        >
          {loading ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : (
            <Unplug size={15} />
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        onClick={
          status === "error"
            ? checkGitHubConnection
            : connectGitHub
        }
        disabled={loading}
        className="flex items-center gap-2 rounded-lg bg-[#7595f5] px-3.5 py-2.5 text-xs font-semibold text-[#10141c] transition hover:bg-[#91aaff] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle size={15} className="animate-spin" />
        ) : status === "error" ? (
          <RefreshCw size={15} />
        ) : (
          <GitBranch size={15} />
        )}

        {loading
          ? "Checking..."
          : status === "reconnect"
            ? "Reconnect GitHub"
            : status === "error"
              ? "Retry connection check"
              : "Connect GitHub"}
      </button>

      {errorMessage && (
        <p className="flex max-w-64 items-center gap-1 text-[10px] text-[#e17887]">
          <AlertCircle size={12} />
          {errorMessage}
        </p>
      )}
    </div>
  );
}
