"use client";
import { useEffect, useState, useRef, type FormEvent } from "react";
import {
  Crown,
  Home,
  Clapperboard,
  Users,
  ClipboardList,
  Search,
  LogIn,
  UserPlus,
  UserCircle,
  Bell,
  Play,
  Pause,
  Info,
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  MessageCircle,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { configured, db } from "../lib/db";
import Admin from "./Admin";
import Player from "./Player";
type Project = {
  id: string;
  slug: string;
  title: string;
  description: string;
  cover?: string;
  banner?: string;
  status: string;
  featured: boolean;
  original_title?: string;
  year?: number;
  category_id?: string;
};
type Episode = {
  id: string;
  project_id: string;
  season: number;
  number: number;
  title: string;
  description: string;
  thumbnail?: string;
  publish_at: string;
  duration?: number;
};
type Slide = {
  id: string;
  title: string;
  description: string;
  image?: string;
  project_id?: string;
};
type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar?: string;
};
type Question = {
  id: string;
  category_id?: string;
  label: string;
  kind: string;
  options?: string[];
  required: boolean;
};
type Category = { id: string; name: string };
const discord = "https://monarch.eternalproduction.net/discord";
const projectLink = (p: Project) => "/projeler/" + p.slug;
const episodeLink = (p: Project, e: Episode) =>
  "/izle/" + p.slug + "/sezon-" + e.season + "/bolum-" + e.number;
