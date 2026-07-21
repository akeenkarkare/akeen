"use client";

import { useState } from "react";
import NowBanner from "./NowBanner";
import ProjectModal from "./ProjectModal";
import Terminal from "./Terminal";
import ConsoleGreeting from "./ConsoleGreeting";
import { PROJECTS, type Project } from "@/lib/projects";

/**
 * The landing page: clean, scannable, scrolls like a normal site — with the
 * drift game as the featured centerpiece behind a big sunset CTA card.
 * One responsive layout for all viewports (CSS grid + clamp), no JS branching.
 */
export default function Landing() {
  const [openProject, setOpenProject] = useState<Project | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);

  return (
    <main
      style={{
        maxWidth: 1060,
        margin: "0 auto",
        padding: "28px 22px 48px",
        color: "#fafafa",
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
      }}
    >
      {/* header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontFamily: "var(--mono)", fontSize: 11, letterSpacing: 2, color: "#9ca3af" }}>
          AKEEN KARKARE
        </div>
        <nav style={{ display: "flex", gap: 6, flexWrap: "wrap", fontFamily: "var(--mono)", fontSize: 11 }}>
          <NavLink href="/blog">/blog</NavLink>
          <NavLink href="/now">/now</NavLink>
          <NavLink href="/akeen-karkare-resume.pdf" download>resume ↓</NavLink>
          <NavLink href="https://github.com/akeenkarkare" external>github ↗</NavLink>
          <NavLink href="https://linkedin.com/in/akeen-karkare" external>linkedin ↗</NavLink>
          <button
            onClick={() => setTerminalOpen(true)}
            style={{
              padding: "5px 10px",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 4,
              background: "rgba(255,255,255,0.03)",
              color: "#d1d5db",
              fontFamily: "inherit",
              fontSize: "inherit",
              cursor: "pointer",
            }}
          >
            ~
          </button>
        </nav>
      </div>

      {/* hero */}
      <h1
        style={{
          fontFamily: "var(--display)",
          fontSize: "clamp(32px, 5.5vw, 54px)",
          fontWeight: 700,
          letterSpacing: "-0.02em",
          lineHeight: 1.04,
          margin: "42px 0 0",
          maxWidth: 760,
        }}
      >
        I build things that
        <br />
        shouldn&apos;t exist yet.
      </h1>
      <p
        style={{
          marginTop: 16,
          fontSize: "clamp(14px, 1.6vw, 16px)",
          lineHeight: 1.6,
          color: "#d1d5db",
          maxWidth: 600,
        }}
      >
        Physics major at Stony Brook doing nuclear-instrumentation research —
        neural nets that decode gamma detectors. Also: coding duels used by
        thousands, a 70k-user Discord bot, and Jetson robots.
      </p>
      <div style={{ marginTop: 16 }}>
        <NowBanner />
      </div>

      {/* drive CTA — the sunset island card */}
      <a
        href="/drive"
        style={{
          display: "block",
          position: "relative",
          marginTop: 26,
          height: 240,
          borderRadius: 16,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.12)",
          textDecoration: "none",
          color: "#fafafa",
        }}
      >
        {/* sky */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(#1e2a4a 0%, #5a4670 34%, #c96f45 56%, #f0a468 66%, #f0a468 68%)",
          }}
        />
        {/* sun */}
        <div
          style={{
            position: "absolute",
            left: "70%",
            top: "42%",
            width: 54,
            height: 54,
            borderRadius: "50%",
            background: "#ffe9b8",
            boxShadow: "0 0 44px 20px rgba(255, 205, 130, 0.55)",
          }}
        />
        {/* sea */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "68%",
            height: "10%",
            background: "linear-gradient(#8a5a52, #1e4a63)",
          }}
        />
        {/* sand */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "78%",
            height: "5%",
            background: "#e6cfa0",
          }}
        />
        {/* grass */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "83%",
            bottom: 0,
            background: "#4c7f3d",
          }}
        />
        {/* road with kerb stripe */}
        <div style={{ position: "absolute", left: 0, right: 0, top: "87%", height: 16 }}>
          <div
            style={{
              height: 4,
              backgroundImage:
                "repeating-linear-gradient(90deg, #c22020 0 16px, #f2eee6 16px 32px)",
            }}
          />
          <div style={{ height: 12, background: "#2b2b31" }} />
        </div>
        {/* the car */}
        <div style={{ position: "absolute", left: "18%", top: "84.5%" }}>
          <div
            style={{
              width: 34,
              height: 12,
              background: "#ef4444",
              borderRadius: 3,
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 7,
                top: -5,
                width: 16,
                height: 7,
                background: "#1f2937",
                borderRadius: 2,
              }}
            />
          </div>
        </div>

        {/* text overlay */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 clamp(18px, 4vw, 38px)",
            maxWidth: 480,
          }}
        >
          <div style={{ fontFamily: "var(--mono)", fontSize: 10.5, letterSpacing: 2, color: "rgba(255,255,255,0.85)" }}>
            THE ISLAND // DRIFT GAME
          </div>
          <div
            style={{
              fontFamily: "var(--display)",
              fontSize: "clamp(24px, 3.6vw, 34px)",
              fontWeight: 700,
              letterSpacing: -0.6,
              marginTop: 8,
              textShadow: "0 2px 14px rgba(20, 20, 40, 0.55)",
            }}
          >
            Take a lap.
          </div>
          <div
            style={{
              fontFamily: "var(--mono)",
              fontSize: 11.5,
              marginTop: 8,
              color: "rgba(255,255,255,0.92)",
              textShadow: "0 1px 8px rgba(20,20,40,0.6)",
            }}
          >
            drift track · car bowling · RTX mode
          </div>
          <div
            style={{
              marginTop: 14,
              alignSelf: "flex-start",
              fontFamily: "var(--mono)",
              fontSize: 12.5,
              fontWeight: 600,
              padding: "9px 16px",
              borderRadius: 8,
              background: "rgba(10, 12, 18, 0.82)",
              border: "1px solid rgba(255,255,255,0.25)",
            }}
          >
            enter the island →
          </div>
        </div>
      </a>
      <div
        style={{
          marginTop: 8,
          fontFamily: "var(--mono)",
          fontSize: 10.5,
          color: "#6b7280",
        }}
      >
        runs in your browser · keyboard required, best on desktop
      </div>

      {/* stats */}
      <div
        style={{
          marginTop: 30,
          display: "flex",
          flexWrap: "wrap",
          gap: 26,
          fontFamily: "var(--mono)",
        }}
      >
        <Stat value="1000+" label="yeetcode users" />
        <Stat value="70,000+" label="asteroid users" />
        <Stat value="200+" label="discord servers" />
        <Stat value="1st" label="sbuhacks 2025" />
        <Stat value="150/wk" label="grader throughput" />
      </div>

      {/* projects */}
      <div
        style={{
          marginTop: 40,
          fontFamily: "var(--mono)",
          fontSize: 10.5,
          letterSpacing: 1.5,
          color: "#6b7280",
          textTransform: "uppercase",
          marginBottom: 12,
        }}
      >
        Projects
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: 12,
        }}
      >
        {PROJECTS.map((p) => (
          <ProjectCard key={p.id} project={p} onClick={() => setOpenProject(p)} />
        ))}
      </div>

      {/* footer */}
      <div
        style={{
          marginTop: 44,
          paddingTop: 18,
          borderTop: "1px solid rgba(255,255,255,0.08)",
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          fontFamily: "var(--mono)",
          fontSize: 10.5,
          color: "#4b5563",
          lineHeight: 1.7,
        }}
      >
        <div>
          <div>drift game: hand-rolled kinematic physics, three.js / react-three-fiber</div>
          <div>press ~ anywhere for the terminal</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div>akeen.karkare@stonybrook.edu</div>
          <div>stony brook, ny</div>
        </div>
      </div>

      {openProject && (
        <ProjectModal project={openProject} onClose={() => setOpenProject(null)} />
      )}
      <Terminal open={terminalOpen} onOpenChange={setTerminalOpen} />
      <ConsoleGreeting />
    </main>
  );
}

