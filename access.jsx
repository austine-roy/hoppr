import { motion } from "motion/react";
import { settle, changeTheme, Loading } from "./motion";
import Brand from "./brand";
import React, { useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Moon,
  Sun,
  MapPin,
  MailCheck,
  ShieldCheck,
} from "lucide-react";
async function api(path, data) {
  const res = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "Please try again.");
  return json;
}
export default function Access({ App }) {
  const [session, setSession] = useState(null),
    [mode, modeTo] = useState("login"),
    [step, verify] = useState(false),
    [email, setEmail] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [localCode, setCode] = useState(""),
    [seconds, tick] = useState(0),
    [visible, reveal] = useState(false),
    [dark, theme] = useState(document.documentElement.dataset.theme === "dark");
  useEffect(() => {
    api("session")
      .then((s) =>
        setSession({ ...s, demo: !s.user && sessionStorage.demo === "yes" }),
      )
      .catch(() => warn("Cannot connect to Hoppr. Refresh to retry."));
  }, []);
  useEffect(() => {
    if (seconds) {
      const t = setTimeout(() => tick(seconds - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [seconds]);
  function reset(mode) {
    modeTo(mode);
    verify(false);
    warn("");
    reveal(false);
  }
  function exit() {
    sessionStorage.removeItem("demo");
    sessionStorage.removeItem("user");
    location.reload();
  }
  async function logout() {
    if (session.demo) return exit();
    try {
      await api("logout", {});
      exit();
    } catch {
      alert("Could not sign out. Check your connection and try again.");
    }
  }
  if (!session) return <Loading error={error} />;
  if (session.user || session.demo)
    return (
      <App
        local={session.local}
        account={session.user}
        logout={logout}
        expired={exit}
      />
    );
  const signup = mode === "signup",
    login = mode === "login";
  async function submit(e, resend = false) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    warn("");
    try {
      if (!login && (!step || resend)) {
        const result = await api("code", { email });
        setCode(result.localCode);
        verify(true);
        tick(60);
      } else {
        const v = Object.fromEntries(new FormData(e.currentTarget));
        const response = await api(mode, { ...v, email });
        sessionStorage.removeItem("demo");
        setSession({ ...session, user: response.user });
      }
    } catch (err) {
      warn(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="access">
      <div className="authbar wrap row">
        <div className="logo">
          <Brand />
        </div>
        <button
          className="demoLink"
          disabled={busy}
          onClick={() => {
            sessionStorage.demo = "yes";
            setSession({ ...session, demo: true });
          }}
        >
          Explore the demo <ArrowRight />
        </button>
        <button
          aria-label="Change theme"
          onClick={(e) => changeTheme(e, dark, theme)}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
      </div>
      <div className="gate wrap">
        <div className="poster">
          <div className="posterCopy">
            <h1>
              Your route.
              <br />
              Your people.
              <br />
              Your ride<span>.</span>
            </h1>
            <div className="placeCaption">
              <MapPin size={16} />
              Marine Drive, Kochi
            </div>
            <div className="photoCredit">
              <a
                href="https://commons.wikimedia.org/wiki/File:Kochi_Skyline.jpg"
                target="_blank"
                rel="noreferrer"
              >
                Kochi Skyline · Fsquares (The Ibrahims)
              </a>{" "}
              ·{" "}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY-SA 4.0
              </a>
            </div>
          </div>
        </div>
        <motion.div className="entry" layout="position" transition={settle}>
          <div className="campusName">
            Rajagiri School of Engineering &amp; Technology
          </div>
          {step || mode === "reset" ? (
            <button
              disabled={busy}
              className="back"
              onClick={() => reset(step ? mode : "login")}
            >
              <ArrowLeft />
              {step ? "Change email" : "Back to login"}
            </button>
          ) : (
            <div className="seg">
              {["login", "signup"].map((m) => (
                <button
                  key={m}
                  disabled={busy}
                  aria-pressed={m === mode}
                  onClick={() => reset(m)}
                >
                  {m === mode && (
                    <motion.span
                      layoutId="accessSlide"
                      className="pillSlide"
                      transition={settle}
                    />
                  )}
                  {m === "login" ? "Log in" : "Sign up"}
                </button>
              ))}
            </div>
          )}
          {step && <MailCheck size={35} color="var(--red)" />}
          <h2 key={mode + step}>
            {step
              ? session.local
                ? "Enter your test code"
                : "Check your inbox"
              : login
                ? "Welcome back"
                : signup
                  ? "Join Hoppr"
                  : "Reset password"}
          </h2>
          {session.local ? (
            <div className="localNote">
              Local testing only · No email sent
              <br />
              {step ? (
                <>
                  Test code <strong>{localCode}</strong> · Expires in 10 minutes
                </>
              ) : (
                "Use a sample college address and a test password."
              )}
            </div>
          ) : (
            <p>
              {step
                ? "Enter the six-digit code sent to " +
                  email +
                  ". It expires in 10 minutes."
                : login
                  ? "Sign in to manage your campus rides."
                  : signup
                    ? "Verify your RSET email to create your account."
                    : "We’ll email you a code to set a new password."}
            </p>
          )}
          <form onSubmit={submit} key={"form" + mode + step}>
            {!step && (
              <label>
                College email
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={"you@" + session.domain}
                />
              </label>
            )}
            {step && (
              <label>
                Verification code
                <input
                  autoFocus
                  name="code"
                  pattern="[0-9]{6}"
                  inputMode="numeric"
                  maxLength="6"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  required
                />
              </label>
            )}
            {signup && step && (
              <>
                <label>
                  Full name
                  <input
                    name="name"
                    required
                    maxLength="50"
                    autoComplete="name"
                  />
                </label>
                <div className="pair">
                  <label>
                    Department
                    <input
                      name="dept"
                      placeholder="CSE"
                      required
                      maxLength="25"
                    />
                  </label>
                  <label>
                    Year
                    <select name="year">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="eligibility">
                  <input type="checkbox" name="women" /> I’m a woman (for
                  women-only rides)
                </label>
              </>
            )}
            {(login || step) && (
              <label>
                {login ? "Password" : "Create password"}
                <div className="secret">
                  <input
                    type={visible ? "text" : "password"}
                    minLength={10}
                    maxLength={128}
                    required
                    name="password"
                    placeholder={
                      login ? "Enter your password" : "At least 10 characters"
                    }
                    autoComplete={login ? "current-password" : "new-password"}
                  />
                  <button
                    type="button"
                    aria-label={visible ? "Hide password" : "Show password"}
                    onClick={() => reveal(!visible)}
                  >
                    {visible ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
            )}
            {login && (
              <button
                type="button"
                disabled={busy}
                className="forgot"
                onClick={() => reset("reset")}
              >
                Forgot password?
              </button>
            )}
            {error && <div role="alert">{error}</div>}
            <button className="primary" disabled={busy}>
              {busy
                ? "Please wait…"
                : login
                  ? "Log in"
                  : !step
                    ? session.local
                      ? "Generate test code"
                      : "Send verification code"
                    : signup
                      ? "Verify & create account"
                      : "Reset password"}
              <ArrowRight />
            </button>
          </form>
          {step ? (
            <button
              className="full"
              disabled={busy || seconds > 0}
              onClick={(e) => submit(e, true)}
            >
              {seconds ? "Resend in " + seconds + "s" : "Resend code"}
            </button>
          ) : (
            <>
              <small>
                <ShieldCheck size={16} /> Access is limited to @{session.domain}
              </small>
              <button
                className="rehearseLink"
                onClick={() => location.assign("/?rehearsal")}
              >
                Try passenger and driver together <ArrowRight />
              </button>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
