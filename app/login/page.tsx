"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthContext";
import { LockSculpture } from "./LockSculpture";
import styles from "./Login.module.css";

export default function LoginPage() {
    const { login, register } = useAuth();
    const router = useRouter();

    const [isRegister, setIsRegister] = useState(false);
    const [username, setUsername] = useState("");
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [typing, setTyping] = useState(false);
    const idleTimer = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(idleTimer.current), []);

    function onTyping() {
        setTyping(true);
        window.clearTimeout(idleTimer.current);
        idleTimer.current = window.setTimeout(() => setTyping(false), 280);
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            if (isRegister) {
                if (password !== passwordConfirm) {
                    setError("Passwords do not match.");
                    setSubmitting(false);
                    return;
                }
                await register(username, password, passwordConfirm, name);
            } else {
                await login(username, password);
            }
            const thread = new URLSearchParams(window.location.search).get("thread");
            if (thread && /^\/(blog|notice|skills|staff)\/[^/\\?#]+$/.test(thread)) {
                router.replace(thread + "#comments");
            } else {
                router.push("/");
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Please try again.";
            setError(message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className={styles.page}>
            <LockSculpture typing={typing} />
            <section className={styles.panel} aria-labelledby="account-title" data-register={isRegister}>
                <h1 id="account-title">{isRegister ? "Sign up" : "Log in"}</h1>

                <form onSubmit={handleSubmit} aria-busy={submitting}>
                    {isRegister && (
                        <label>
                            Name
                            <input
                                type="text"
                                id="account-name"
                                autoComplete="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </label>
                    )}
                    <label>
                        Username
                        <input
                            type="text"
                            id="account-username"
                            autoCapitalize="none"
                            autoComplete="username"
                            spellCheck={false}
                            value={username}
                            onInput={onTyping}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </label>
                    <label>
                        Password
                        <input
                            type="password"
                            id="account-password"
                            autoComplete={isRegister ? "new-password" : "current-password"}
                            value={password}
                            onInput={onTyping}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </label>

                    {isRegister && (
                        <label>
                            Confirm password
                            <input
                                type="password"
                                id="account-passwordConfirm"
                                autoComplete="new-password"
                                value={passwordConfirm}
                                onChange={(e) => setPasswordConfirm(e.target.value)}
                                required
                            />
                        </label>
                    )}

                    {error && <p className={styles.error} role="alert">{error}</p>}

                    <button type="submit" disabled={submitting} className={styles.submit}>
                        {submitting ? "Please wait…" : isRegister ? "Create account" : "Log in"}
                        <ArrowRight size={20} aria-hidden="true" />
                    </button>
                </form>

                <p className={styles.switch}>
                    {isRegister ? "Already have an account?" : "New to Physical Lab?"}
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                            setIsRegister(!isRegister);
                            setError("");
                        }}
                    >
                        {isRegister ? "Log in" : "Sign up"}
                    </button>
                </p>
            </section>
        </main>
    );
}