function ProjectCard({ project, onClick }: { project: Project; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        textAlign: "left",
        display: "block",
        width: "100%",
        padding: "16px 17px",
        background: project.bg,
        border: `1px solid ${project.color}`,
        borderRadius: 12,
        color: "#fafafa",
        fontFamily: "inherit",
        cursor: "pointer",
      }}
    >
      <div
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: 1,
          color: project.color,
          textTransform: "uppercase",
        }}
      >
        {project.tag}
      </div>
      <div style={{ marginTop: 5, fontSize: 18, fontWeight: 700, letterSpacing: -0.3, lineHeight: 1.15 }}>
        {project.title}
      </div>
      <div style={{ marginTop: 7, fontSize: 13, lineHeight: 1.45, color: "rgba(250,250,250,0.72)" }}>
        {project.summary}
      </div>
    </button>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ lineHeight: 1.25 }}>
      <div style={{ color: "#fef3c7", fontSize: 17, fontWeight: 600 }}>{value}</div>
      <div style={{ color: "#6b7280", fontSize: 9.5, letterSpacing: 1, textTransform: "uppercase" }}>
        {label}
      </div>
    </div>
  );
}

function NavLink({
  href,
  children,
  download,
  external,
}: {
  href: string;
  children: React.ReactNode;
  download?: boolean;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(download ? { download: true } : {})}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      style={{
        color: "#d1d5db",
        textDecoration: "none",
        padding: "5px 10px",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: 4,
        background: "rgba(255,255,255,0.03)",
        fontFamily: "inherit",
      }}
    >
      {children}
    </a>
  );
}
