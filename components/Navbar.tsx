"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Logo } from "@/components/Logo";

interface NavItem {
    name: string;
    href: string;
    minPermission?: number;
    subItems?: NavItem[];
}

const NAV_ITEMS: NavItem[] = [
    { name: "Home", href: "/" },
    { name: "Notices", href: "/notice" },
    {
        name: "Posts",
        href: "/blog",
        subItems: [
            { name: "All posts", href: "/blog" },
            { name: "Topic map", href: "/knowledge" },
            { name: "News feed", href: "/feed" },
            { name: "Skills", href: "/skills", minPermission: 3 },
            { name: "Staff", href: "/staff", minPermission: 4 },
        ],
    },
    { name: "Members", href: "/member" },
    {
        name: "About",
        href: "/about",
        subItems: [
            { name: "About the lab", href: "/about" },
            { name: "Projects", href: "/projects" },
            { name: "Achievements", href: "/achievements" },
        ],
    },
];

export function Navbar() {
    const pathname = usePathname();
    const { user, loading } = useAuth();
    const menu = useRef<HTMLDialogElement>(null);
    const [expanded, setExpanded] = useState("");
    const [hovered, setHovered] = useState("");
    const items = NAV_ITEMS.map((item) => ({
        ...item,
        subItems: item.subItems?.filter((sub) => !sub.minPermission || (user?.permission_group ?? 0) >= sub.minPermission),
    }));
    const under = (path: string) => pathname === path || pathname.startsWith(path + "/");
    const isCurrent = (item: NavItem) => under(item.href) || item.subItems?.some((sub) => under(sub.href));

    const current = (href: string) => pathname === href ? "page" : under(href) ? "location" : undefined;

    function close() {
        menu.current?.close();
        setExpanded("");
        setHovered("");
    }

    useEffect(() => {
        const desktop = matchMedia("(min-width: 841px)");
        const hideMenu = () => menu.current?.close();
        desktop.addEventListener("change", hideMenu);
        hideMenu();
        return () => desktop.removeEventListener("change", hideMenu);
    }, [pathname]);

    const brand = (
        <Link className="brand" href="/" aria-label="Physical Lab home" onClick={close}>
            <Logo className="lab-mark" />
            Physical Lab
        </Link>
    );

    const account = loading ? (
        <span className="account" aria-hidden="true" />
    ) : (user || pathname !== "/login") && (
        <Link className="account" href={user ? "/profile" : "/login"} onClick={close}>
            <span>{user ? user.username : "Log in"}</span>
        </Link>
    );

    return (
        <header className="site-header" id="nav">
            {brand}
            <nav aria-label="Main" className="desktop-nav">
                <ul>
                    {items.map((item) => {
                        const open = (expanded || hovered) === item.href;
                        return (
                            <li
                                key={item.href}
                                data-current={isCurrent(item) || undefined}
                                onMouseEnter={() => { setExpanded(""); setHovered(item.href); }}
                                onMouseLeave={() => { setExpanded(""); setHovered(""); }}
                                onBlur={(event) => {
                                    if (!event.currentTarget.contains(event.relatedTarget)) close();
                                }}
                                onKeyDown={(event) => {
                                    if (event.key === "Escape") {
                                        event.currentTarget.querySelector("button")?.focus();
                                        close();
                                    }
                                }}
                            >
                                <Link href={item.href} onClick={close} aria-current={current(item.href)}>
                                    {item.name}
                                </Link>
                                {item.subItems && (
                                    <>
                                        <button
                                            type="button"
                                            aria-label={item.name + " submenu"}
                                            aria-expanded={open}
                                            onClick={() => { setHovered(""); setExpanded(expanded === item.href ? "" : item.href); }}
                                        >
                                            <ChevronDown size={14} aria-hidden />
                                        </button>
                                        {open && (
                                            <div className="nav-drop">
                                                {item.subItems.map((sub) => (
                                                    <Link key={sub.href} href={sub.href} onClick={close} aria-current={current(sub.href)}>
                                                        {sub.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </nav>
            <div className="nav-actions">
                {account}
                <button className="menu-toggle" type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
                    <Menu aria-hidden size={23} strokeWidth={1.6} />
                </button>
            </div>
            <dialog ref={menu} className="site-menu" aria-label="Main menu">
                <div className="site-menu-bar">
                    <span>Menu</span>
                    <button className="menu-toggle" type="button" onClick={close} aria-label="Close menu">
                        <X size={24} aria-hidden />
                    </button>
                </div>
                <nav aria-label="Site">
                    {items.map((item) => (
                        <div key={item.href}>
                            <Link href={item.href} onClick={close} aria-current={current(item.href)}>
                                {item.name}
                            </Link>
                            {item.subItems && (
                                <div className="sub">
                                    {item.subItems.map((sub) => (
                                        <Link key={sub.href} href={sub.href} onClick={close} aria-current={current(sub.href)}>{sub.name}</Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>
                {account}
            </dialog>
        </header>
    );
}