function Cover({ url }: { url?: string }) {
  return (
    <div className="poster">
      {url ? (
        <img src={url} alt="" loading="lazy" />
      ) : (
        <Film size={45} strokeWidth={1.2} />
      )}
    </div>
  );
}
function ProjectCard({ p }: { p: Project }) {
  return (
    <Link className="card projectcard" href={projectLink(p)}>
      <Cover url={p.cover} />
      <div className="cardbody">
        <span className="badge">{p.status}</span>
        <h3>{p.title}</h3>
        <small className="muted">{p.original_title || "Monarch Dublaj"}</small>
      </div>
    </Link>
  );
}
function EpisodeCard({ p, e, watched }: {
  p: Project;
  e: Episode;
  watched?: { seconds: number; duration: number };
}) {
  const image = e.thumbnail || p.banner || p.cover;
  return (
    <Link className="card episode-card" href={episodeLink(p, e)}>
      <div className="episode-art">
        {image ? <img src={image} alt="" loading="lazy" /> : <Film size={32} />}
        <span className="episode-play"><Play size={17} fill="currentColor" /></span>
      </div>
      <div className="episode-info">
        <h3>{p.title}</h3>
        <p>Sezon {e.season} · Bölüm {e.number}{e.title ? " · " + e.title : ""}</p>
        {watched && watched.duration > 0 && (
          <progress aria-label="İzleme ilerlemesi" max={watched.duration} value={watched.seconds} />
        )}
      </div>
    </Link>
  );
}
function Section({ title, items }: { title: string; items: Project[] }) {
  return (
    <section className="section">
      <div className="sectionhead">
        <h2>{title}</h2>
        <Link href="/projeler">Tümünü gör <ChevronRight size={15} /></Link>
      </div>
      {items.length ? (
        <div className="grid">
          {items.map((p) => (
            <ProjectCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="empty">Henüz yayınlanan proje bulunmuyor.</div>
      )}
    </section>
  );
}
export default function Platform({ path }: { path: string[] }) {
  const page = path[0] || "",
    slug = path[1];
  const [projects, setProjects] = useState<Project[]>([]),
    [episodes, setEpisodes] = useState<Episode[]>([]),
    [slides, setSlides] = useState<Slide[]>([]),
    [user, setUser] = useState<User | null>(null),
    [profile, setProfile] = useState<Profile | null>(null),
    [staff, setStaff] = useState<{ owner: boolean } | null>(null),
    [categories, setCategories] = useState<Category[]>([]),
    [slide, setSlide] = useState(0),
    [heroPaused, setHeroPaused] = useState(false),
    [search, setSearch] = useState(false),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("Tümü"),
    [message, setMessage] = useState(""),
    [loading, setLoading] = useState(configured),
    [menu, setMenu] = useState(false),
    [mobileMenu, setMobileMenu] = useState(false),
    [authReady, setAuthReady] = useState(!configured),
    [progress, setProgress] = useState<
      { episode_id: string; seconds: number; duration: number }[]
    >([]),
    [favorites, setFavorites] = useState<string[]>([]),
    [notifications, setNotifications] = useState<
      { id: string; body: string; read: boolean }[]
    >([]);
  const touch = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!configured) return;
    const s = db();
    async function session() {
      const {
        data: { user: u },
      } = await s.auth.getUser();
      setUser(u);
      setAuthReady(true);
      if (!u) setMenu(false);
      if (u) {
        const [a, b, c, d, n] = await Promise.all([
          s.from("profiles").select("*").eq("id", u.id).maybeSingle(),
          s.from("staff").select("owner").eq("user_id", u.id).maybeSingle(),
          s
            .from("watch_progress")
            .select("*")
            .eq("user_id", u.id)
            .order("updated_at", { ascending: false }),
          s.from("favorites").select("project_id").eq("user_id", u.id),
          s
            .from("notifications")
            .select("id,body,read")
            .order("created_at", { ascending: false }),
        ]);
        setProfile(a.data);
        setStaff(b.data);
        setProgress(c.data || []);
        setFavorites((d.data || []).map((x) => x.project_id));
        setNotifications(n.data || []);
      } else {
        setProfile(null);
        setStaff(null);
        setProgress([]);
        setFavorites([]);
        setNotifications([]);
      }
    }
    void session().catch(() => setAuthReady(true));
    const sub = s.auth.onAuthStateChange(() => {
      setTimeout(() => void session().catch(() => setAuthReady(true)), 0);
    });
    void (async () => {
      const [p, e, h, c] = await Promise.all([
        s
          .from("projects")
          .select("*")
          .eq("published", true)
          .order("created_at", { ascending: false }),
        s
          .from("episodes")
          .select("*")
          .eq("published", true)
          .lte("publish_at", new Date().toISOString())
          .order("publish_at", { ascending: false }),
        s.from("hero_slides").select("*").eq("active", true).order("position"),
        s.from("categories").select("*"),
      ]);
      setProjects(p.data || []);
      setEpisodes(e.data || []);
      setSlides(h.data || []);
      setCategories(c.data || []);
      setLoading(false);
      if (p.error) setMessage(p.error.message);
    })();
    return () => sub.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (
      page !== "" || heroPaused || slides.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const t = setTimeout(() => setSlide((i) => (i + 1) % slides.length), 7000);
    return () => clearTimeout(t);
  }, [page, heroPaused, slide, slides.length]);
  useEffect(() => {
    setMobileMenu(false);
    setMenu(false);
    setSearch(false);
  }, [page, slug]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenu(false);
        setMenu(false);
        setSearch(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const active = slides[slide] || slides[0],
    activeP = projects.find((p) => p.id === active?.project_id),
    p = projects.find((x) => x.slug === slug),
    ep = episodes.find(
      (e) =>
        e.project_id === p?.id &&
        "sezon-" + e.season === path[2] &&
        "bolum-" + e.number === path[3],
    );
  const heroEpisode = activeP && episodes
    .filter((e) => e.project_id === activeP.id)
    .sort((a, b) => a.season - b.season || a.number - b.number)[0];
  const heroImage = active?.image || activeP?.banner || activeP?.cover;
  const continueWatching = progress.flatMap((x) => {
    if (x.duration <= 0 || x.seconds >= x.duration - 10) return [];
    const e = episodes.find((item) => item.id === x.episode_id);
    const project = projects.find((item) => item.id === e?.project_id);
    return e && project ? [{ e, p: project, watched: x }] : [];
  });
  const unreadCount = notifications.filter((n) => !n.read).length;
  const results = projects.filter((x) =>
    (
      x.title +
      " " +
      x.original_title +
      " " +
      x.description +
      " " +
      (categories.find((c) => c.id === x.category_id)?.name || "")
    )
      .toLocaleLowerCase("tr")
      .includes(query.toLocaleLowerCase("tr")),
  );
  async function favorite(id: string) {
    if (!user) {
      location.href = "/giris";
      return;
    }
    const s = db();
    const exists = favorites.includes(id);
    const { error } = exists
      ? await s
          .from("favorites")
          .delete()
          .eq("project_id", id)
          .eq("user_id", user.id)
      : await s.from("favorites").insert({ project_id: id });
    if (error) setMessage(error.message);
    else
      setFavorites((old) =>
        exists ? old.filter((x) => x !== id) : [...old, id],
      );
  }
  return (
    <>
      <header className="header">
        <nav className="nav">
          <Link className="brand" href="/">
            <span className="mark">
              <Crown />
            </span>
            Monarch <em>Dublaj</em>
          </Link>
          <div className="navtools">
            {[
              [Home, "Ana sayfa", "/"],
              [Clapperboard, "Projeler", "/projeler"],
              [Users, "Ekip", "/ekip"],
              [ClipboardList, "Başvuru yap", "/basvuru"],
            ].map(([Icon, label, href]) => {
              const I = Icon as typeof Home;
              return (
                <Link
                  className="iconbtn"
                  key={String(label)}
                  href={String(href)}
                  title={String(label)}
                  aria-label={String(label)}
                  aria-current={String(href) === (page ? "/" + page : "/") ? "page" : undefined}
                >
                  <I size={21} />
                </Link>
              );
            })}
            <button
              className="iconbtn"
              title="Ara"
              aria-label="Ara"
              onClick={() => setSearch(true)}
            >
              <Search />
            </button>
            {authReady && (user ? (
              <>
                <Link
                  className="iconbtn"
                  href="/bildirimler"
                  title="Bildirimler"
                  aria-label="Bildirimler"
                >
                  <Bell />
                  {unreadCount > 0 && <span className="nav-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
                </Link>
                <button
                  className="iconbtn"
                  onClick={() => setMenu(!menu)}
                  aria-label="Profil menüsü"
                  aria-expanded={menu}
                >
                  {profile?.avatar ? (
                    <img className="avatar" src={profile.avatar} alt="" />
                  ) : (
                    <UserCircle />
                  )}
                </button>
              </>
            ) : (
              <>
                <Link
                  className="iconbtn"
                  href="/giris"
                  title="Giriş yap"
                  aria-label="Giriş yap"
                >
                  <LogIn />
                </Link>
                <Link
                  className="iconbtn"
                  href="/kayit"
                  title="Kayıt ol"
                  aria-label="Kayıt ol"
                >
                  <UserPlus />
                </Link>
              </>
            ))}
          </div>
          <div className="mobile-navtools">
            <button
              className="iconbtn mobile-toggle"
              type="button"
              aria-label={mobileMenu ? "Menüyü kapat" : "Menüyü aç"}
              aria-expanded={mobileMenu}
              aria-controls="mobile-navigation"
              onClick={() => setMobileMenu((open) => !open)}
            >
              {mobileMenu ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </nav>
        {mobileMenu && (
          <nav id="mobile-navigation" className="mobile-menu" aria-label="Mobil menü">
            {[
              [Home, "Ana sayfa", "/"],
              [Clapperboard, "Projeler", "/projeler"],
              [Users, "Ekip", "/ekip"],
              [ClipboardList, "Başvuru yap", "/basvuru"],
            ].map(([Icon, label, href]) => {
              const I = Icon as typeof Home;
              return (
                <Link className="mobile-menu-link" key={String(href)}
                  href={String(href)} onClick={() => setMobileMenu(false)}>
                  <I size={19} /> {String(label)}
                </Link>
              );
            })}
            <button
              className="mobile-menu-link"
              type="button"
              onClick={() => {
                setMobileMenu(false);
                setSearch(true);
              }}
            >
              <Search size={19} /> Ara
            </button>
            {authReady && (
              <div className="mobile-account">
                {user ? (
                  <>
                    <div className="mobile-profile">
                      {profile?.avatar ? (
                        <img className="avatar" src={profile.avatar} alt="" />
                      ) : <UserCircle size={30} />}
                      <strong>{profile?.display_name || profile?.username || "Hesabım"}</strong>
                    </div>
                    {[
                      ...(profile?.username ? [["Profilim", "/profil/" + profile.username]] : []),
                      ["Bildirimler", "/bildirimler"],
                      ["Hesap ayarları", "/hesap"],
                      ["Favorilerim", "/favoriler"],
                      ["Başvurularım", "/basvurularim"],
                      ["İzleme geçmişim", "/gecmis"],
                      ...(staff ? [["Yönetim paneli", staff.owner ? "/owner" : "/admin"]] : []),
                    ].map(([label, href]) => (
                      <Link className="mobile-menu-link" key={href} href={href}
                        onClick={() => setMobileMenu(false)}>{label}</Link>
                    ))}
                    <button className="mobile-menu-link mobile-logout" type="button"
                      onClick={async () => {
                        await db().auth.signOut();
                        setMobileMenu(false);
                        location.href = "/";
                      }}><LogOut size={19} /> Çıkış yap</button>
                  </>
                ) : (
                  <>
                    <Link className="mobile-menu-link" href="/giris"
                      onClick={() => setMobileMenu(false)}><LogIn size={19} /> Giriş yap</Link>
                    <Link className="mobile-menu-link" href="/kayit"
                      onClick={() => setMobileMenu(false)}><UserPlus size={19} /> Kayıt ol</Link>
                  </>
                )}
              </div>
            )}
          </nav>
        )}
        {user && menu && (
          <div className="nav actions desktop-profile-menu">
            {[
              ...(profile?.username ? [["Profilim", "/profil/" + profile.username]] : []),
              ["Hesap ayarları", "/hesap"],
              ["Favorilerim", "/favoriler"],
              ["Başvurularım", "/basvurularim"],
              ["İzleme geçmişim", "/gecmis"],
              ...(staff
                ? [["Yönetim paneli", staff.owner ? "/owner" : "/admin"]]
                : []),
            ].map(([label, href]) => (
              <Link className="btn secondary small" key={href} href={href}>
                {label}
              </Link>
            ))}
            <button
              className="btn secondary small"
              onClick={async () => {
                await db().auth.signOut();
                location.href = "/";
              }}
            >
              <LogOut size={16} />
              Çıkış
            </button>
          </div>
        )}
      </header>
      <main className={"container" + (page === "" ? " home-container" : "")}>
        {!configured && (
          <div className="notice">
            Platform henüz veritabanına bağlanmadı. İçerikleri ve hesapları
            etkinleştirmek için Supabase kurulumunu tamamlayın.
          </div>
        )}
        {message && <p role="status">{message}</p>}
        {page === "" ? (
          <>
            <section
              className="hero"
              aria-label="Öne çıkan projeler"
              onTouchStart={(e) => {
                touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }}
              onTouchEnd={(e) => {
                const dx = e.changedTouches[0].clientX - touch.current.x;
                const dy = e.changedTouches[0].clientY - touch.current.y;
                if (slides.length > 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy))
                  setSlide((i) => (i + (dx < 0 ? 1 : slides.length - 1)) % slides.length);
              }}
            >
              <div key={active?.id || "default"} className="hero-art" aria-hidden="true">
                {heroImage && <img src={heroImage} alt="" fetchPriority="high" />}
              </div>
              <div key={"copy-" + (active?.id || "default")} className="hero-copy">
                <div className="eyebrow">{active ? "Öne çıkan proje" : "Monarch Dublaj · Orijinal sesler"}</div>
                <h1>{active?.title || activeP?.title || "Hikâyeler, bizim sesimizle."}</h1>
                {activeP && (
                  <div className="hero-meta">
                    <span className="badge">Türkçe Dublaj</span>
                    {activeP.year && <span>{activeP.year}</span>}
                    {categories.find((c) => c.id === activeP.category_id)?.name && (
                      <span>{categories.find((c) => c.id === activeP.category_id)?.name}</span>
                    )}
                    <span>{activeP.status}</span>
                  </div>
                )}
                <p>
                  {active?.description || activeP?.description ||
                    "Dublaj projelerimizi keşfet, yeni bölümleri izle ve seslendirme topluluğumuzun bir parçası ol."}
                </p>
                <div className="actions">
                  <Link
                    className="btn"
                    href={activeP && heroEpisode ? episodeLink(activeP, heroEpisode) : activeP ? projectLink(activeP) : "/projeler"}
                  >
                    <Play size={17} fill="currentColor" />
                    {activeP && heroEpisode ? "Şimdi izle" : activeP ? "Projeyi keşfet" : "Projeleri keşfet"}
                  </Link>
                  <Link className="btn secondary" href={activeP ? projectLink(activeP) : "/basvuru"}>
                    <Info size={18} />
                    {activeP ? "Detaylar" : "Ekibe katıl"}
                  </Link>
                </div>
              </div>
              {slides.length > 1 && (
                <div className="hero-bottom">
                  <div className="hero-dots" aria-label="Slayt seçimi">
                    {slides.map((item, i) => (
                      <button
                        type="button"
                        key={item.id}
                        className="hero-dot"
                        aria-label={`Slayt ${i + 1}: ${item.title}`}
                        aria-current={active?.id === item.id ? "true" : undefined}
                        onClick={() => setSlide(i)}
                      />
                    ))}
                  </div>
                  <div className="slider">
                    <button
                      type="button"
                      aria-label="Önceki slayt"
                      onClick={() => setSlide((i) => (i + slides.length - 1) % slides.length)}
                    ><ChevronLeft /></button>
                    <button
                      type="button"
                      aria-label={heroPaused ? "Otomatik geçişi başlat" : "Otomatik geçişi duraklat"}
                      onClick={() => setHeroPaused((paused) => !paused)}
                    >{heroPaused ? <Play /> : <Pause />}</button>
                    <button
                      type="button"
                      aria-label="Sonraki slayt"
                      onClick={() => setSlide((i) => (i + 1) % slides.length)}
                    ><ChevronRight /></button>
                  </div>
                </div>
              )}
            </section>
            {user && continueWatching.length > 0 && (
              <section className="section">
                <div className="sectionhead">
                  <h2>Kaldığın yerden devam et</h2>
                  <Link href="/gecmis">Geçmişim <ChevronRight size={15} /></Link>
                </div>
                <div className="episode-grid">
                  {continueWatching.map(({ p, e, watched }) => (
                    <EpisodeCard key={e.id} p={p} e={e} watched={watched} />
                  ))}
                </div>
              </section>
            )}
            <Section
              title="Devam eden projeler"
              items={projects.filter((p) => p.status === "Devam ediyor")}
            />
            <Section
              title="Sana önerilenler"
              items={projects.filter((p) => p.featured)}
            />
            <section className="section">
              <div className="sectionhead">
                <h2>Son eklenen bölümler</h2>
                <Link href="/projeler">Tüm projeler <ChevronRight size={15} /></Link>
              </div>
              <div className="episode-grid">
                {episodes.slice(0, 10).map((e) => {
                  const p = projects.find((p) => p.id === e.project_id);
                  return p ? <EpisodeCard key={e.id} p={p} e={e} /> : null;
                })}
              </div>
              {!episodes.length && (
                <div className="empty">Henüz bölüm yayınlanmadı.</div>
              )}
            </section>
            <Section
              title="Tamamlanan projeler"
              items={projects.filter((p) => p.status === "Tamamlandı")}
            />
            <section className="section panel discord">
              <div>
                <h2>Topluluğumuza katıl!</h2>
                <p>Monarch ekibiyle tanış, projelerden haberdar ol.</p>
              </div>
              <Link className="btn" href={discord}>
                <MessageCircle />
                Discord’a katıl
              </Link>
            </section>
          </>
        ) : page === "projeler" && !slug ? (
          <>
            <h1>Projeler</h1>
            <input
              placeholder="Proje ara…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="filters">
              {[
                "Tümü",
                "Devam ediyor",
                "Tamamlandı",
                "Yakında",
                "Ara verildi",
                ...categories.map((c) => c.name),
              ].map((x) => (
                <button
                  className={"btn small " + (x === filter ? "" : "secondary")}
                  key={x}
                  onClick={() => setFilter(x)}
                >
                  {x}
                </button>
              ))}
            </div>
            <div className="grid">
              {results
                .filter(
                  (x) =>
                    filter === "Tümü" ||
                    x.status === filter ||
                    categories.find((c) => c.id === x.category_id)?.name ===
                      filter,
                )
                .map((p) => (
                  <ProjectCard key={p.id} p={p} />
                ))}
            </div>
            {!results.length && (
              <div className="empty">
                {loading ? "Yükleniyor…" : "Proje bulunamadı."}
              </div>
            )}
          </>
        ) : page === "projeler" && p ? (
          <>
            <div className="split panel">
              <Cover url={p.cover} />
              <div>
                <span className="badge">{p.status}</span>
                <h1>{p.title}</h1>
                <p>{p.description}</p>
                <p>
                  {p.original_title} {p.year}
                </p>
                <button className="btn" onClick={() => void favorite(p.id)}>
                  <Heart size={18} />
                  {favorites.includes(p.id)
                    ? "Favorilerden çıkar"
                    : "Favorilere ekle"}
                </button>
              </div>
            </div>
            <section className="section">
              <h2>Bölümler</h2>
              {episodes
                .filter((e) => e.project_id === p.id)
                .sort((a, b) => a.season - b.season || a.number - b.number)
                .map((e) => (
                  <Link className="record" key={e.id} href={episodeLink(p, e)}>
                    <strong>
                      Sezon {e.season} · Bölüm {e.number} — {e.title}
                    </strong>
                    <Play />
                  </Link>
                ))}
            </section>
          </>
        ) : page === "izle" && p && ep ? (
          <Watch p={p} ep={ep} user={user} episodes={episodes} />
        ) : ["giris", "kayit", "sifremi-unuttum", "sifre-yenile"].includes(
            page,
          ) ? (
          <Auth page={page} />
        ) : page === "owner" || page === "admin" ? (
          configured ? (
            <Admin ownerOnly={page === "owner"} />
          ) : (
            <div className="empty">Önce Supabase yapılandırılmalıdır.</div>
          )
        ) : page === "basvuru" ? (
          <Application user={user} />
        ) : page === "basvurularim" ? (
          <PersonalList user={user} table="applications" title="Başvurularım" />
        ) : page === "favoriler" ? (
          <Section
            title="Favorilerim"
            items={projects.filter((p) => favorites.includes(p.id))}
          />
        ) : page === "gecmis" ? (
          <>
            <h1>İzleme geçmişim</h1>
            {progress.map((x) => {
              const e = episodes.find((e) => e.id === x.episode_id),
                p = projects.find((p) => p.id === e?.project_id);
              return e && p ? (
                <div className="record" key={e.id}>
                  <Link href={episodeLink(p, e)}>
                    {p.title} — {e.number}. Bölüm
                  </Link>
                  <button
                    className="btn secondary"
                    onClick={async () => {
                      const { error } = await db()
                        .from("watch_progress")
                        .delete()
                        .eq("episode_id", e.id);
                      if (!error) setProgress((v) => v.filter((y) => y !== x));
                    }}
                  >
                    Kaldır
                  </button>
                </div>
              ) : null;
            })}
          </>
        ) : page === "bildirimler" ? (
          <>
            <h1>Bildirimler</h1>
            {notifications.map((n) => (
              <div className="record" key={n.id}>
                {n.body}
                {!n.read && (
                  <button
                    className="btn small"
                    onClick={async () => {
                      const { error } = await db()
                        .from("notifications")
                        .update({ read: true })
                        .eq("id", n.id);
                      if (!error)
                        setNotifications((v) =>
                          v.map((x) =>
                            x.id === n.id ? { ...x, read: true } : x,
                          ),
                        );
                    }}
                  >
                    Okundu
                  </button>
                )}
              </div>
            ))}
          </>
        ) : page === "hesap" ? (
          <Account profile={profile} />
        ) : page === "profil" && slug ? (
          <PublicProfile username={slug} user={user} />
        ) : page === "ekip" ? (
          <Team />
        ) : (
          <div className="empty">
            {loading ? "Yükleniyor…" : "Sayfa ya da içerik bulunamadı."}{" "}
            <Link href="/">Ana sayfaya dön</Link>
          </div>
        )}
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <Link className="brand" href="/">
              <span className="mark"><Crown /></span>
              Monarch <em>Dublaj</em>
            </Link>
            <p className="footer-description">
              Anime hikâyelerini Türkçe seslendirmeyle buluşturan bağımsız dublaj topluluğu.
              Yeni projelerimizi keşfet, ekibimizle tanış.
            </p>
            <Link className="footer-channel" href={discord}>
              <MessageCircle size={19} /> Discord topluluğumuz
            </Link>
          </div>
          <nav className="footer-column" aria-label="Keşfet">
            <h3>Keşfet</h3>
            <div className="footer-links">
              <Link href="/">Ana sayfa</Link>
              <Link href="/projeler">Tüm projeler</Link>
              <button type="button" className="footer-search" onClick={() => setSearch(true)}>Proje ara</button>
            </div>
          </nav>
          <nav className="footer-column" aria-label="Monarch Dublaj">
            <h3>Topluluk</h3>
            <div className="footer-links">
              <Link href="/ekip">Ekibimiz</Link>
              <Link href="/basvuru">Ekibe katıl</Link>
              <Link href={discord}>Discord sunucusu</Link>
            </div>
          </nav>
          <nav className="footer-column" aria-label="Hesap">
            <h3>Hesabım</h3>
            <div className="footer-links">
              {authReady && (user ? (
                <>
                  <Link href="/hesap">Hesap ayarları</Link>
                  <Link href="/favoriler">Favorilerim</Link>
                  <Link href="/gecmis">İzleme geçmişim</Link>
                  <Link href="/basvurularim">Başvurularım</Link>
                </>
              ) : (
                <>
                  <Link href="/giris">Giriş yap</Link>
                  <Link href="/kayit">Kayıt ol</Link>
                </>
              ))}
            </div>
          </nav>
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} Monarch Dublaj. Tüm hakları saklıdır.</p>
            <Link href="/">Monarch Dublaj</Link>
          </div>
        </div>
      </footer>
      {search && (
        <div className="modal" onClick={() => setSearch(false)}>
          <div className="panel" onClick={(e) => e.stopPropagation()}>
            <div className="sectionhead">
              <h2>Projeleri ara</h2>
              <button
                className="btn secondary small"
                onClick={() => setSearch(false)}
              >
                Kapat
              </button>
            </div>
            <input
              autoFocus
              value={query}
              placeholder="Proje adı veya kategori"
              onChange={(e) => setQuery(e.target.value)}
            />
            {results.slice(0, 12).map((p) => (
              <Link className="record" key={p.id} href={projectLink(p)} onClick={() => setSearch(false)}>
                {p.title}
              </Link>
            ))}
            {!results.length && <p>Sonuç yok.</p>}
          </div>
        </div>
      )}
    </>
  );
}
function Auth({ page }: { page: string }) {
  const [msg, setMsg] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const f = new FormData(e.currentTarget),
        email = String(f.get("email")),
        password = String(f.get("password")),
        s = db();
      if (page === "kayit") {
        if (password !== f.get("confirm")) throw Error("Şifreler eşleşmiyor.");
        const { error } = await s.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: f.get("username"),
              display_name: f.get("display_name"),
            },
            emailRedirectTo: location.origin + "/auth/callback",
          },
        });
        if (error) throw error;
        setMsg("E-posta doğrulama bağlantınızı kontrol edin.");
      } else if (page === "sifremi-unuttum") {
        const { error } = await s.auth.resetPasswordForEmail(email, {
          redirectTo: location.origin + "/auth/callback?next=/sifre-yenile",
        });
        if (error) throw error;
        setMsg("Hesap mevcutsa sıfırlama bağlantısı gönderildi.");
      } else if (page === "sifre-yenile") {
        const { error } = await s.auth.updateUser({ password });
        if (error) throw error;
        setMsg("Şifre güncellendi.");
      } else {
        const { error } = await s.auth.signInWithPassword({ email, password });
        if (error) throw error;
        location.href = "/";
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <form className="panel form" onSubmit={submit}>
      <h1>
        {page === "kayit"
          ? "Kayıt ol"
          : page === "giris"
            ? "Giriş yap"
            : "Şifre yenile"}
      </h1>
      {page === "kayit" && (
        <>
          <label>
            Kullanıcı adı
            <input name="username" pattern="[a-zA-Z0-9_]{3,24}" required />
          </label>
          <label>
            Görünen ad
            <input name="display_name" required maxLength={80} />
          </label>
        </>
      )}
      {page !== "sifre-yenile" && (
        <label>
          E-posta
          <input type="email" name="email" required />
        </label>
      )}
      {page !== "sifremi-unuttum" && (
        <label>
          Şifre
          <input type="password" name="password" minLength={10} required />
        </label>
      )}
      {page === "kayit" && (
        <>
          <label>
            Şifre tekrarı
            <input type="password" name="confirm" required />
          </label>
          <label>
            <input type="checkbox" required /> Kayıt bilgilerimin platform
            hesabı için işlenmesini kabul ediyorum.
          </label>
        </>
      )}
      <button className="btn" disabled={!configured}>
        Devam et
      </button>
      {msg && <p role="status">{msg}</p>}
      <Link href="/sifremi-unuttum">Şifremi unuttum</Link>
      <Link href={page === "kayit" ? "/giris" : "/kayit"}>
        {page === "kayit" ? "Zaten hesabım var" : "Hesap oluştur"}
      </Link>
    </form>
  );
}
function Application({ user }: { user: User | null }) {
  const [cats, setCats] = useState<Category[]>([]),
    [questions, setQuestions] = useState<Question[]>([]),
    [cat, setCat] = useState(""),
    [msg, setMsg] = useState("");
  useEffect(() => {
    if (configured) {
      void db()
        .from("application_categories")
        .select("id,name")
        .eq("active", true)
        .then(({ data }) => setCats(data || []));
      void db()
        .from("application_questions")
        .select("*")
        .order("position")
        .then(({ data }) => setQuestions(data || []));
    }
  }, []);
  const visible = questions.filter(
    (q) => !q.category_id || q.category_id === cat,
  );
  return (
    <form
      className="panel form"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const answers = visible.map((q) => ({
          question: q.id,
          label: q.label,
          value: f.get(q.id),
        }));
        const { error } = await db()
          .from("applications")
          .insert({ category_id: cat, answers });
        setMsg(
          error?.message ||
            "Başvurunuz alındı. Başvurularım sayfasından takip edebilirsiniz.",
        );
      }}
    >
      <h1>Ekibe başvur</h1>
      <p>Ekibimizdeki tüm roller için tecrübe gereklidir.</p>
      {!user ? (
        <Link className="btn" href="/giris">
          Başvuru için giriş yap
        </Link>
      ) : (
        <>
          <label>
            Rol seçin
            <select
              required
              value={cat}
              onChange={(e) => setCat(e.target.value)}
            >
              <option value="">Seçin</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {cat &&
            visible.map((q) => (
              <label key={q.id}>
                {q.label}
                {q.kind === "textarea" ? (
                  <textarea name={q.id} required={q.required} />
                ) : q.kind === "select" ? (
                  <select name={q.id} required={q.required}>
                    <option value="">Seçin</option>
                    {q.options?.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : (
                  <input name={q.id} type={q.kind} required={q.required} />
                )}
              </label>
            ))}
          <button className="btn" disabled={!cat || !user.email_confirmed_at}>
            Başvuruyu gönder
          </button>
          {!user.email_confirmed_at && <p>E-postanızı doğrulayın.</p>}
        </>
      )}
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}
function PersonalList({
  user,
  table,
  title,
}: {
  user: User | null;
  table: string;
  title: string;
}) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    if (user)
      void db()
        .from(table)
        .select("*")
        .eq("user_id", user.id)
        .then(({ data }) => setRows(data || []));
  }, [user, table]);
  return (
    <>
      <h1>{title}</h1>
      {!user ? (
        <Link href="/giris">Giriş yapın</Link>
      ) : rows.length ? (
        rows.map((r, i) => (
          <div className="record" key={i}>
            {String(r.status)} <span>{String(r.created_at).slice(0, 10)}</span>
          </div>
        ))
      ) : (
        <div className="empty">Henüz kayıt yok.</div>
      )}
    </>
  );
}
function Account({ profile }: { profile: Profile | null }) {
  const [msg, setMsg] = useState("");
  if (!profile) return <Link href="/giris">Giriş yapın</Link>;
  return (
    <form
      className="form panel"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const { error } = await db()
          .from("profiles")
          .update({
            username: f.get("username"),
            display_name: f.get("display_name"),
            bio: f.get("bio"),
            avatar: f.get("avatar"),
          })
          .eq("id", profile.id);
        setMsg(error?.message || "Profil kaydedildi.");
      }}
    >
      <h1>Hesap ayarları</h1>
      <label>
        Kullanıcı adı
        <input name="username" defaultValue={profile.username} required />
      </label>
      <label>
        Görünen ad
        <input
          name="display_name"
          defaultValue={profile.display_name}
          required
        />
      </label>
      <label>
        Biyografi
        <textarea name="bio" defaultValue={profile.bio} />
      </label>
      <label>
        Avatar URL
        <input type="url" name="avatar" defaultValue={profile.avatar} />
      </label>
      <button className="btn">Kaydet</button>
      <Link href="/sifremi-unuttum">Şifre değiştir</Link>
      <button
        type="button"
        className="btn secondary"
        onClick={async () => {
          await db().auth.signOut({ scope: "global" });
          location.href = "/";
        }}
      >
        Tüm cihazlardan çıkış yap
      </button>
      {msg}
    </form>
  );
}
function PublicProfile({
  username,
  user,
}: {
  username: string;
  user: User | null;
}) {
  const [p, setP] = useState<Profile | null>(null),
    [msg, setMsg] = useState("");
  useEffect(() => {
    if (configured)
      void db()
        .from("profiles")
        .select("*")
        .eq("username", username)
        .maybeSingle()
        .then(({ data }) => setP(data));
  }, [username]);
  return p ? (
    <div className="panel">
      {p.avatar && <img className="avatar" src={p.avatar} alt="" />}
      <h1>{p.display_name}</h1>
      <p>@{p.username}</p>
      <p>{p.bio}</p>
      {user && user.id !== p.id && (
        <button
          className="btn secondary"
          onClick={async () => {
            const reason = prompt("Şikayet nedeniniz");
            if (reason) {
              const { error } = await db()
                .from("reports")
                .insert({ target: "profil:" + p.id, reason });
              setMsg(error?.message || "Şikayet alındı.");
            }
          }}
        >
          Şikayet et
        </button>
      )}
      {msg}
    </div>
  ) : (
    <div className="empty">Profil bulunamadı.</div>
  );
}
function Team() {
  const [rows, setRows] = useState<
    { user_id: string; roles: string[]; profiles: Profile }[]
  >([]);
  useEffect(() => {
    if (configured)
      void db()
        .from("team_members")
        .select("user_id,roles,profiles(*)")
        .order("position")
        .then(({ data }) => setRows((data || []) as unknown as typeof rows));
  }, []);
  return (
    <>
      <h1>Monarch ekibi</h1>
      <p>Her hikâyenin ardında bir ekip var.</p>
      <div className="grid">
        {rows.map((r) => (
          <Link
            className="panel"
            key={r.user_id}
            href={"/profil/" + r.profiles.username}
          >
            {r.profiles.avatar ? (
              <img className="avatar" src={r.profiles.avatar} alt="" />
            ) : (
              <UserCircle size={42} />
            )}
            <h3>{r.profiles.display_name}</h3>
            <p>{r.roles.join(" · ")}</p>
          </Link>
        ))}
      </div>
      {!rows.length && (
        <div className="empty">Henüz ekip üyesi yayınlanmadı.</div>
      )}
    </>
  );
}
function Watch({
  p,
  ep,
  user,
  episodes,
}: {
  p: Project;
  ep: Episode;
  user: User | null;
  episodes: Episode[];
}) {
  const [sources, setSources] = useState<
      { id: string; url: string; kind: string; label: string }[]
    >([]),
    [source, setSource] = useState(0),
    [comments, setComments] = useState<
      { id: string; body: string; spoiler: boolean; user_id: string }[]
    >([]),
    [msg, setMsg] = useState("");
  async function load() {
    const { data } = await db()
      .from("comments")
      .select("*")
      .eq("episode_id", ep.id)
      .order("created_at", { ascending: false });
    setComments(data || []);
  }
  useEffect(() => {
    if (configured) {
      void db()
        .from("video_sources")
        .select("*")
        .eq("episode_id", ep.id)
        .then(({ data }) => setSources(data || []));
      void load();
    }
  }, [ep.id]);
  const sorted = episodes
      .filter((e) => e.project_id === p.id)
      .sort((a, b) => a.season - b.season || a.number - b.number),
    index = sorted.findIndex((x) => x.id === ep.id);
  return (
    <>
      <Link href={projectLink(p)}>{p.title}</Link>
      <h1>{ep.title}</h1>
      <p>
        Sezon {ep.season} · Bölüm {ep.number}
      </p>
      {sources[source] ? (
        <Player
          url={sources[source].url}
          kind={sources[source].kind}
          episode={ep.id}
          user={user?.id}
        />
      ) : (
        <div className="empty">Video kaynağı bulunamadı.</div>
      )}
      <div className="actions">
        {sources.map((s, i) => (
          <button
            key={s.id}
            className={"btn small " + (i === source ? "" : "secondary")}
            onClick={() => setSource(i)}
          >
            {s.label}
          </button>
        ))}
        {sorted[index - 1] && (
          <Link
            className="btn secondary"
            href={episodeLink(p, sorted[index - 1])}
          >
            Önceki
          </Link>
        )}
        {sorted[index + 1] && (
          <Link
            className="btn secondary"
            href={episodeLink(p, sorted[index + 1])}
          >
            Sonraki
          </Link>
        )}
        <Link className="btn secondary" href={projectLink(p)}>
          Tüm bölümler
        </Link>
        {user && (
          <button
            className="btn secondary"
            onClick={async () => {
              const reason = prompt("Video sorunu nedir?");
              if (reason) {
                const { error } = await db()
                  .from("reports")
                  .insert({ target: "video:" + ep.id, reason });
                setMsg(error?.message || "Bildirim gönderildi.");
              }
            }}
          >
            Sorun bildir
          </button>
        )}
      </div>
      <p>{ep.description}</p>
      <section className="section panel">
        <h2>Yorumlar</h2>
        {user ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form);
              const { error } = await db()
                .from("comments")
                .insert({
                  episode_id: ep.id,
                  body: f.get("body"),
                  spoiler: f.get("spoiler") === "on",
                });
              setMsg(error?.message || "Yorum yayınlandı.");
              if (!error) {
                form.reset();
                await load();
              }
            }}
          >
            <textarea
              name="body"
              required
              maxLength={2000}
              placeholder="Yorumun…"
            />
            <label>
              <input type="checkbox" name="spoiler" /> Spoiler içeriyor
            </label>
            <button className="btn">Gönder</button>
          </form>
        ) : (
          <Link href="/giris">Yorum için giriş yapın.</Link>
        )}
        {msg && <p>{msg}</p>}
        {comments.map((c) => (
          <div className="record" key={c.id}>
            {c.spoiler ? (
              <details>
                <summary>Spoiler — göstermek için tıklayın</summary>
                {c.body}
              </details>
            ) : (
              c.body
            )}
            {c.user_id === user?.id && (
              <button
                className="btn secondary small"
                onClick={async () => {
                  if (!confirm("Yorum silinsin mi?")) return;
                  const { error } = await db()
                    .from("comments")
                    .delete()
                    .eq("id", c.id);
                  setMsg(error?.message || "Silindi.");
                  await load();
                }}
              >
                Sil
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
