
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useI18n } from "@/lib/i18n";
import type { Session } from "@supabase/supabase-js";
import {
  GitBranch,
  LoaderCircle,
  CheckCircle2,
  Unplug,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  UserRound,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type ConnectionStatus =
  | "loading"
  | "connected"
  | "disconnected"
  | "reconnect"
  | "error";

export default function GitHubConnectButton() {
  const { t } = useI18n();
  const [status, setStatus] = useState<ConnectionStatus>("loading");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  async function checkGitHubConnection() {
    try {
      const response = await fetch("/api/github/repos", {
        method: "GET",
        cache: "no-store",
      });

      if (response.status === 401) {
        setStatus("reconnect");
        setErrorMessage("Your GitHub session needs to be renewed.");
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

    async function updateConnection(session: Session | null) {
      if (!mounted) return;

      if (!session) {
        setStatus("disconnected");
        setUsername("");
        setAvatar("");
        setProfileUrl("");
        setMenuOpen(false);
        setErrorMessage("");
        return;
      }

      const metadata = session.user?.user_metadata ?? {};
      const provider = session.user?.app_metadata?.provider;

      const isGitHub =
        provider === "github" ||
        session.user?.identities?.some(
          identity => identity.provider === "github"
        );

      if (!isGitHub) {
        setStatus("disconnected");
        setUsername("");
        setAvatar("");
        setProfileUrl("");
        return;
      }

      const name =
        metadata.user_name ||
        metadata.preferred_username ||
        metadata.name ||
        session.user?.email?.split("@")[0] ||
        "GitHub User";

      const image =
        metadata.avatar_url ||
        metadata.picture ||
        metadata.avatar ||
        "";

      setUsername(name);
      setAvatar(image);
      setProfileUrl(
        metadata.html_url ||
        metadata.profile_url ||
        `https://github.com/${name}`
      );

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
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void updateConnection(session);
    });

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

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as HTMLElement)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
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
          scopes: "read:user repo",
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
      setAvatar("");
      setProfileUrl("");
      setMenuOpen(false);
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
        className="flex items-center gap-2 rounded-xl border border-[#283241] bg-[#171d28] px-4 py-2.5 text-xs text-[#8994a7]"
      >
        <LoaderCircle size={15} className="animate-spin" />
        {t("Checking...")}
      </button>
    );
  }

  if (status === "connected") {
    return (
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition ${
            menuOpen
              ? "border-[#7595f5]/50 bg-[#202938]"
              : "border-[#283241] bg-[#171d28] hover:border-[#465b91] hover:bg-[#1b2330]"
          }`}
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#344052] bg-[#25334d]">
            {avatar ? (
              <Image
                src={avatar}
                alt={t("GitHub User")}
                width={36}
                height={36}
                unoptimized
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <UserRound size={19} className="text-[#a9bcff]" />
            )}

            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#171d28] bg-[#48b99a]" />
          </div>

          <div className="hidden min-w-0 text-left sm:block">
            <p className="max-w-32 truncate text-xs font-semibold text-white">
              {username}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#48b99a]">
              <CheckCircle2 size={10} />
              {t("GitHub connected")}
            </p>
          </div>

          <ChevronDown
            size={14}
            className={`text-[#8994a7] transition-transform ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-xl border border-[#344052] bg-[#171d28] shadow-2xl shadow-black/40">
            <div className="border-b border-[#283241] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#344052] bg-[#25334d]">
                  {avatar ? (
                    <Image
                      src={avatar}
                      alt={t("GitHub profile")}
                      width={44}
                      height={44}
                      unoptimized
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <UserRound size={21} className="text-[#a9bcff]" />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {username}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-[#48b99a]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#48b99a]" />
                    {t("Connected Account")}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-1 p-2">
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#c4ccda] transition hover:bg-[#202938] hover:text-white"
              >
                <GitBranch size={16} />
                {t("View GitHub profile")}
                <ExternalLink size={12} className="ml-auto text-[#687589]" />
              </a>

              <button
                type="button"
                onClick={connectGitHub}
                disabled={loading}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#c4ccda] transition hover:bg-[#202938] hover:text-white disabled:opacity-50"
              >
                {loading ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <RefreshCw size={16} />
                )}
                {t("Reconnect GitHub")}
              </button>

              <div className="my-1 border-t border-[#283241]" />

              <button
                type="button"
                onClick={disconnectGitHub}
                disabled={loading}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#e17887] transition hover:bg-[#e17887]/10 disabled:opacity-50"
              >
                {loading ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Unplug size={16} />
                )}
                {t("Disconnect GitHub")}
              </button>
            </div>
          </div>
        )}

        {errorMessage && (
          <p className="absolute right-0 top-full mt-2 flex w-64 items-center gap-1 text-[10px] text-[#e17887]">
            <AlertCircle size={12} />
            {t(errorMessage)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={
          status === "error"
            ? checkGitHubConnection
            : connectGitHub
        }
        disabled={loading}
        className="flex items-center gap-2 rounded-xl bg-[#7595f5] px-4 py-2.5 text-xs font-semibold text-[#10141c] transition hover:bg-[#91aaff] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle size={15} className="animate-spin" />
        ) : status === "error" ? (
          <RefreshCw size={15} />
        ) : (
          <GitBranch size={16} />
        )}

        {loading
          ? t("Connecting...")
          : status === "reconnect"
            ? t("Reconnect GitHub")
            : status === "error"
              ? t("Retry connection")
              : t("Connect GitHub")}
      </button>

      {errorMessage && (
        <p className="flex max-w-64 items-center gap-1 text-[10px] text-[#e17887]">
          <AlertCircle size={12} />
          {t(errorMessage)}
        </p>
      )}
    </div>
  );
}
